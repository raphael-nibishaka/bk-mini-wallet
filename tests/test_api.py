import json
from threading import Thread
import unittest
from urllib.error import HTTPError
from urllib.request import Request, urlopen

from server import create_server


class APITests(unittest.TestCase):
    def setUp(self):
        self.server = create_server(port=0)
        self.thread = Thread(target=self.server.serve_forever, daemon=True)
        self.thread.start()
        self.base = f"http://127.0.0.1:{self.server.server_port}"

    def tearDown(self):
        self.server.shutdown()
        self.server.server_close()
        self.thread.join()

    def request(self, path, body=None, content_type="application/json"):
        request = Request(self.base + path, data=body,
                          headers={"Content-Type": content_type})
        try:
            response = urlopen(request, timeout=5)
        except HTTPError as error:
            response = error
        with response:
            return response.status, json.load(response)

    def test_accounts_and_unknown_account(self):
        status, data = self.request("/accounts")
        self.assertEqual(status, 200)
        self.assertEqual(len(data["accounts"]), 10)
        self.assertEqual(self.request("/accounts/1000123401")[1]["balance"], 250000)
        self.assertEqual(self.request("/accounts/missing")[0], 404)

    def test_transfer_updates_both_accounts_and_returns_fee(self):
        body = json.dumps(dict(id="API-1", from_account="1000123401",
                               to_account="1000123402", amount=20000)).encode()
        status, result = self.request("/transfers", body)
        self.assertEqual(status, 201)
        self.assertEqual(result["fee"], 200)
        self.assertEqual(self.request("/accounts/1000123401")[1]["balance"], 229800)
        self.assertEqual(self.request("/accounts/1000123402")[1]["balance"], 35000)

    def test_rejected_transfer_does_not_change_balance(self):
        body = json.dumps(dict(id="API-2", from_account="1000123401",
                               to_account="1000123402", amount=999999)).encode()
        status, result = self.request("/transfers", body)
        self.assertEqual(status, 400)
        self.assertIn("insufficient funds", result["error"])
        self.assertEqual(self.request("/accounts/1000123401")[1]["balance"], 250000)

    def test_invalid_requests_return_json_errors(self):
        for body in (b"{", b"null", b"{}"):
            with self.subTest(body=body):
                self.assertEqual(self.request("/transfers", body)[0], 400)
        self.assertEqual(self.request("/transfers", b"{}", "text/plain")[0], 415)
        self.assertEqual(self.request("/missing", b"{}")[0], 404)
