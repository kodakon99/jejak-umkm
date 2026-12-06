"""Demo data for the book-photo reader: the owner's handwritten November 2026 recap (two photos)
and two bank statements built from it, using the same rules as generate_samples.py.

  buku_contoh.json                  what the reader returned for the two photos, every figure checked by hand
  bank_statement_buku_cocok.csv     the bank agrees with the book: Jejak finds nothing to fix
  bank_statement_buku_selisih.csv   five planted mismatches (listed below), each one a different check

Run: python3 generate_book_samples.py   (writes to web/public/samples/)
"""
import csv
import datetime as dt
import json
from pathlib import Path

OUT = Path(__file__).parent / "web" / "public" / "samples"
MDR = 0.007  # QRIS fee, same as QRIS_FEE in web/lib/engine/reconcile.ts
DEPOSIT_SHARE = 0.7  # the owner banks about 70% of each week's cash and keeps the rest for change and shopping

book = json.loads((OUT / "buku_contoh.json").read_text())
days = {}
for p in book["pages"]:
    for d in p["days"]:
        dd, mm, yy = map(int, d["date"].split("/"))
        days[dt.date(yy, mm, dd)] = {"cash": d["cash"], "qris": d["qris"]}
start, end = min(days), max(days)


def statement(name, plants):
    events = []
    # QRIS settles the next working day, net of the fee; Friday to Sunday settle on Monday.
    settle = {}
    for d in sorted(days):
        wd = d.weekday()
        sd = d + dt.timedelta(1 if wd <= 3 else 7 - wd)
        settle.setdefault(sd, []).append(d)
    for sd, srcs in sorted(settle.items()):
        if sd > end:
            continue  # settles in December, after the statement
        gross = sum(plants.get("qris", {}).get(s, days[s]["qris"]) for s in srcs)
        label = srcs[0].strftime("%d/%m") if len(srcs) == 1 else f"{srcs[0]:%d/%m}-{srcs[-1]:%d/%m}"
        if label in plants.get("drop_qris", ()):
            continue
        events.append((sd, f"SETTLEMENT QRIS {label}", round(gross * (1 - MDR)), "CR"))
    # Cash goes to the bank every Monday: the previous week's takings, less what the owner keeps.
    for d in sorted(days):
        if d.weekday() == 0 and d > start:
            window = [x for x in (d - dt.timedelta(k) for k in range(7, 0, -1)) if x in days]
            share = plants.get("deposit_share", {}).get(d, DEPOSIT_SHARE)
            events.append((d, "SETORAN TUNAI", int(share * sum(days[x]["cash"] for x in window)) // 10_000 * 10_000, "CR"))
    # Two shopping trips paid by transfer, matching the book's "Belanja" lines; the rest was paid in cash.
    events.append((dt.date(2026, 11, 12), "TRF KE TOKO SUMBER REJEKI", 230_000, "DB"))
    events.append((dt.date(2026, 11, 24), "TRF KE TOKO SUMBER REJEKI", 330_000, "DB"))
    # Not business: set aside by Jejak.
    events.append((dt.date(2026, 11, 16), "TRF KE IBU (PRIBADI)", 300_000, "DB"))
    events.append((dt.date(2026, 11, 30), "BIAYA ADM", 15_000, "DB"))
    events.append((dt.date(2026, 11, 30), "BUNGA", 3_870, "CR"))
    events += plants.get("extra", [])
    events.sort(key=lambda e: e[0])
    balance = 1_800_000
    with open(OUT / name, "w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["Tanggal", "Keterangan", "Mutasi", "DB/CR", "Saldo"])
        w.writerow([start.strftime("%d/%m/%Y"), "SALDO AWAL", "", "", f"{balance:,.2f}"])
        for d, desc, amt, typ in events:
            balance += amt if typ == "CR" else -amt
            w.writerow([d.strftime("%d/%m/%Y"), desc, f"{amt:,.2f}", typ, f"{balance:,.2f}"])


statement("bank_statement_buku_cocok.csv", {})
statement("bank_statement_buku_selisih.csv", {
    # 1. QRIS 18/11: the book says 440.000, the bank paid out 340.000 (a 3 read as a 4 when writing it up).
    "qris": {dt.date(2026, 11, 18): 340_000},
    # 2. QRIS 10/11 never reached this account (paid to another QRIS or account).
    "drop_qris": ("10/11",),
    # 3. The deposit on Monday 16/11 is far below the usual share of that week's cash.
    "deposit_share": {dt.date(2026, 11, 16): 0.45},
    "extra": [
        # 4. Money in that is not in the book: the bank officer will ask about it.
        (dt.date(2026, 11, 19), "TRF DARI HENDRA WIJAYA", 2_000_000, "CR"),
        # 5. A shop payment with no expense written in the book.
        (dt.date(2026, 11, 20), "TRF KE TOKO MAJU JAYA", 450_000, "DB"),
    ],
})
print("wrote", OUT / "bank_statement_buku_cocok.csv", "and", OUT / "bank_statement_buku_selisih.csv")
