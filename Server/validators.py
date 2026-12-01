from datetime import date
import math
import re
from flask import request

EMAIL_RE = re.compile(r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")


def get_json_dict():
    data = request.get_json(silent=True)
    return data if isinstance(data, dict) else {}


def clean_str(value, max_len):
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    if not cleaned or len(cleaned) > max_len:
        return None
    return cleaned


def parse_int(value):
    if isinstance(value, (bool, float)) or value is None:
        return None
    try:
        return int(str(value).strip())
    except (TypeError, ValueError):
        return None


def parse_weight(value):
    if isinstance(value, bool) or value is None:
        return None
    try:
        num = float(value)
    except (TypeError, ValueError):
        return None
    if not math.isfinite(num) or not (0.0 <= num <= 1.0):
        return None
    return num


def parse_iso_date(value):
    if not isinstance(value, str):
        return None
    cleaned = value.strip()
    if len(cleaned) != 10:
        return None
    try:
        return date.fromisoformat(cleaned)
    except ValueError:
        return None
