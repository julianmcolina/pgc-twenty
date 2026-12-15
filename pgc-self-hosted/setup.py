#!/usr/bin/env python3
"""Create private trial configuration without loading any PGC production credentials."""

import argparse
import base64
import json
import os
from pathlib import Path
import secrets
import subprocess
from urllib.parse import urlparse


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--server-url", required=True)
    parser.add_argument("--port", type=int, default=43194)
    args = parser.parse_args()
    origin = urlparse(args.server_url)
    if origin.scheme != "https" or not origin.hostname or origin.path not in ("", "/"):
        parser.error("server-url must be an HTTPS origin")
    if not 1024 <= args.port <= 65535:
        parser.error("port must be between 1024 and 65535")
    directory = Path(__file__).resolve().parent
    target = directory / ".env"
    content = "\n".join([
        "SERVER_URL=" + args.server_url.rstrip("/"),
        "LOCAL_PORT=" + str(args.port),
        "POSTGRES_PASSWORD=" + secrets.token_hex(32),
        "ENCRYPTION_KEY=" + base64.b64encode(secrets.token_bytes(32)).decode(),
        "APP_SECRET=" + secrets.token_hex(32),
        "",
    ])
    descriptor = os.open(target, os.O_WRONLY | os.O_CREAT | os.O_EXCL, 0o600)
    with os.fdopen(descriptor, "w") as output:
        output.write(content)
    runtime = directory / "runtime"
    runtime.mkdir(exist_ok=True)
    revision = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=directory, text=True).strip()
    (runtime / "deployment.json").write_text(json.dumps({
        "fork": "https://github.com/julianmcolina/pgc-twenty",
        "upstream_application_commit": "b2276f12b68a44cb4a2d326549bc32cd0988bc36",
        "application_version": "2.70.0",
        "official_image_digest": "sha256:3f86c5152487c15c03a38f39532099f28a40f87c91a284737e1c2232c79361c9",
        "deployment_configuration_commit": revision,
        "server_url": args.server_url.rstrip("/"),
        "local_port": args.port,
        "mode": "parallel trial; no production credentials or data imported",
    }, indent=2) + "\n")
    print("Created private .env and non-secret runtime/deployment.json")


if __name__ == "__main__":
    main()
