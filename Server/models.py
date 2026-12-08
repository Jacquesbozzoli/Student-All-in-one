import base64
import hashlib
import os
from datetime import date, datetime, timedelta, timezone
from cryptography.fernet import Fernet, InvalidToken
from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import Date, ForeignKey, JSON, String, Text
from sqlalchemy.orm import Mapped, mapped_column
from werkzeug.security import check_password_hash, generate_password_hash

db = SQLAlchemy()

TOKEN_ENC_PREFIX = "enc:"


def utc_now():
    return datetime.now(timezone.utc).replace(tzinfo=None)


def _get_token_fernet():
    raw_key = os.getenv("TOKEN_ENCRYPTION_KEY")
    if raw_key:
        try:
            return Fernet(raw_key.encode("utf-8"))
        except ValueError:
            derived = base64.urlsafe_b64encode(
                hashlib.sha256(raw_key.encode("utf-8")).digest()
            )
            return Fernet(derived)

    secret = os.getenv("SECRET_KEY")
    if not secret:
        raise RuntimeError("Imposta TOKEN_ENCRYPTION_KEY o SECRET_KEY nel file .env")
    derived = base64.urlsafe_b64encode(
        hashlib.sha256(f"google-tokens:{secret}".encode("utf-8")).digest()
    )
    return Fernet(derived)


def encrypt_token(value):
    if not value:
        return None
    encrypted = _get_token_fernet().encrypt(value.encode("utf-8")).decode("utf-8")
    return f"{TOKEN_ENC_PREFIX}{encrypted}"


def decrypt_token(value):
    if not value:
        return None
    if not value.startswith(TOKEN_ENC_PREFIX):
        return value
    try:
        return _get_token_fernet().decrypt(
            value[len(TOKEN_ENC_PREFIX):].encode("utf-8")
        ).decode("utf-8")
    except InvalidToken:
        return None



class User(db.Model):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(primary_key=True)
    email: Mapped[str] = mapped_column(String(255), unique=True)
    username: Mapped[str | None] = mapped_column(String(80), nullable=True)
    password_hash: Mapped[str | None] = mapped_column(String(255), nullable=True)
    google_id: Mapped[str | None] = mapped_column(String(255), unique=True, nullable=True)
    google_access_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    google_refresh_token: Mapped[str | None] = mapped_column(Text, nullable=True)
    google_token_expiry: Mapped[datetime | None] = mapped_column(nullable=True)
    news_url: Mapped[str | None] = mapped_column(String(500), nullable=True)
    news_updated_at: Mapped[datetime | None] = mapped_column(nullable=True)

    def set_password(self, password):
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        if not self.password_hash:
            return False
        return check_password_hash(self.password_hash, password)

    def save_google_tokens(self, tokens):
        self.google_access_token = encrypt_token(tokens["access_token"])
        if "refresh_token" in tokens:
            self.google_refresh_token = encrypt_token(tokens["refresh_token"])
        elif self.google_refresh_token and not self.google_refresh_token.startswith(TOKEN_ENC_PREFIX):
            self.google_refresh_token = encrypt_token(self.google_refresh_token)
        self.google_token_expiry = utc_now() + timedelta(seconds=tokens["expires_in"])

    def get_google_access_token(self):
        return decrypt_token(self.google_access_token)

    def get_google_refresh_token(self):
        return decrypt_token(self.google_refresh_token)

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "username": self.username,
            "googleConnected": self.google_refresh_token is not None,
        }



class Section(db.Model):
    __tablename__ = "section"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    tasks: Mapped[list["Task"]] = db.relationship(
        cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "sectionTitle": self.title,
            "tasks": [
                t.to_dict()
                for t in sorted(self.tasks, key=lambda x: x.task_priority, reverse=True)
            ]
        }



class Task(db.Model):
    __tablename__ = "task"

    id: Mapped[int] = mapped_column(primary_key=True)
    task_text: Mapped[str] = mapped_column(String(255))
    task_priority: Mapped[int]
    section_id: Mapped[int] = mapped_column(ForeignKey("section.id"))

    def to_dict(self):
        return {
            "id": self.id,
            "taskText": self.task_text,
            "taskPriority": self.task_priority,
            "sectionId": self.section_id
        }



class Exam(db.Model):
    __tablename__ = "exam"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(100))
    cfu: Mapped[int]
    color: Mapped[str] = mapped_column(String(7), default="#3b82f6")
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))
    sessions: Mapped[list["ExamSession"]] = db.relationship(
        cascade="all, delete-orphan"
    )

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "cfu": self.cfu,
            "color": self.color,
            "sessions": [
                s.to_dict()
                for s in sorted(self.sessions, key=lambda x: x.exam_date)
            ]
        }



class ExamSession(db.Model):
    __tablename__ = "exam_session"

    id: Mapped[int] = mapped_column(primary_key=True)
    exam_date: Mapped[date] = mapped_column(Date)
    session_type: Mapped[str] = mapped_column(String(50))
    exam_id: Mapped[int] = mapped_column(ForeignKey("exam.id"))

    def to_dict(self):
        return {
            "id": self.id,
            "examDate": self.exam_date.isoformat(),
            "sessionType": self.session_type,
            "examId": self.exam_id
        }



class Option(db.Model):
    __tablename__ = "option"

    id: Mapped[int] = mapped_column(primary_key=True)
    finish_early: Mapped[float] = mapped_column(default=0.5)
    max_distance: Mapped[float] = mapped_column(default=0.5)
    hard_exams_priority: Mapped[float] = mapped_column(default=0.5)
    sessions: Mapped[list[dict]] = mapped_column(JSON, default=list)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), unique=True)

    def to_dict(self):
        return {
            "id": self.id,
            "finishEarly": self.finish_early,
            "maxDistance": self.max_distance,
            "hardExamsPriority": self.hard_exams_priority,
            "sessions": self.sessions,
        }



class NewsItem(db.Model):
    __tablename__ = "news_item"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(300))
    date: Mapped[str | None] = mapped_column(String(50), nullable=True)
    url: Mapped[str] = mapped_column(String(500))
    summary: Mapped[str] = mapped_column(Text)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"))

    def to_dict(self):
        return {
            "id": self.id,
            "title": self.title,
            "date": self.date,
            "url": self.url,
            "summary": self.summary,
        }
