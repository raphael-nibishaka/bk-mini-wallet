import json
from pathlib import Path
import subprocess
import sys
import tempfile
import unittest

from wallet import Account, load_accounts, load_transfers, process_transfers


ROOT = Path(__file__).resolve().parents[1]


class WalletTests(unittest.TestCase):
    def transfer(self, amount, sender="a", receiver="b", identifier="test"):
        return dict(id=identifier, from_account=sender, to_account=receiver, amount=amount)

    def accounts(self, balance=100_000):
        return {"a": Account("a", "Alice", balance), "b": Account("b", "Bob", 0)}

    def test_fee_threshold_rounding_and_sender_only_charge(self):
        for amount, fee in [(9999, 0), (10000, 0), (10001, 100), (10199, 101)]:
            with self.subTest(amount=amount):
                accounts = self.accounts()
                report = process_transfers(accounts, [self.transfer(amount)])
                self.assertEqual(accounts["a"].balance, 100_000 - amount - fee)
                self.assertEqual(accounts["b"].balance, amount)
                self.assertEqual(report["total_fees"], fee)

    def test_rejections_leave_balances_and_fees_unchanged(self):
        cases = [
            (self.transfer(100, sender="missing"), "does not exist"),
            (self.transfer(100, receiver="missing"), "does not exist"),
            (self.transfer(0), "greater than zero"),
            (self.transfer(-1), "greater than zero"),
            (self.transfer(100, receiver="a"), "different accounts"),
            (self.transfer(10001), "insufficient funds"),
        ]
        for record, reason in cases:
            with self.subTest(record=record):
                accounts = self.accounts(10001)
                report = process_transfers(accounts, [record])
                self.assertEqual([a.balance for a in accounts.values()], [10001, 0])
                self.assertEqual(report["total_fees"], 0)
                self.assertIn(reason, report["rejected_transfers"][0]["reason"])

    def test_exact_balance_including_fee_is_accepted(self):
        accounts = self.accounts(10101)
        report = process_transfers(accounts, [self.transfer(10001)])
        self.assertEqual(accounts["a"].balance, 0)
        self.assertEqual(report["total_fees"], 100)

    def test_transfers_use_updated_balances_in_order(self):
        accounts = self.accounts(100)
        report = process_transfers(accounts, [self.transfer(100), self.transfer(100, "b", "a")])
        self.assertEqual(report["accepted_count"], 2)
        self.assertEqual(accounts["a"].balance, 100)

    def test_broken_records_do_not_stop_batch(self):
        broken = [None, {}, self.transfer(True), self.transfer(1.5), self.transfer("oops")]
        report = process_transfers(self.accounts(), broken + [self.transfer(100)])
        self.assertEqual(len(report["rejected_transfers"]), 5)
        self.assertEqual(report["accepted_count"], 1)

    def test_assessment_dataset_and_money_conservation(self):
        accounts = load_accounts(ROOT / "data/accounts.csv")
        initial = sum(a.balance for a in accounts.values())
        report = process_transfers(accounts, load_transfers(ROOT / "data/transfers.csv", "csv"))
        self.assertEqual([a.balance for a in accounts.values()],
                         [259500, 30000, 897000, 200000, 15000, 45003, 678800, 5000, 50, 90000])
        self.assertEqual(report["total_fees"], 5147)
        self.assertEqual(report["accepted_count"], 8)
        self.assertEqual([r["id"] for r in report["rejected_transfers"]],
                         ["T03", "T04", "T05", "T06", "T07", "T09", "T15"])
        self.assertEqual(sum(a.balance for a in accounts.values()) + report["total_fees"], initial)

    def test_json_cli_writes_report_and_continues_after_broken_record(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "transfers.json"
            output = Path(directory) / "report.json"
            source.write_text(json.dumps([None, self.transfer(100, "1000123401", "1000123402")]))
            result = subprocess.run([sys.executable, str(ROOT / "wallet.py"), "--accounts",
                                     str(ROOT / "data/accounts.csv"), "--transfers", str(source),
                                     "--format", "json", "--output", str(output)],
                                    capture_output=True, text=True)
            self.assertEqual(result.returncode, 0, result.stderr)
            report = json.loads(output.read_text())
            self.assertEqual(report["accepted_count"], 1)
            self.assertEqual(len(report["rejected_transfers"]), 1)

    def test_invalid_json_document_reports_clear_error(self):
        with tempfile.TemporaryDirectory() as directory:
            source = Path(directory) / "broken.json"
            source.write_text("[")
            result = subprocess.run([sys.executable, str(ROOT / "wallet.py"), "--accounts",
                                     str(ROOT / "data/accounts.csv"), "--transfers", str(source),
                                     "--format", "json"], capture_output=True, text=True)
            self.assertEqual(result.returncode, 2)
            self.assertIn("Error:", result.stderr)
            self.assertNotIn("Traceback", result.stderr)


if __name__ == "__main__":
    unittest.main()
