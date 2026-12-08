import os
from datetime import timedelta

import requests
from flask import Blueprint, jsonify, request, session
from models import db, Exam, ExamSession, Option, User, utc_now
from routes.auth import GOOGLE_TOKEN_URL, login_required

google_calendar_bp = Blueprint("google_calendar", __name__, url_prefix="/api/google-calendar")

GOOGLE_EVENTS_URL = "https://www.googleapis.com/calendar/v3/calendars/primary/events"



def get_access_token(user):
    if user.google_token_expiry and user.google_token_expiry > utc_now():
        access_token = user.get_google_access_token()
        if access_token:
            return access_token

    refresh_token = user.get_google_refresh_token()
    if not refresh_token:
        return None

    response = requests.post(GOOGLE_TOKEN_URL, data={
        "client_id": os.getenv("GOOGLE_CLIENT_ID"),
        "client_secret": os.getenv("GOOGLE_CLIENT_SECRET"),
        "refresh_token": refresh_token,
        "grant_type": "refresh_token",
    }, timeout=10)
    if not response.ok:
        try:
            err = response.json().get("error")
        except ValueError:
            err = None
        if err == "invalid_grant":
            user.google_access_token = None
            user.google_refresh_token = None
            user.google_token_expiry = None
            db.session.commit()
        return None

    user.save_google_tokens(response.json())
    db.session.commit()
    return user.get_google_access_token()


def to_rfc3339(value):
    if value and len(value) == 10:
        return f"{value}T00:00:00Z"
    return value



@google_calendar_bp.route("/events", methods=["GET"])
@login_required
def get_events():
    user = db.session.get(User, session["user_id"])
    if not user.google_refresh_token:
        return jsonify({"error": "Collega prima il tuo account Google"}), 400

    access_token = get_access_token(user)
    if not access_token:
        return jsonify({"error": "Accesso a Google scaduto, rifai il login con Google"}), 401

    params = {
        "singleEvents": "true",
        "orderBy": "startTime",
    }
    start = to_rfc3339(request.args.get("start"))
    end = to_rfc3339(request.args.get("end"))
    if start:
        params["timeMin"] = start
    if end:
        params["timeMax"] = end

    response = requests.get(
        GOOGLE_EVENTS_URL,
        params=params,
        headers={"Authorization": f"Bearer {access_token}"},
        timeout=10,
    )
    if not response.ok:
        return jsonify({"error": "Errore nel recupero degli eventi da Google Calendar"}), 502

    events = []
    for item in response.json().get("items", []):
        if item.get("status") == "cancelled":
            continue
        start_info = item.get("start", {})
        end_info = item.get("end", {})
        events.append({
            "id": item["id"],
            "title": item.get("summary") or "(Senza titolo)",
            "start": start_info.get("date") or start_info.get("dateTime"),
            "end": end_info.get("date") or end_info.get("dateTime"),
            "allDay": "date" in start_info,
        })

    return jsonify(events), 200



@google_calendar_bp.route("/sync", methods=["POST"])
@login_required
def sync_sessions():
    user = db.session.get(User, session["user_id"])
    if not user.google_refresh_token:
        return jsonify({"error": "Collega prima il tuo account Google"}), 400

    option = db.session.scalar(db.select(Option).where(Option.user_id == user.id))
    if not option or not isinstance(option.sessions, list) or not option.sessions:
        return jsonify({"error": "Nessuna combinazione di appelli selezionata"}), 400

    verified_events = []
    for item in option.sessions:
        if not isinstance(item, dict):
            return jsonify({"error": "Combinazione salvata non valida, ricalcola le opzioni"}), 400

        raw_id = item.get("id")
        if isinstance(raw_id, bool) or not isinstance(raw_id, int) or raw_id <= 0:
            return jsonify({"error": "Combinazione salvata non valida, ricalcola le opzioni"}), 400

        exam_session = db.session.get(ExamSession, raw_id)
        exam = db.session.get(Exam, exam_session.exam_id) if exam_session else None
        if not exam_session or not exam or exam.user_id != user.id:
            continue

        verified_events.append({
            "id": f"saio{exam_session.id}",
            "summary": f"{exam.name} ({exam_session.session_type})",
            "start": {"date": exam_session.exam_date.isoformat()},
            "end": {"date": (exam_session.exam_date + timedelta(days=1)).isoformat()},
            "extendedProperties": {"private": {"source": "saio"}},
        })

    if not verified_events:
        return jsonify({"error": "Nessun appello valido da esportare"}), 400

    access_token = get_access_token(user)
    if not access_token:
        return jsonify({"error": "Accesso a Google scaduto, rifai il login con Google"}), 401

    headers = {"Authorization": f"Bearer {access_token}"}
    created = 0
    updated = 0
    for event in verified_events:
        response = requests.post(
            GOOGLE_EVENTS_URL,
            json=event,
            headers=headers,
            timeout=10,
        )

        if response.ok:
            created += 1
        elif response.status_code == 409:
            update_response = requests.put(
                f"{GOOGLE_EVENTS_URL}/{event['id']}",
                json={**event, "status": "confirmed"},
                headers=headers,
                timeout=10,
            )
            if not update_response.ok:
                return jsonify({"error": "Errore durante l'aggiornamento su Google Calendar"}), 502
            updated += 1
        else:
            return jsonify({"error": "Errore durante l'export su Google Calendar"}), 502

    current_ids = {event["id"] for event in verified_events}
    existing_response = requests.get(
        GOOGLE_EVENTS_URL,
        params={"privateExtendedProperty": "source=saio"},
        headers=headers,
        timeout=10,
    )
    deleted = 0
    if existing_response.ok:
        for item in existing_response.json().get("items", []):
            item_id = item.get("id")
            if item_id and item_id not in current_ids and item.get("status") != "cancelled":
                delete_response = requests.delete(
                    f"{GOOGLE_EVENTS_URL}/{item_id}",
                    headers=headers,
                    timeout=10,
                )
                if delete_response.ok or delete_response.status_code == 410:
                    deleted += 1

    return jsonify({
        "created": created,
        "updated": updated,
        "deleted": deleted,
        "total": len(verified_events),
    }), 200
