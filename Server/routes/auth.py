import os
import secrets
from functools import wraps
from urllib.parse import urlencode

import requests
from flask import Blueprint, jsonify, redirect, request, session, url_for
from models import db, User
from validators import EMAIL_RE, clean_str, get_json_dict

auth_bp = Blueprint("auth", __name__, url_prefix="/api/auth")

GOOGLE_AUTH_URL = "https://accounts.google.com/o/oauth2/v2/auth"
GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token"
GOOGLE_USERINFO_URL = "https://openidconnect.googleapis.com/v1/userinfo"
GOOGLE_SCOPES = "openid email https://www.googleapis.com/auth/calendar.events"



def login_required(view):
    @wraps(view)
    def wrapper(*args, **kwargs):
        user_id = session.get("user_id")
        if user_id is None or db.session.get(User, user_id) is None:
            session.clear()
            return jsonify({"error": "Login richiesto"}), 401
        return view(*args, **kwargs)
    return wrapper


def frontend_url():
    return os.getenv("FRONTEND_URL", "http://localhost:5173")



@auth_bp.route("/register", methods=["POST"])
def register():
    data = get_json_dict()

    raw_email = data.get("email")
    email = raw_email.strip().lower() if isinstance(raw_email, str) else ""
    if not email or len(email) > 255 or not EMAIL_RE.fullmatch(email):
        return jsonify({"error": "Formato email non valido (max 255 caratteri)"}), 400

    password = data.get("password")
    if not isinstance(password, str) or not (8 <= len(password) <= 128):
        return jsonify({"error": "La password deve avere tra 8 e 128 caratteri"}), 400

    raw_username = data.get("username")
    username = None
    if raw_username is not None and raw_username != "":
        username = clean_str(raw_username, 80)
        if not username:
            return jsonify({"error": "Lo username deve avere tra 1 e 80 caratteri"}), 400

    if db.session.scalar(db.select(User).where(User.email == email)):
        return jsonify({"error": "Email già registrata"}), 409

    user = User(email=email, username=username)
    user.set_password(password)
    db.session.add(user)
    db.session.commit()

    session["user_id"] = user.id
    return jsonify(user.to_dict()), 201



@auth_bp.route("/login", methods=["POST"])
def login():
    data = get_json_dict()

    raw_email = data.get("email")
    password = data.get("password")
    email = raw_email.strip().lower() if isinstance(raw_email, str) else ""

    if not email or len(email) > 255 or not isinstance(password, str) or not (1 <= len(password) <= 128):
        return jsonify({"error": "Email e password obbligatorie (max 128 caratteri per la password)"}), 400

    user = db.session.scalar(db.select(User).where(User.email == email))
    if not user:
        return jsonify({"error": "Email o password non validi"}), 401

    if not user.password_hash:
        return jsonify({"error": "Questo account usa l'accesso con Google"}), 401

    if not user.check_password(password):
        return jsonify({"error": "Email o password non validi"}), 401

    session["user_id"] = user.id
    return jsonify(user.to_dict()), 200



@auth_bp.route("/logout", methods=["POST"])
def logout():
    session.clear()
    return "", 204



@auth_bp.route("/me", methods=["GET"])
@login_required
def me():
    user = db.session.get(User, session["user_id"])
    return jsonify(user.to_dict()), 200



@auth_bp.route("/me", methods=["PUT"])
@login_required
def update_me():
    user = db.session.get(User, session["user_id"])
    data = get_json_dict()
    username = clean_str(data.get("username"), 80)

    if not username:
        return jsonify({"error": "Lo username deve avere tra 1 e 80 caratteri"}), 400

    user.username = username
    db.session.commit()
    return jsonify(user.to_dict()), 200



@auth_bp.route("/google/login", methods=["GET"])
def google_login():
    session["oauth_state"] = secrets.token_urlsafe(16)

    params = {
        "client_id": os.getenv("GOOGLE_CLIENT_ID"),
        "redirect_uri": url_for("auth.google_callback", _external=True),
        "response_type": "code",
        "scope": GOOGLE_SCOPES,
        "state": session["oauth_state"],
        "access_type": "offline",
        "prompt": "consent",
    }
    return redirect(f"{GOOGLE_AUTH_URL}?{urlencode(params)}")



@auth_bp.route("/google/callback", methods=["GET"])
def google_callback():
    expected_state = session.pop("oauth_state", None)
    if not expected_state or request.args.get("state") != expected_state:
        return redirect(f"{frontend_url()}?login=error")

    token_response = requests.post(GOOGLE_TOKEN_URL, data={
        "code": request.args.get("code"),
        "client_id": os.getenv("GOOGLE_CLIENT_ID"),
        "client_secret": os.getenv("GOOGLE_CLIENT_SECRET"),
        "redirect_uri": url_for("auth.google_callback", _external=True),
        "grant_type": "authorization_code",
    }, timeout=10)
    if not token_response.ok:
        return redirect(f"{frontend_url()}?login=error")
    tokens = token_response.json()

    profile = requests.get(
        GOOGLE_USERINFO_URL,
        headers={"Authorization": f"Bearer {tokens['access_token']}"},
        timeout=10,
    ).json()
    if not profile.get("email_verified") or not profile.get("sub") or not profile.get("email"):
        return redirect(f"{frontend_url()}?login=error")

    google_id = profile["sub"]
    email = profile["email"].strip().lower()

    current_user_id = session.get("user_id")
    current_user = db.session.get(User, current_user_id) if current_user_id is not None else None
    google_owner = db.session.scalar(db.select(User).where(User.google_id == google_id))

    if current_user:
        if google_owner and google_owner.id != current_user.id:
            return redirect(f"{frontend_url()}?google=conflict")

        current_user.google_id = google_id
        current_user.save_google_tokens(tokens)
        db.session.commit()
        return redirect(frontend_url())

    user = google_owner
    if not user:
        user = db.session.scalar(db.select(User).where(User.email == email))
        if user:
            if user.google_id and user.google_id != google_id:
                return redirect(f"{frontend_url()}?google=conflict")
            user.password_hash = None

    if not user:
        user = User(email=email)
        db.session.add(user)

    user.google_id = google_id
    user.save_google_tokens(tokens)
    db.session.commit()

    session["user_id"] = user.id
    return redirect(frontend_url())


@auth_bp.route("/google/disconnect", methods=["POST"])
@login_required
def google_disconnect():
    user = db.session.get(User, session["user_id"])
    user.google_access_token = None
    user.google_refresh_token = None
    user.google_token_expiry = None
    if user.password_hash:
        user.google_id = None
    db.session.commit()
    return jsonify(user.to_dict()), 200

