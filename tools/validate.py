# -*- coding: utf-8 -*-
"""Validasi semua paket di public/data. Pakai: python3 -I tools/validate.py"""
import json
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from _lib import ROOT, MANIFEST, check_item  # noqa: E402


def main():
    errors = []
    if not os.path.exists(MANIFEST):
        print("GALAT: manifest.json tidak ditemukan di", MANIFEST)
        return 1
    man = json.load(open(MANIFEST, encoding="utf-8"))
    ids = [p["id"] for p in man["packages"]]
    if len(ids) != len(set(ids)):
        errors.append("manifest: ada id paket ganda")
    total = 0
    for p in man["packages"]:
        path = os.path.join(ROOT, "public", p["file"])
        if not os.path.exists(path):
            errors.append("%s: berkas %s tidak ada" % (p["id"], p["file"]))
            continue
        pkg = json.load(open(path, encoding="utf-8"))
        if pkg.get("id") != p["id"]:
            errors.append("%s: id di berkas (%s) berbeda dengan manifest" % (p["id"], pkg.get("id")))
        secs = {s["id"]: s for s in pkg.get("sections", [])}
        if not secs:
            errors.append("%s: tidak ada bagian (sections)" % p["id"])
        if set(secs) != set(p["counts"]):
            errors.append("%s: bagian di berkas %s != counts manifest %s" % (p["id"], sorted(secs), sorted(p["counts"])))
        for sid, s in secs.items():
            for k in ("label", "budgetSec", "max", "target"):
                if k not in s:
                    errors.append("%s/%s: kolom '%s' tidak ada" % (p["id"], sid, k))
            if "pass" not in s:
                errors.append("%s/%s: kolom 'pass' tidak ada (boleh null)" % (p["id"], sid))
            n = len(s.get("items", []))
            if p["counts"].get(sid) != n:
                errors.append("%s/%s: jumlah soal %d != counts manifest %s" % (p["id"], sid, n, p["counts"].get(sid)))
            for i, it in enumerate(s.get("items", []), 1):
                check_item(it, "%s/%s soal %d" % (p["id"], sid, i), errors)
            total += n
    if errors:
        print("DITEMUKAN %d MASALAH:" % len(errors))
        for e in errors:
            print(" -", e)
        return 1
    print("OK: %d paket, %d soal, semua valid." % (len(man["packages"]), total))
    return 0


if __name__ == "__main__":
    sys.exit(main())
