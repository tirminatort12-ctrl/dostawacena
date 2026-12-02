"""File storage for original documents.

STORAGE_BACKEND=emergent -> Emergent Object Storage (uses EMERGENT_LLM_KEY)
STORAGE_BACKEND=local    -> files on disk in LOCAL_STORAGE_DIR (easy self-hosting)
Swap for S3 / GCS by implementing `put` and `get` with the same signatures.
"""
import asyncio
import os
from pathlib import Path

import requests

from core.config import STORAGE_BACKEND, STORAGE_PREFIX

_storage_key = None


def _url() -> str:
    base = (os.environ.get("INTEGRATION_PROXY_URL") or "").strip() or "https://integrations.emergentagent.com"
    return base.rstrip("/") + "/objstore/api/v1/storage"


def _init(force: bool = False) -> str:
    global _storage_key
    if _storage_key and not force:
        return _storage_key
    resp = requests.post(f"{_url()}/init", json={"emergent_key": os.environ["EMERGENT_LLM_KEY"]}, timeout=30)
    resp.raise_for_status()
    _storage_key = resp.json()["storage_key"]
    return _storage_key


def _emergent_put(path: str, data: bytes, content_type: str) -> str:
    for attempt in (0, 1):
        resp = requests.put(f"{_url()}/objects/{path}", data=data, timeout=120,
                            headers={"X-Storage-Key": _init(force=attempt == 1), "Content-Type": content_type})
        if resp.status_code != 404:
            break
    resp.raise_for_status()
    return resp.json()["path"]


def _emergent_get(path: str) -> bytes:
    resp = requests.get(f"{_url()}/objects/{path}", headers={"X-Storage-Key": _init()}, timeout=60)
    resp.raise_for_status()
    return resp.content


def _local_root() -> Path:
    root = Path(os.environ["LOCAL_STORAGE_DIR"])
    root.mkdir(parents=True, exist_ok=True)
    return root


def _local_put(path: str, data: bytes, content_type: str) -> str:
    target = _local_root() / path
    target.parent.mkdir(parents=True, exist_ok=True)
    target.write_bytes(data)
    return path


def _local_get(path: str) -> bytes:
    return (_local_root() / path).read_bytes()


def make_path(name: str) -> str:
    return f"{STORAGE_PREFIX}/deliveries/{name}"


async def put(path: str, data: bytes, content_type: str) -> str:
    fn = _emergent_put if STORAGE_BACKEND == "emergent" else _local_put
    return await asyncio.to_thread(fn, path, data, content_type)


async def get(path: str) -> bytes:
    fn = _emergent_get if STORAGE_BACKEND == "emergent" else _local_get
    return await asyncio.to_thread(fn, path)
