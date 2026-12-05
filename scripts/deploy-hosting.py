#!/usr/bin/env python3
"""
Deploys apps/web/out to Firebase Hosting directly via the Hosting REST
API, bypassing the `firebase` CLI.

Why this exists: `firebase deploy --only hosting` reliably gets killed
(SIGKILL, no output) in this environment for reasons never fully
diagnosed — read-only firebase commands (login:list, hosting:sites:list)
work fine, only the mutating `deploy` dies. This replicates the create
version -> populateFiles -> upload -> finalize -> release flow by hand.

Usage:
    cd apps/web && STATIC_EXPORT=1 NEXT_PUBLIC_API_URL=<api url> npm run build
    python3 scripts/deploy-hosting.py
"""
import gzip
import hashlib
import json
import os
import subprocess
import urllib.request
from pathlib import Path

SITE = "mindmesh-edu"
PROJECT = "mindmesh-edu"
REPO_ROOT = Path(__file__).resolve().parent.parent
OUT_DIR = REPO_ROOT / "apps" / "web" / "out"
FIREBASE_JSON = REPO_ROOT / "firebase.json"
API = "https://firebasehosting.googleapis.com/v1beta1"


def get_token() -> str:
    return subprocess.check_output(["gcloud", "auth", "print-access-token"]).decode().strip()


def req(method: str, url: str, token: str, body=None):
    data = None
    if body is not None:
        data = body if isinstance(body, bytes) else json.dumps(body).encode()
    r = urllib.request.Request(url, data=data, method=method)
    r.add_header("Authorization", f"Bearer {token}")
    r.add_header("x-goog-user-project", PROJECT)
    r.add_header("Content-Type", "application/json")
    with urllib.request.urlopen(r) as resp:
        return json.loads(resp.read().decode())


def load_config() -> dict:
    """Builds the Hosting API's version config directly from firebase.json,
    rather than a hand-maintained duplicate — a stale hardcoded copy of
    this is exactly what made several real cache-control fixes silently
    never take effect."""
    with open(FIREBASE_JSON) as f:
        fb = json.load(f)["hosting"]
    headers = []
    for rule in fb.get("headers", []):
        flat = {h["key"]: h["value"] for h in rule["headers"]}
        headers.append({"glob": rule["source"], "headers": flat})
    return {
        "headers": headers,
        "cleanUrls": fb.get("cleanUrls", False),
        "trailingSlashBehavior": "REMOVE" if fb.get("trailingSlash") is False else "ADD",
    }


def main() -> None:
    token = get_token()
    config = load_config()

    print("Creating version...")
    version = req("POST", f"{API}/sites/{SITE}/versions", token, {"config": config})
    version_name = version["name"]  # sites/{site}/versions/{versionId}
    print("version:", version_name)

    # Gzip every file, compute sha256 of the gzipped bytes, keep in memory.
    gz_cache: dict[str, bytes] = {}
    hashes: dict[str, str] = {}
    for root, _, files in os.walk(OUT_DIR):
        for fname in files:
            full = os.path.join(root, fname)
            rel = "/" + os.path.relpath(full, OUT_DIR)
            with open(full, "rb") as f:
                raw = f.read()
            gz = gzip.compress(raw, compresslevel=9)
            digest = hashlib.sha256(gz).hexdigest()
            gz_cache[digest] = gz
            hashes[rel] = digest

    print(f"Populating {len(hashes)} files...")
    pop = req("POST", f"{API}/{version_name}:populateFiles", token, {"files": hashes})
    upload_url = pop["uploadUrl"]
    required = pop.get("uploadRequiredHashes", [])
    print(f"Uploading {len(required)} new file blobs (of {len(hashes)} total)...")

    for digest in required:
        gz = gz_cache[digest]
        r = urllib.request.Request(f"{upload_url}/{digest}", data=gz, method="POST")
        r.add_header("Authorization", f"Bearer {token}")
        r.add_header("x-goog-user-project", PROJECT)
        r.add_header("Content-Type", "application/octet-stream")
        with urllib.request.urlopen(r) as resp:
            resp.read()

    print("Finalizing version...")
    req("PATCH", f"{API}/{version_name}?updateMask=status", token, {"status": "FINALIZED"})

    print("Creating release...")
    release = req("POST", f"{API}/sites/{SITE}/releases?versionName={version_name}", token, {})
    print("Release:", release.get("name"))
    print(f"Done. Live at https://{SITE}.web.app")


if __name__ == "__main__":
    main()
