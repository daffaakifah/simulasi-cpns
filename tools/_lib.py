# -*- coding: utf-8 -*-
"""Pustaka bersama untuk alat Python (hanya pustaka standar)."""
import json
import os
import re
from datetime import date

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DATA = os.path.join(ROOT, "public", "data")
MANIFEST = os.path.join(DATA, "manifest.json")

TIPS = {
    "tkp": "Cari pola jawaban poin 5: tindakan proaktif, sesuai aturan, dan melibatkan pihak yang tepat.",
    "twk": "Ulangi ringkasan topik terlemah, lalu kerjakan 10 soal baru tentang topik itu.",
    "tiu": "Latih topik terlemah dengan batas waktu 1 menit per soal. Soal figural berbentuk simbol teks; tambahkan latihan gambar dari try out.",
    "skb": "Pelajari ulang konsep topik terlemah dari sumber resmi BPS, lalu ulangi soal yang salah.",
}

# label, anggaran waktu (detik), batas lolos, target, skor maksimal
PRESETS = {
    "tkp": ("TKP", 35 * 60, 166, 195, 225),
    "twk": ("TWK", 25 * 60, 65, 110, 150),
    "tiu": ("TIU", 40 * 60, 80, 135, 175),
    "skb": ("SKB", 70 * 60, None, 220, 275),
}
ORDER = ["tkp", "twk", "tiu", "skb"]


def section(sid, items, label=None, budget=None, pass_=-1, target=None, max_=None, tip=None):
    """Bangun satu bagian dengan nilai bawaan dari PRESETS bila tersedia."""
    p = PRESETS.get(sid)
    if sid == "skb":  # SKB: skor maksimal, target 80%, dan waktu mengikuti jumlah soal
        max_ = max_ if max_ is not None else 5 * len(items)
        target = target if target is not None else int(0.8 * max_)
        budget = budget if budget is not None else 75 * len(items)
    sec = {
        "id": sid,
        "label": label or (p[0] if p else sid.upper()),
        "budgetSec": budget if budget is not None else (p[1] if p else 60 * len(items)),
        "pass": (p[2] if p else None) if pass_ == -1 else pass_,
        "target": target if target is not None else (p[3] if p else int(0.8 * 5 * len(items))),
        "max": max_ if max_ is not None else (p[4] if p else 5 * len(items)),
        "tip": tip or TIPS.get(sid, "Ulangi materi topik terlemah, lalu kerjakan ulang soal yang salah."),
        "items": items,
    }
    return sec


def slug(text):
    s = re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")
    return s or "paket"


def load_manifest():
    if os.path.exists(MANIFEST):
        with open(MANIFEST, encoding="utf-8") as f:
            return json.load(f)
    return {"packages": []}


def save_package(pkg, updated=None):
    """Tulis berkas paket dan perbarui/ganti entri di manifest.json."""
    os.makedirs(DATA, exist_ok=True)
    fname = "data/%s.json" % pkg["id"]
    with open(os.path.join(ROOT, "public", fname), "w", encoding="utf-8") as f:
        json.dump(pkg, f, ensure_ascii=False, separators=(",", ":"))
    man = load_manifest()
    entry = {
        "id": pkg["id"],
        "title": pkg["title"],
        "description": pkg.get("description", ""),
        "tags": pkg.get("tags", []),
        "file": fname,
        "counts": {s["id"]: len(s["items"]) for s in pkg["sections"]},
        "updated": updated or date.today().isoformat(),
    }
    man["packages"] = [p for p in man["packages"] if p["id"] != pkg["id"]] + [entry]
    with open(MANIFEST, "w", encoding="utf-8") as f:
        json.dump(man, f, ensure_ascii=False, indent=2)
        f.write("\n")
    return entry


def check_item(it, where, errors):
    for k in ("aspek", "q", "opts", "pts", "exp"):
        if k not in it:
            errors.append("%s: kolom '%s' tidak ada" % (where, k))
            return
    if not isinstance(it["opts"], list) or len(it["opts"]) != 5:
        errors.append("%s: harus ada tepat 5 opsi" % where)
        return
    if len(set(it["opts"])) != 5 or any(not str(o).strip() for o in it["opts"]):
        errors.append("%s: opsi tidak boleh kosong atau kembar" % where)
    pts = it["pts"]
    if not (isinstance(pts, str) and len(pts) == 5 and pts.isdigit()):
        errors.append("%s: pts harus string 5 digit, ditemukan %r" % (where, pts))
        return
    if sorted(pts) == list("12345"):
        return  # pola TKP
    if sorted(pts) == list("00005") or sorted(pts) == ["0", "0", "0", "0", "5"]:
        return  # pola benar-salah
    errors.append("%s: pts %r bukan permutasi 12345 maupun satu '5' + empat '0'" % (where, pts))
    if not str(it["q"]).strip():
        errors.append("%s: teks soal kosong" % where)
