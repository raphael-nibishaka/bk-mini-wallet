# Assessment requirement check

Checked against all three pages of the supplied Software Engineer Exercise PDF.

## Part A: all six requirements implemented

| Requirement | Implementation | Verification |
| --- | --- | --- |
| Load accounts; process transfers in order and update balances | `load_accounts`, `load_transfers`, `process_transfers` in `wallet.py` | Sequential-update test and supplied-data test |
| Reject unknown accounts, nonpositive amounts, self-transfers, and insufficient funds including fees | Validation before any balance change in `process_transfers` | Rejection-rule tests check reasons and unchanged balances |
| Sender-only 1% fee above 10,000 RWF, rounded down | `amount // 100 if amount > 10_000 else 0` | Boundary tests at 9,999, 10,000, 10,001, and 10,199 RWF |
| Print every final balance, total fees, and rejections with reasons | CLI output in `main` | Ran the CLI against the supplied batch |
| At least three automated tests | Eight test methods in `tests/test_wallet.py` | All eight pass |
| README with run instructions, assumptions, and improvements | `README.md` | All three topics documented |

The CSV fixtures match the ten accounts and fifteen ordered transfers on page 3.
The supplied batch accepts 8 transfers, rejects 7, and collects 5,147 RWF.
Final balances plus collected fees equal the starting 2,225,500 RWF.

## Part B: selected integration stretch task implemented

The brief says to pick one stretch task. The selected task is integration:

- Read transfers from JSON: `--format json --transfers data/transfers.json`.
- Write results to JSON: `--output output/results.json`.
- Continue after a broken record: demonstrated by `data/transfers-broken.json`
  and verified through a CLI integration test.

CSV and JSON runs produce identical reports for equivalent inputs. The broken
fixture produces the same balances and fees plus one additional rejection.
The API, frontend/mobile, and DevOps options are unselected alternatives.

## Submission and candidate responsibilities

- Local Git history contains separate implementation, test, fixture, and
  documentation commits, followed by this verification checklist.
- A source ZIP is generated at `output/mini-wallet-submission.zip`. This ZIP
  contains committed source, fixtures, tests, and documentation; Git history
  remains in the local repository. Share a hosted repository if reviewers need
  to inspect the history directly.
- Sending the ZIP or repository link to HR by the communicated deadline remains
  the candidate's responsibility. Nothing has been sent or published.
- The brief permits AI tools and requires the candidate to explain every line.
  The README discloses AI assistance. Review the code and practise running it,
  explaining the rules, and making a small change for the interview.
