"""Start an image on a free local port and verify its API and web assets.

Usage: python scripts/check_container.py [image-tag]
The temporary container is removed even when a check fails.
"""

import json
import subprocess
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def docker(*args):
    return subprocess.check_output(["docker", *args], text=True).strip()


def check(image):
    container = docker("run", "--rm", "-d", "-p", "127.0.0.1::8000", image)
    try:
        info = json.loads(docker("inspect", container))[0]
        port = info["NetworkSettings"]["Ports"]["8000/tcp"][0]["HostPort"]
        base = f"http://127.0.0.1:{port}"

        def request(path, record=None):
            body = json.dumps(record).encode() if record is not None else None
            req = Request(base + path, data=body, headers={"Content-Type": "application/json"})
            try:
                response = urlopen(req, timeout=3)
            except HTTPError as error:
                response = error
            with response:
                return response.status, response.read(), response.headers

        deadline = time.monotonic() + 20
        while True:
            try:
                status, body, _ = request("/accounts")
                if status == 200:
                    break
            except (URLError, TimeoutError, ConnectionError):
                pass
            if time.monotonic() >= deadline:
                raise RuntimeError("container did not become ready within 20 seconds")
            time.sleep(0.2)

        if len(json.loads(body)["accounts"]) != 10:
            raise AssertionError("expected ten starting accounts")
        for path, content_type in [("/", "text/html"), ("/app.js", "text/javascript"),
                                   ("/style.css", "text/css")]:
            status, body, headers = request(path)
            if status != 200 or not body or content_type not in headers["Content-Type"]:
                raise AssertionError(f"frontend asset failed: {path}")
        transfer = dict(id="container-check", from_account="1000123401",
                        to_account="1000123402", amount=20000)
        status, body, _ = request("/transfers", transfer)
        if status != 201 or json.loads(body)["fee"] != 200:
            raise AssertionError("transfer did not succeed with the correct fee")
        for number, balance in [("1000123401", 229800), ("1000123402", 35000)]:
            status, body, _ = request(f"/accounts/{number}")
            if status != 200 or json.loads(body)["balance"] != balance:
                raise AssertionError(f"wrong balance for {number}")
        transfer["amount"] = 999999
        status, body, _ = request("/transfers", transfer)
        if status != 400 or "insufficient funds" not in json.loads(body)["error"]:
            raise AssertionError("overspending was not rejected")
        status, body, _ = request("/accounts/1000123401")
        if json.loads(body)["balance"] != 229800:
            raise AssertionError("rejected transfer changed the balance")
        if docker("exec", container, "id", "-u") == "0":
            raise AssertionError("container must not run as root")
        print("Container checks passed: frontend, API, fees, balances, rejection, non-root user.")
    except Exception:
        print(docker("logs", container), file=sys.stderr)
        raise
    finally:
        docker("rm", "-f", container)


if __name__ == "__main__":
    check(sys.argv[1] if len(sys.argv) > 1 else "mini-wallet")
