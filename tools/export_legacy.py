# -*- coding: utf-8 -*-
"""Ekstrak soal dari halaman HTML simulasi lama (var TKP/TWK/TIU/SKB = [...]) menjadi paket JSON.

Contoh:
  python3 -I tools/export_legacy.py simulasi-skd-2.html --id skd-2 --title "SKD Paket 2" \
      --description "TKP, TWK, TIU tingkat sulit" --tags SKD
"""
import argparse
import json
import os
import re
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import ORDER, section, save_package  # noqa: E402


def extract(html, name):
    m = re.search(r"^var %s = (\[.*\]);\s*$" % name, html, re.M)  # satu baris
    if not m:  # larik beberapa baris, berakhir dengan '];' di awal baris
        m = re.search(r"^var %s = (\[.*?^\]);" % name, html, re.M | re.S)
    if not m:
        return None
    arr = json.loads(m.group(1))
    return [{"aspek": a, "q": q, "opts": o, "pts": p, "exp": e} for a, q, o, p, e in arr] or None


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("html")
    ap.add_argument("--id", required=True)
    ap.add_argument("--title", required=True)
    ap.add_argument("--description", default="")
    ap.add_argument("--tags", nargs="+", default=["SKD"])
    ap.add_argument("--updated", default=None, help="YYYY-MM-DD (bawaan: hari ini)")
    a = ap.parse_args()
    html = open(a.html, encoding="utf-8").read()
    secs = []
    for sid in ORDER:
        items = extract(html, sid.upper())
        if not items:
            continue
        kw = {}
        if sid == "skb" and len(items) == 80:
            kw = dict(budget=80 * 60, target=320, max_=400)
        secs.append(section(sid, items, **kw))
    if not secs:
        sys.exit("Tidak ada variabel TKP/TWK/TIU/SKB yang ditemukan di %s" % a.html)
    pkg = {"id": a.id, "title": a.title, "description": a.description, "tags": a.tags, "sections": secs}
    e = save_package(pkg, a.updated)
    print("Paket '%s' ditulis: %s" % (a.id, e["counts"]))


if __name__ == "__main__":
    main()
