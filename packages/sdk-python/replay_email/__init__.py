"""Replay Python SDK — stdlib only, zero dependencies.

Send, list and inspect transactional email from your verified domain.

    from replay_email import Replay
    replay = Replay(api_key=os.environ["REPLAY_API_KEY"])
    replay.emails.send(from_="hello@yourapp.com", to="user@example.com",
                       subject="Welcome", text="Your account is ready.")
"""
from __future__ import annotations

import json
import urllib.error
import urllib.parse
import urllib.request
from typing import Any, Optional, Union

__all__ = ["Replay", "ReplayError"]
__version__ = "1.0.0"


class ReplayError(Exception):
    """Raised on any non-2xx Replay API response."""

    def __init__(self, status: int, code: str, message: str) -> None:
        super().__init__(message)
        self.status = status
        self.code = code


class _Emails:
    def __init__(self, client: "Replay") -> None:
        self._client = client

    def send(
        self,
        *,
        from_: str,
        to: Union[str, list[str]],
        subject: str,
        html: Optional[str] = None,
        text: Optional[str] = None,
        cc: Optional[list[str]] = None,
        bcc: Optional[list[str]] = None,
        reply_to: Optional[str] = None,
        idempotency_key: Optional[str] = None,
    ) -> dict[str, Any]:
        """Send one email. Returns {"id", "status"} (queued|sent|failed).

        The from domain must be verified on your Replay account. Every send
        carries a small "Powered by Replay" footer, on every plan.
        """
        payload: dict[str, Any] = {"from": from_, "to": to, "subject": subject}
        for key, value in (
            ("html", html), ("text", text), ("cc", cc),
            ("bcc", bcc), ("reply_to", reply_to),
        ):
            if value is not None:
                payload[key] = value
        headers = {"Idempotency-Key": idempotency_key} if idempotency_key else None
        return self._client._request("POST", "/api/public/emails", payload, headers)

    def list(self, limit: int = 20) -> list[dict[str, Any]]:
        body = self._client._request("GET", f"/api/public/emails?limit={int(limit)}")
        return body.get("emails", [])

    def get(self, email_id: str) -> dict[str, Any]:
        return self._client._request(
            "GET", f"/api/public/emails/{urllib.parse.quote(email_id, safe='')}"
        )


class Replay:
    """Client for the Replay email API (https://replay.email/docs)."""

    def __init__(
        self,
        api_key: str,
        base_url: str = "https://replay.email",
        timeout: float = 30.0,
    ) -> None:
        if not api_key:
            raise ValueError("Replay: api_key is required")
        self._api_key = api_key
        self._base_url = base_url.rstrip("/")
        self._timeout = timeout
        self.emails = _Emails(self)

    def _request(
        self,
        method: str,
        path: str,
        payload: Optional[dict[str, Any]] = None,
        extra_headers: Optional[dict[str, str]] = None,
    ) -> dict[str, Any]:
        data = json.dumps(payload).encode() if payload is not None else None
        request = urllib.request.Request(
            f"{self._base_url}{path}", data=data, method=method
        )
        request.add_header("Authorization", f"Bearer {self._api_key}")
        request.add_header("Content-Type", "application/json")
        for key, value in (extra_headers or {}).items():
            request.add_header(key, value)
        try:
            with urllib.request.urlopen(request, timeout=self._timeout) as response:
                return json.loads(response.read().decode() or "{}")
        except urllib.error.HTTPError as error:
            body: dict[str, Any] = {}
            try:
                body = json.loads(error.read().decode() or "{}")
            except (ValueError, UnicodeDecodeError):
                pass
            raise ReplayError(
                error.code,
                body.get("name", "error"),
                body.get("message", f"Replay API error ({error.code})"),
            ) from None
