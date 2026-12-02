"""Auth dependencies used by routes. Identity comes from Clerk (clerk_auth.py); swap here for another provider."""
from typing import Optional

from fastapi import Depends, Request

from clerk_auth import require_user


def user_id(user: dict = Depends(require_user)) -> str:
    return user["user_id"]


def optional_user_id(request: Request) -> Optional[str]:
    """Signed-in user id, or None for anonymous visitors (demo mode)."""
    auth = request.headers.get("authorization", "")
    if not auth.lower().startswith("bearer ") and not request.cookies.get("__session"):
        return None
    return require_user(request)["user_id"]
