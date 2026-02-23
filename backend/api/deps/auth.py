import os
from typing import Annotated

from fastapi import Header, HTTPException
from supabase import Client, create_client

SUPABASE_URL = os.environ.get("NEXT_PUBLIC_SUPABASE_URL", "")
SUPABASE_ANON_KEY = os.environ.get("NEXT_PUBLIC_SUPABASE_ANON_KEY", "") or os.environ.get(
    "NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", ""
)
SUPABASE_SERVICE_ROLE_KEY = os.environ.get("SUPABASE_SERVICE_ROLE_KEY", "")


def _auth_client() -> Client:
    key = SUPABASE_ANON_KEY or SUPABASE_SERVICE_ROLE_KEY
    if not SUPABASE_URL or not key:
        raise HTTPException(status_code=500, detail="Auth client is not configured")
    return create_client(SUPABASE_URL, key)


def _extract_bearer_token(authorization: str | None) -> str | None:
    if not authorization:
        return None
    if not authorization.lower().startswith("bearer "):
        return None
    token = authorization.split(" ", 1)[1].strip()
    return token or None


def _validate_token_and_get_user_id(token: str) -> str:
    client = _auth_client()
    try:
        user_res = client.auth.get_user(token)
        user = user_res.user if user_res else None
        user_id = getattr(user, "id", None)
        if not user_id:
            raise HTTPException(status_code=401, detail="Invalid auth token")
        return str(user_id)
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Auth validation failed: {e}")


def get_optional_auth_user_id(
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> str | None:
    token = _extract_bearer_token(authorization)
    if not token:
        return None
    return _validate_token_and_get_user_id(token)


def require_auth_user_id(
    authorization: Annotated[str | None, Header(alias="Authorization")] = None,
) -> str:
    token = _extract_bearer_token(authorization)
    if not token:
        raise HTTPException(status_code=401, detail="Missing Bearer token")
    return _validate_token_and_get_user_id(token)


def resolve_user_id(request_user_id: str | None, auth_user_id: str | None) -> str:
    if request_user_id and auth_user_id and request_user_id != auth_user_id:
        raise HTTPException(status_code=403, detail="user_id does not match auth session")
    target = auth_user_id or request_user_id
    if not target:
        raise HTTPException(status_code=400, detail="user_id is required")
    return target
