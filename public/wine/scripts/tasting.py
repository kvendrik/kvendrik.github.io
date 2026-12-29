"""Merge one tasting into a journal. Only read and write local JSON files."""
import argparse
import datetime
import json
import math
from pathlib import Path
import re
import sys
import unicodedata


def key(text):
    return "".join(c for c in unicodedata.normalize("NFKD", text.casefold()) if c.isalnum())


def validate(entry):
    if not isinstance(entry, dict) or set(entry) - {"date", "winery", "wine", "vintage", "rating", "notes", "grapes", "region", "country", "type", "vivino_avg"}:
        raise ValueError("Unexpected tasting fields")
    for field in ("date", "winery", "wine"):
        if not isinstance(entry.get(field), str) or not key(entry[field]):
            raise ValueError(f"Missing {field}")
    for field, value in entry.items():
        if field == "vivino_avg":
            if type(value) not in (int, float) or not 1 <= value <= 5 or not math.isfinite(value):
                raise ValueError("Vivino average must be a number from 1 to 5")
        elif field == "rating":
            if type(value) not in (int, float) or not 1 <= value <= 5 or round(value, 1) != value:
                raise ValueError("Use 1–5 stars, at most one decimal")
        elif not isinstance(value, str) or not value.strip() or len(value.encode("utf-16-le")) // 2 > (1600 if field == "notes" else 160):
            raise ValueError(f"Invalid {field}")
        else:
            entry[field] = value.strip()
    if datetime.date.fromisoformat(entry["date"]).isoformat() != entry["date"]:
        raise ValueError("Use YYYY-MM-DD")
    if "vintage" in entry and not re.fullmatch(r"[12][0-9]{3}|NV", entry["vintage"]):
        raise ValueError("Use YYYY, NV or omit vintage")


def merge(rows, entry, correct=False):
    validate(entry)
    if not isinstance(rows, list):
        raise ValueError("Expected journal array")
    for row in rows:
        validate(row)
    found = [r for r in rows if r["date"] == entry["date"]
             and all(key(r[k]) == key(entry[k]) for k in ("winery", "wine"))
             and (not r.get("vintage") or not entry.get("vintage") or entry["vintage"] == r["vintage"])]
    if not found:
        if correct:
            raise ValueError("No matching tasting to correct")
        rows.append(entry)
    else:
        if len(found) != 1:
            raise ValueError("Ambiguous tasting, check vintage")
        row = found[0]
        for field in ("vintage", "rating", "notes", "grapes", "region", "country", "type", "vivino_avg"):
            if field in entry:
                if field in row and row[field] != entry[field] and not correct:
                    raise ValueError(f"Check existing {field} before replacing it")
                row[field] = entry[field]
    return rows


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("journal", type=Path)
    parser.add_argument("tasting", type=Path)
    parser.add_argument("output", type=Path)
    parser.add_argument("--correct", action="store_true")
    args = parser.parse_args()
    prior = json.loads(args.journal.read_text(encoding="utf-8"))
    before = json.dumps(prior, sort_keys=True)
    updated = merge(prior, json.loads(args.tasting.read_text(encoding="utf-8")), args.correct)
    args.output.write_text(json.dumps(updated, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print("unchanged" if json.dumps(updated, sort_keys=True) == before else "changed")
    # Keep stdout compatible with callers. A successful merge only covers the
    # journal, so surface the exact identity to check even on an unchanged retry.
    latest = max((row for row in reversed(updated) if "rating" in row),
                 key=lambda row: row["date"], default=None)
    if latest:
        identity = {k: latest[k] for k in ("winery", "wine", "vintage") if k in latest}
        print("Last tried ·", json.dumps(identity, ensure_ascii=False), file=sys.stderr)
        print("Check bottles.json and compare the rendered front to the reference photo. "
              "Report any pending label separately from the tasting.", file=sys.stderr)
