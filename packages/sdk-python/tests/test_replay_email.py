import json
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
from replay_email import Replay, ReplayError  # noqa: E402


class FakeResponse:
    def __init__(self, body):
        self._body = json.dumps(body).encode()

    def read(self):
        return self._body

    def __enter__(self):
        return self

    def __exit__(self, *args):
        return False


class ReplayTest(unittest.TestCase):
    def test_send_posts_payload_and_idempotency_header(self):
        captured = {}

        def fake_urlopen(request, timeout=None):
            captured["url"] = request.full_url
            captured["method"] = request.get_method()
            captured["auth"] = request.get_header("Authorization")
            captured["idem"] = request.get_header("Idempotency-key")
            captured["body"] = json.loads(request.data.decode())
            return FakeResponse({"id": "e1", "status": "sent"})

        client = Replay(api_key="rp_test")
        with patch("replay_email.urllib.request.urlopen", fake_urlopen):
            result = client.emails.send(
                from_="hello@acme.com", to="ada@example.com",
                subject="Hi", text="Hello", idempotency_key="k1",
            )
        self.assertEqual(result, {"id": "e1", "status": "sent"})
        self.assertEqual(captured["url"], "https://replay.email/api/public/emails")
        self.assertEqual(captured["method"], "POST")
        self.assertEqual(captured["auth"], "Bearer rp_test")
        self.assertEqual(captured["idem"], "k1")
        self.assertEqual(captured["body"]["from"], "hello@acme.com")
        self.assertNotIn("html", captured["body"])

    def test_list_and_get(self):
        def fake_urlopen(request, timeout=None):
            if "limit=5" in request.full_url:
                return FakeResponse({"emails": [{"id": "e1"}]})
            return FakeResponse({"id": "e1", "status": "delivered"})

        client = Replay(api_key="rp_test")
        with patch("replay_email.urllib.request.urlopen", fake_urlopen):
            self.assertEqual(client.emails.list(5), [{"id": "e1"}])
            self.assertEqual(client.emails.get("e1")["status"], "delivered")

    def test_missing_key_rejected(self):
        with self.assertRaises(ValueError):
            Replay(api_key="")


if __name__ == "__main__":
    unittest.main()
