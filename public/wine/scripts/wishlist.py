"""Append confirmed bottle wishes to a local copy of the public wine CSV."""
import csv
import io
import json
from pathlib import Path
import re
import sys
import unicodedata

HEADER = ["list", "winery", "wine", "vintage", "style", "type", "vivino_avg"]


def key(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text.casefold()) if c.isalnum())


def add(current, wishes):
    rows = list(csv.reader(io.StringIO(current, newline=""), strict=True))
    if not rows or rows[0] != HEADER or any(len(row) != 7 for row in rows):
        raise ValueError("Check the original CSV and header")
    if not isinstance(wishes, list):
        raise ValueError("Expected a JSON array")
    existing = {(key(row[1]), key(row[2]), row[3].strip().upper())
                for row in rows[1:] if row[0] == "wishlist"}
    newline = "\r\n" if "\r\n" in current else "\n"
    buf = io.StringIO(newline="")
    writer = csv.writer(buf, lineterminator=newline)
    for wish in wishes:
        if not isinstance(wish, dict) or set(wish) - {"winery", "wine", "vintage"}:
            raise ValueError("Only winery, wine and optional vintage are public")
        names = []
        for field in ("winery", "wine"):
            value = wish.get(field)
            if not isinstance(value, str) or not key(value) or len(value) > 160 or not value.isprintable() or value.strip()[0] in "=+-@":
                raise ValueError("Check " + field)
            names.append(value.strip())
        vintage = wish.get("vintage", "")
        if not isinstance(vintage, str) or not re.fullmatch(r"[12][0-9]{3}|NV|", vintage):
            raise ValueError("Use YYYY, NV or omit vintage")
        identity = (key(names[0]), key(names[1]), vintage)
        if identity in existing or (not vintage and any(k[:2] == identity[:2] for k in existing)):
            continue
        writer.writerow(["wishlist", *names, vintage, "", "", ""])
        existing.add(identity)
    if not buf.tell():
        return current
    return current + ("" if current.endswith("\n") else newline) + buf.getvalue()


if __name__ == "__main__":
    source, entries, output = map(Path, sys.argv[1:])
    original = source.read_bytes().decode("utf-8")
    updated = add(original, json.loads(entries.read_text(encoding="utf-8")))
    output.write_bytes(updated.encode("utf-8"))
    print("changed" if updated != original else "unchanged")
