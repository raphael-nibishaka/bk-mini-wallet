# Assessment requirement check

Checked against all three pages of the supplied Software Engineer Exercise PDF.

## Part A: all six requirements implemented

| Requirement | Implementation | Verification |
| --- | --- | --- |
| Load accounts; process transfers in order and update balances | `load_accounts`, `load_transfers`, `process_transfers` in `wallet.py` | Sequential-update test and supplied-data test |
| Reject unknown accounts, nonpositive amounts, self-transfers, and insufficient funds including fees | Validation before any balance change in `process_transfers` | Rejection-rule tests check reasons and unchanged balances |
| Sender-only 1% fee above 10,000 RWF, rounded down | `amount // 100 if amount > 10_000 else 0` | Boundary tests at 9,999, 10,000, 10,001, and 10,199 RWF |
| Print every final balance, total fees, and rejections with reasons | CLI output in `main` | Ran the CLI against the supplied batch |
| At least three automated tests | Eight wallet tests plus seven HTTP tests | All fifteen pass locally and in Docker |
| README with run instructions, assumptions, and improvements | `README.md` | All three topics documented |

The CSV fixtures match the ten accounts and fifteen ordered transfers on page 3.
The supplied batch accepts 8 transfers, rejects 7, and collects 5,147 RWF.
Final balances plus collected fees equal the starting 2,225,500 RWF.

## Part B: all four stretch tasks implemented

The brief requires one; all four are now implemented at the candidate's request.
Integration:

- Read transfers from JSON: `--format json --transfers data/transfers.json`.
- Write results to JSON: `--output output/results.json`.
- Continue after a broken record: demonstrated by `data/transfers-broken.json`
  and verified through a CLI integration test.

CSV and JSON runs produce identical reports for equivalent inputs. The broken
fixture produces the same balances and fees plus one additional rejection.

- Backend: `server.py` exposes `GET /accounts/{id}` and `POST /transfers`, plus
  `GET /accounts` for the frontend. HTTP tests check updates and rejected requests.
- Frontend: `web/` displays balances, account selectors, a whole-RWF amount field,
  fee preview, validation, and success/error messages. Browser verification
  confirmed a successful transfer and same-account validation.
- Mobile: `mobile/` contains a React Native / Expo client with BK branding,
  account cards, transfer selection and review, validation, pull to refresh, and
  API connection settings. Five mobile tests pass, as do TypeScript and lint.
  Android, iOS, and web exports pass. Expo reports Expo Go compatibility.
  Physical Android testing in Expo Go passed: all ten balances loaded and two
  Aline-to-Eric transfers (20,000 and 10,000 RWF) charged 200 and 0 RWF respectively.
  Final balances of 219,800 and 110,000 RWF were verified through the API.
  Screenshots are included in `docs/screenshots/`. Physical iOS testing remains unverified.
- DevOps: `Dockerfile` builds an unprivileged Python image; `.dockerignore`
  excludes local artifacts. `.github/workflows/ci.yml` runs tests, builds the
  image, tests inside it, and smoke-checks the running container. Hosted execution
  requires pushing the repository to GitHub.

Local verification: all 15 Python tests passed and `node --check web/app.js`
passed. Docker verification is now complete:

- `docker build --progress=plain -t mini-wallet .` succeeded.
- `docker run --rm mini-wallet python -m unittest discover -s tests -v` passed
  all 15 tests inside the Linux container.
- `python scripts/check_container.py mini-wallet` passed checks for frontend
  assets, API transfer success, fees, updated balances, rejected overspending
  without balance changes, and the non-root user. The temporary container was removed.
- The JSON batch CLI ran inside the image with the broken-record fixture and
  wrote its report to `/tmp/wallet-results.json`, collecting the expected 5,147 RWF.

The earlier Docker CDN DNS failure did not recur; the original Dockerfile built
without changes to system networking. CI now uses the same container smoke-check
script. The GitHub Actions workflow has not yet run on a hosted repository.

## Submission and candidate responsibilities

- Local Git history contains separate implementation, test, fixture, and
  documentation commits, followed by this verification checklist.
- Submission will use a hosted Git repository with source, fixtures, tests,
  documentation, and commit history. Generated reports, ZIPs, and Python caches
  are excluded from Git and have been removed from the workspace.
- Sending the repository link to HR by the communicated deadline remains
  the candidate's responsibility. Nothing has been sent or published.
- The brief permits AI tools and requires the candidate to explain every line.
  The README discloses AI assistance. Review the code and practise running it,
  explaining the rules, and making a small change for the interview.
