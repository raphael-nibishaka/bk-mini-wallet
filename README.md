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

Fifteen automated tests cover the fee threshold and floor rounding, sender-only
fees, each required rejection rule, exact available funds, sequential updates,
malformed records, the supplied dataset, conservation of money, JSON CLI output,
and invalid JSON document handling. HTTP tests also cover the API, concurrent
transfers, serving the frontend assets, and limiting Expo preview origins.

## REST API and frontend

The primary mobile client is now a React Native / Expo application in `mobile/`.
See [mobile setup and Expo Go instructions](mobile/README.md) for phone connection,
screens, and checks. The browser frontend remains available below.

```sh
python server.py
```

Open http://127.0.0.1:8000 to see balances and send a transfer. The form validates
required accounts, different sender/receiver, positive whole amounts, and funds
including the displayed fee. Server validation remains authoritative if balances
change after the page loads. Refresh reloads balances from the server.

| Endpoint | Result |
| --- | --- |
| `GET /accounts` | All accounts in an `accounts` array |
| `GET /accounts/{id}` | Account object, or 404 with a JSON error |
| `POST /transfers` | 201 with ID, fee, and updated accounts; 400 for a rejected transfer |

Example JSON request body for `POST /transfers` (use `Content-Type: application/json`):

```json
{"id":"demo-1","from_account":"1000123401","to_account":"1000123402","amount":20000}
```

The API returns JSON errors for malformed requests. A wrong content type returns
415; transfer request bodies are limited to 16 KiB. The server uses the same
wallet processor as the batch CLI. A lock protects validation and balance updates
within this server process. Static serving permits only the three frontend assets.

The server starts with the original account CSV and does not process the sample
batch automatically. Balances persist in memory across requests and reset on
restart. IDs identify records but are not idempotency keys; do not automatically
retry a transfer after an uncertain network result. This is a local demonstration
without authentication or durable storage; the standard-library HTTP server is
not intended for public production hosting. Stop it with Ctrl+C.

## Docker and GitHub Actions

With Docker Desktop / Docker Engine running:

```sh
docker build -t mini-wallet .
docker run --rm -p 127.0.0.1:8000:8000 mini-wallet
```

Open the same local URL. The image runs as an unprivileged user. To run its tests:

```sh
docker run --rm mini-wallet python -m unittest discover -s tests -v
```

To verify the running container from the host:

```sh
python scripts/check_container.py mini-wallet
```

This starts a temporary container on a free loopback port, checks frontend assets,
a successful transfer and fee, updated balances, rejection without balance changes,
and the non-root user, then removes the container even if a check fails.

Local Docker verification passed: the image built, all 15 tests passed inside
the container, and the running-container checks passed. The earlier base-image
download failure was temporary DNS resolution of Docker's CDN; retrying the
unchanged Dockerfile succeeded without network configuration changes. If it
recurs, check Docker Desktop's network/DNS access and retry the build.

`.github/workflows/ci.yml` runs on pushes, pull requests, and manual dispatch.
It executes the test suite on Python 3.13, builds the image, runs tests inside it,
and checks the running container's API and frontend. Push this repository to
GitHub to execute the hosted workflow; no deployment or publishing is configured.

Configuration references: [checkout](https://github.com/actions/checkout),
[setup-python](https://github.com/actions/setup-python), and the
[official Python image](https://hub.docker.com/_/python).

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
`tests/test_wallet.py`; sample inputs live in `data/`. `server.py` adds the HTTP
adapter and serves `web/`. HTTP integration tests live in `tests/test_api.py`.

## With more time

I would add durable database transactions and concurrent balance protection,
idempotency keys for retries, an audit trail, and streaming processing for large
files. A production service would also need authentication and authorization.

## Submission and preparation

Submit a repository link or ZIP as requested by HR. Review and understand every
line before the walkthrough, and disclose AI assistance where asked. Be prepared
to explain integer fee rounding, why T03 fails, and how later transfers depend
on earlier balance updates. This implementation was built with AI assistance.
