"""Build the offline glossary from ECDICT (see docs/ECDICT-LICENSE.txt).
Pass the path to ecdict.csv from skywind3000/ECDICT at 39cfb9672c.
"""
import csv
import json
from pathlib import Path
import re
import sys

words = {}
with open(sys.argv[1], encoding="utf-8-sig", newline="") as source:
    for row in csv.DictReader(source):
        word = row["word"]
        if not re.fullmatch(r"[a-z]+(?:[-'][a-z]+)*", word):
            continue
        rank = min(int(row[key] or 0) or 999999 for key in ("bnc", "frq"))
        if rank > 25000 and not row["tag"] and not row["oxford"]:
            continue
        gloss = row["translation"].split(r"\n")[0][:100]
        if gloss:
            words[word] = [row["phonetic"].strip(), gloss.replace(r"\r", "").strip(), row["tag"].strip()]
out = Path(__file__).parent / "docs" / "words.js"
out.write_text("// ECDICT, MIT. See ECDICT-LICENSE.txt\nconst words = " +
               json.dumps(words, ensure_ascii=False, indent=0)
               .replace("<", r"\u003c") + ";\n", encoding="utf-8")
print(len(words), "entries")
