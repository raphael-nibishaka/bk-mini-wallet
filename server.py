"""Local wallet demo API and web server (standard library only)."""

import argparse
import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Lock
from urllib.parse import urlsplit

from wallet import load_accounts, process_transfers

ROOT = Path(__file__).resolve().parent


def create_server(host="127.0.0.1", port=8000, accounts_path=None):
    accounts = load_accounts(accounts_path or ROOT / "data/accounts.csv")
    lock = Lock()

    class Handler(BaseHTTPRequestHandler):
        def respond(self, status, payload):
            self.send_body(status, json.dumps(payload).encode(), "application/json; charset=utf-8")

        def send_body(self, status, body, content_type):
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", "no-store")
            self.send_header("X-Content-Type-Options", "nosniff")
            # Expo's local web preview uses another port; native apps do not use CORS.
            if self.headers.get("Origin") in ("http://localhost:8081", "http://127.0.0.1:8081"):
                self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
                self.send_header("Vary", "Origin")
            self.end_headers()
            self.wfile.write(body)

        def do_OPTIONS(self):
            if self.headers.get("Origin") not in ("http://localhost:8081", "http://127.0.0.1:8081"):
                self.respond(403, {"error": "origin not allowed"})
                return
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", self.headers["Origin"])
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Vary", "Origin")
            self.send_header("Content-Length", "0")
            self.end_headers()

        def do_GET(self):
            path = urlsplit(self.path).path
            if path == "/accounts":
                with lock:
                    payload = [vars(account).copy() for account in accounts.values()]
                self.respond(200, {"accounts": payload})
            elif path.startswith("/accounts/"):
                with lock:
                    account = accounts.get(path.removeprefix("/accounts/"))
                    payload = vars(account).copy() if account else None
                self.respond(200, payload) if payload else self.respond(404, {"error": "account not found"})
            elif path in ("/", "/app.js", "/style.css", "/bk-logo.svg"):
                filename, content_type = {
                    "/": ("index.html", "text/html; charset=utf-8"),
                    "/app.js": ("app.js", "text/javascript; charset=utf-8"),
                    "/style.css": ("style.css", "text/css; charset=utf-8"),
                    "/bk-logo.svg": ("bk-logo.svg", "image/svg+xml"),
                }[path]
                self.send_body(200, (ROOT / "web" / filename).read_bytes(), content_type)
            else:
                self.respond(404, {"error": "route not found"})

        def do_POST(self):
            if urlsplit(self.path).path != "/transfers":
                self.respond(404, {"error": "route not found"})
                return
            if self.headers.get("Content-Type", "").split(";")[0].strip().lower() != "application/json":
                self.respond(415, {"error": "Content-Type must be application/json"})
                return
            try:
                length = int(self.headers.get("Content-Length", "0"))
                if length <= 0 or length > 16384:
                    raise ValueError("body must contain 1 to 16384 bytes")
                record = json.loads(self.rfile.read(length))
            except (ValueError, UnicodeError) as error:
                self.respond(400, {"error": f"invalid JSON request: {error}"})
                return
            # Keep validation and both balance updates inside one critical section.
            with lock:
                report = process_transfers(accounts, [record])
            if report["rejected_transfers"]:
                self.respond(400, {"error": report["rejected_transfers"][0]["reason"]})
            else:
                self.respond(201, {"id": record["id"].strip(), "fee": report["total_fees"],
                                   "accounts": report["accounts"]})

    return ThreadingHTTPServer((host, port), Handler)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--host", default="127.0.0.1")
    parser.add_argument("--port", type=int, default=8000)
    parser.add_argument("--accounts", type=Path, default=ROOT / "data/accounts.csv")
    args = parser.parse_args()
    with create_server(args.host, args.port, args.accounts) as server:
        print(f"Mini Wallet: http://{args.host}:{server.server_port}", flush=True)
        try:
            server.serve_forever()
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    main()
