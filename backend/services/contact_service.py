"""Contact inquiry validation, persistence, and admin inbox management."""

from pathlib import Path
from typing import Any, Optional

from backend.validators import (
    ValidationError,
    require_non_empty_str,
    validate_email,
)
from database.repositories import ContactMessageRepository


VALID_MESSAGE_STATUSES = {"unread", "read", "archived"}


class ContactService:
    """Handles visitor contact submissions and admin message triage."""

    def __init__(self, db_path: Path) -> None:
        self.messages = ContactMessageRepository(db_path)

    def submit_inquiry(
        self, payload: dict[str, Any], ip_address: str = ""
    ) -> dict[str, Any]:
        sender_name = require_non_empty_str(
            payload.get("name"), "name", min_len=2, max_len=100
        )
        sender_email = validate_email(payload.get("email"), "email")
        subject = require_non_empty_str(
            payload.get("subject") or "Portfolio Inquiry",
            "subject",
            min_len=2,
            max_len=160,
        )
        message = require_non_empty_str(
            payload.get("message"), "message", min_len=10, max_len=2500
        )

        return self.messages.create_message(
            {
                "sender_name": sender_name,
                "sender_email": sender_email,
                "subject": subject,
                "message": message,
                "ip_address": ip_address,
            }
        )

    def list_messages(self, status: Optional[str] = None) -> list[dict[str, Any]]:
        if status and status not in VALID_MESSAGE_STATUSES:
            raise ValidationError(
                "status must be one of: unread, read, archived.", "status"
            )
        return self.messages.list_messages(status=status)

    def update_message_status(
        self, message_id: int, status: str
    ) -> Optional[dict[str, Any]]:
        if status not in VALID_MESSAGE_STATUSES:
            raise ValidationError(
                "status must be one of: unread, read, archived.", "status"
            )
        return self.messages.update_status(message_id, status)

    def delete_message(self, message_id: int) -> bool:
        return self.messages.delete_message(message_id)
