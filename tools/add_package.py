# -*- coding: utf-8 -*-
"""Buat paket baru dari CSV atau JSON sederhana dan perbarui manifest.json.

CSV (lihat tools/templates/soal-template.csv), kolom:
  section,aspek,soal,opsi_a,opsi_b,opsi_c,opsi_d,opsi_e,kunci,pembahasan
  - TWK/TIU/SKB : kunci = huruf A-E (jawaban benar, bernilai 5)
  - TKP         : kunci = 5 digit poin untuk opsi A-E, mis. 24153 (permutasi 12345)
JSON sederhana: {"sections": {"tkp": [{"aspek","soal","opsi":[5],"kunci","pembahasan"}], ...}}

Contoh:
  python3 -I tools/add_package.py soal.csv --id skd-4 --title "SKD Paket 4" --tags SKD SKB --shuffle-seed 42
"""
import argparse
import csv
import json
import os
import random
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import ORDER, section, save_package, slug, check_item  # noqa: E402

LET = "ABCDE"


def to_pts(key, sid, where):
    key = str(key).strip().upper()
    if len(key) == 1 and key in LET:
        return "".join("5" if c == key else "0" for c in LET)
    if len(key) == 5 and key.isdigit():
        return key
    sys.exit("%s: kunci %r tidak valid (pakai huruf A-E atau 5 digit poin TKP)" % (where, key))


def build_item(aspek, q, opts, key, exp, sid, where, seed):
    pts = to_pts(key, sid, where)
    opts = [str(o).strip() for o in opts]
    if seed is not None:
        idx = list(range(5))
        random.Random("%s|%s" % (seed, q)).shuffle(idx)
        opts = [opts[i] for i in idx]
        pts = "".join(pts[i] for i in idx)
    return {"aspek": aspek.strip(), "q": q.strip(), "opts": opts, "pts": pts, "exp": exp.strip()}


def read_csv(path, seed):
    secs = {}
    with open(path, encoding="utf-8-sig", newline="") as f:
        for n, r in enumerate(csv.DictReader(f), 2):
            sid = r["section"].strip().lower()
            opts = [r["opsi_" + c.lower()] for c in LET]
            secs.setdefault(sid, []).append(build_item(r["aspek"], r["soal"], opts, r["kunci"], r["pembahasan"], sid, "baris %d" % n, seed))
    return secs


def read_json(path, seed):
    data = json.load(open(path, encoding="utf-8"))
    secs = {}
    for sid, arr in data["sections"].items():
        for n, r in enumerate(arr, 1):
            secs.setdefault(sid.lower(), []).append(
                build_item(r["aspek"], r["soal"], r["opsi"], r["kunci"], r.get("pembahasan", ""), sid, "%s soal %d" % (sid, n), seed))
    return secs


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("input", help="berkas .csv atau .json")
    ap.add_argument("--id", help="id paket (bawaan: slug judul)")
    ap.add_argument("--title", required=True)
    ap.add_argument("--description", default="")
    ap.add_argument("--tags", nargs="+", default=["SKD"])
    ap.add_argument("--shuffle-seed", default=None, help="acak urutan opsi dengan seed ini (bila opsi di berkas belum diacak)")
    ap.add_argument("--updated", default=None)
    a = ap.parse_args()
    secs = read_csv(a.input, a.shuffle_seed) if a.input.lower().endswith(".csv") else read_json(a.input, a.shuffle_seed)
    sections = [section(sid, secs[sid]) for sid in ORDER if sid in secs]
    sections += [section(sid, items) for sid, items in secs.items() if sid not in ORDER]
    errors = []
    for s in sections:
        for i, it in enumerate(s["items"], 1):
            check_item(it, "%s soal %d" % (s["id"], i), errors)
    if errors:
        print("Paket tidak disimpan, ada %d masalah:" % len(errors))
        for e in errors:
            print(" -", e)
        sys.exit(1)
    pkg = {"id": a.id or slug(a.title), "title": a.title, "description": a.description, "tags": a.tags, "sections": sections}
    e = save_package(pkg, a.updated)
    print("Paket '%s' disimpan. Jumlah soal: %s. Jalankan: python3 -I tools/validate.py" % (pkg["id"], e["counts"]))


if __name__ == "__main__":
    main()
