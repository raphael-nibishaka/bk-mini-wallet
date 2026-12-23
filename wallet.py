"""Batch wallet processor. All money is represented as whole RWF integers."""

import argparse
import csv
import json
from dataclasses import dataclass
from pathlib import Path


@dataclass
class Account:
    account_number: str
    name: str
    balance: int


def whole_number(value):
    """Accept integer JSON values or integer strings, never floats or booleans."""
    if type(value) is int:
        return value
    if isinstance(value, str):
        return int(value)
    raise ValueError("must be a whole number")


def load_accounts(path):
    accounts = {}
    with open(path, encoding="utf-8-sig", newline="") as source:
        reader = csv.DictReader(source)
        required = {"account_number", "name", "balance"}
        if not required.issubset(reader.fieldnames or []):
            raise ValueError("accounts file must contain account_number, name, balance")
        for line, row in enumerate(reader, 2):
            try:
                number = row["account_number"].strip()
                name = row["name"].strip()
                balance = whole_number(row["balance"])
                if not number or not name or balance < 0 or number in accounts:
                    raise ValueError("empty name/number, negative balance, or duplicate account")
                accounts[number] = Account(number, name, balance)
            except (ValueError, TypeError, AttributeError) as error:
                raise ValueError(f"invalid account on line {line}: {error}") from error
    return accounts


def load_transfers(path, file_format):
    with open(path, encoding="utf-8-sig", newline="") as source:
        if file_format == "json":
            records = json.load(source)
            if not isinstance(records, list):
                raise ValueError("JSON transfers must be an array")
            return records
        reader = csv.DictReader(source)
        required = {"id", "from_account", "to_account", "amount"}
        if not required.issubset(reader.fieldnames or []):
            raise ValueError("transfers file must contain id, from_account, to_account, amount")
        return list(reader)


def process_transfers(accounts, records):
    """Apply records sequentially; rejected records never change balances."""
    rejected = []
    total_fees = 0
    accepted = 0
    for position, record in enumerate(records, 1):
        transfer_id = f"record-{position}"
        try:
            if not isinstance(record, dict):
                raise ValueError("record must be an object")
            if isinstance(record.get("id"), str) and record["id"].strip():
                transfer_id = record["id"].strip()
            else:
                raise ValueError("id must be a non-empty string")
            sender = record.get("from_account")
            receiver = record.get("to_account")
            if not all(isinstance(value, str) and value.strip() for value in (sender, receiver)):
                raise ValueError("from_account and to_account must be non-empty strings")
            sender, receiver = sender.strip(), receiver.strip()
            try:
                amount = whole_number(record.get("amount"))
            except (ValueError, TypeError):
                raise ValueError("amount must be a whole number") from None
            if sender not in accounts or receiver not in accounts:
                raise ValueError("sender or receiver account does not exist")
            if amount <= 0:
                raise ValueError("amount must be greater than zero")
            if sender == receiver:
                raise ValueError("sender and receiver must be different accounts")
            fee = amount // 100 if amount > 10_000 else 0
            if accounts[sender].balance < amount + fee:
                raise ValueError("insufficient funds for amount plus fee")
            accounts[sender].balance -= amount + fee
            accounts[receiver].balance += amount
            total_fees += fee
            accepted += 1
        except ValueError as error:
            rejected.append({"id": transfer_id, "record_number": position, "reason": str(error)})
    return {
        "accounts": [vars(account).copy() for account in accounts.values()],
        "total_fees": total_fees,
        "accepted_count": accepted,
        "rejected_transfers": rejected,
    }


def main(argv=None):
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--accounts", type=Path, default=Path("data/accounts.csv"))
    parser.add_argument("--transfers", type=Path, default=Path("data/transfers.csv"))
    parser.add_argument("--format", choices=("csv", "json"), default="csv")
    parser.add_argument("--output", type=Path, help="also write the report as JSON")
    args = parser.parse_args(argv)
    try:
        accounts = load_accounts(args.accounts)
        records = load_transfers(args.transfers, args.format)
        report = process_transfers(accounts, records)
        if args.output:
            args.output.parent.mkdir(parents=True, exist_ok=True)
            args.output.write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")
    except (OSError, ValueError, csv.Error) as error:
        parser.exit(2, f"Error: {error}\n")
    print("Final balances (RWF)")
    for account in report["accounts"]:
        print(f"{account['account_number']} | {account['name']} | {account['balance']:,}")
    print(f"\nTotal fees: {report['total_fees']:,} RWF")
    print(f"Accepted transfers: {report['accepted_count']}")
    print("Rejected transfers:")
    for rejection in report["rejected_transfers"]:
        print(f"  {rejection['id']}: {rejection['reason']}")
    if not report["rejected_transfers"]:
        print("  None")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
