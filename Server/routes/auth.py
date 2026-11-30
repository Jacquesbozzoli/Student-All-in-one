import os
import secrets
from functools import wraps
from urllib.parse import urlencode

import requests
from flask import Blueprint, jsonify, redirect, request, session, url_for
from models import db, User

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
    data = request.get_json()
    email = data["email"].strip().lower()
    password = data["password"]
    username = (data.get("username") or "").strip()[:80] or None

    if not email or len(password) < 8:
        return jsonify({"error": "Email obbligatoria e password di almeno 8 caratteri"}), 400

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
    data = request.get_json()
    email = data["email"].strip().lower()
    user = db.session.scalar(db.select(User).where(User.email == email))

    if not user or not user.check_password(data["password"]):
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
    data = request.get_json(silent=True) or {}
    username = (data.get("username") or "").strip()

    if not username:
        return jsonify({"error": "Inserisci uno username valido"}), 400

    user.username = username[:80]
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
    if not profile.get("email_verified"):
        return redirect(f"{frontend_url()}?login=error")

    email = profile["email"].lower()
    user = db.session.scalar(db.select(User).where(User.google_id == profile["sub"]))
    if not user and session.get("user_id"):
        user = db.session.get(User, session["user_id"])
    if not user:
        user = db.session.scalar(db.select(User).where(User.email == email))
    if not user:
        user = User(email=email)
        db.session.add(user)

    user.google_id = profile["sub"]
    user.save_google_tokens(tokens)
    db.session.commit()

    session["user_id"] = user.id
    return redirect(frontend_url())

