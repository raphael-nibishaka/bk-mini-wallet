# Mini Wallet

A small Python batch processor for the Bank of Kigali internship exercise.
It loads accounts, processes transfers in file order, and prints balances,
fees, and rejected transfers with reasons. Uses Python 3.10+ and the standard
library only; no package installation is required.

## Run

From the project directory:

```sh
python wallet.py
```

On Windows, `py` can replace `python` if that is your installed launcher.
Input paths default to `data/accounts.csv` and `data/transfers.csv`.
Run `python wallet.py --help` for all options.

## Stretch task: JSON integration

Read JSON transfers and save a structured JSON report:

```sh
python wallet.py --format json --transfers data/transfers.json --output output/results.json
```

Demonstrate a broken record without stopping later transfers:

```sh
python wallet.py --format json --transfers data/transfers-broken.json --output output/broken-results.json
```

The second fixture contains the original 15 transfers plus one deliberately
invalid record. It produces the same balances and fees, with an additional
rejection. The report includes every final account, total fees, accepted count,
and rejections identified by transfer ID and one-based record number.

## Tests

```sh
python -m unittest discover -s tests -v
```

Eight automated tests cover the fee threshold and floor rounding, sender-only
fees, each required rejection rule, exact available funds, sequential updates,
malformed records, the supplied dataset, conservation of money, JSON CLI output,
and invalid JSON document handling.

## Rules and assumptions

- Money is whole RWF. Python integers avoid floating-point rounding errors.
- Account numbers and transfer IDs are strings. Surrounding whitespace is removed.
- A transfer above 10,000 RWF costs `amount // 100`; smaller transfers are free.
  The sender pays amount plus fee, and the receiver gets only the amount.
- Rejected transfers change no balances and collect no fee. Processing continues.
- Validation checks record structure, account existence, positive amount,
  different accounts, then sufficient funds. If several rules fail, the first
  failure is reported.
- Account input must have unique, non-empty account numbers, non-empty names,
  and non-negative integer balances. Invalid account data stops the batch because
  it cannot establish reliable starting balances.
- CSV files have headers as shown in the provided fixtures. JSON transfers are
  an array of objects with `id`, `from_account`, `to_account`, and `amount`.
  Integer strings are accepted; floats, booleans, and fractional amounts are rejected.
- A malformed record within a valid JSON array is rejected individually. An
  unreadable file, invalid JSON syntax, or a non-array JSON document stops with
  a clear error and exit code 2. Successful processing exits 0 even when individual
  transfers are rejected.
- Each invocation starts fresh from the account file. Transfers are processed
  once per listed record; duplicate IDs are not treated as retries.
- This exercise stores balances in memory. It does not persist account changes
  back to the source CSV.

## Expected result for the supplied data

8 accepted transfers; 5,147 RWF in total fees.
Rejected: T03 (insufficient funds including fee), T04 (unknown account),
T05 (same account), T06 (zero amount), T07 (negative amount),
T09 (insufficient funds), T15 (insufficient funds).

| Account | Final balance (RWF) |
| --- | ---: |
| 1000123401 | 259,500 |
| 1000123402 | 30,000 |
| 1000123403 | 897,000 |
| 1000123404 | 200,000 |
| 1000123405 | 15,000 |
| 1000123406 | 45,003 |
| 1000123407 | 678,800 |
| 1000123408 | 5,000 |
| 1000123409 | 50 |
| 1000123410 | 90,000 |

Final account balances plus fees equal the starting total of 2,225,500 RWF.

## Code walkthrough

`wallet.py` contains account loading, CSV/JSON transfer loading, the shared
`process_transfers` function, and the command-line entry point. The processor
validates everything before changing either balance. Tests live in
`tests/test_wallet.py`; sample inputs live in `data/`.

## With more time

I would add durable database transactions and concurrent balance protection,
idempotency keys for retries, an audit trail, and streaming processing for large
files. A production service would also need authentication and authorization.

## Submission and preparation

Submit a repository link or ZIP as requested by HR. Review and understand every
line before the walkthrough, and disclose AI assistance where asked. Be prepared
to explain integer fee rounding, why T03 fails, and how later transfers depend
on earlier balance updates. This implementation was built with AI assistance.
