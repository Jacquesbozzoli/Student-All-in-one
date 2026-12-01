from flask import Blueprint, jsonify, session
from models import db, Exam, ExamSession, Option
from routes.auth import login_required
from sessionOptimizerAlgoritm import optimize_sessions
from validators import (
    HEX_COLOR_RE,
    clean_str,
    get_json_dict,
    parse_int,
    parse_iso_date,
    parse_weight,
)

exams_bp = Blueprint("exams", __name__, url_prefix="/api/exams")

DEFAULT_EXAM_COLOR = "#3b82f6"
VALID_SESSION_TYPES = ("Scritto", "Orale", "Tesina")
MAX_OPTION_SESSIONS = 100


def get_user_exam(exam_id):
    exam = db.session.get(Exam, exam_id)
    if exam and exam.user_id == session["user_id"]:
        return exam
    return None


def get_user_exam_session(session_id):
    exam_session = db.session.get(ExamSession, session_id)
    if exam_session and get_user_exam(exam_session.exam_id):
        return exam_session
    return None


def get_user_option():
    return db.session.scalar(
        db.select(Option).where(Option.user_id == session["user_id"])
    )


def serialize_option_session(exam_session, exam):
    return {
        "id": exam_session.id,
        "examId": exam.id,
        "examName": exam.name,
        "cfu": exam.cfu,
        "color": exam.color,
        "sessionType": exam_session.session_type,
        "examDate": exam_session.exam_date.isoformat(),
    }


def refresh_saved_option():
    option = get_user_option()
    if not option or not isinstance(option.sessions, list):
        return

    rebuilt = []
    for item in option.sessions:
        sid = parse_int(item.get("id")) if isinstance(item, dict) else None
        exam_session = get_user_exam_session(sid) if sid and sid > 0 else None
        if exam_session:
            exam = db.session.get(Exam, exam_session.exam_id)
            rebuilt.append(serialize_option_session(exam_session, exam))

    if not rebuilt:
        db.session.delete(option)
    else:
        rebuilt.sort(key=lambda s: s["examDate"])
        option.sessions = rebuilt


def validate_exam_fields(data, fallback_color):
    name = clean_str(data.get("name"), 100)
    if not name:
        return None, "Il nome dell'esame è obbligatorio (max 100 caratteri)"

    cfu = parse_int(data.get("cfu"))
    if cfu is None or not (1 <= cfu <= 30):
        return None, "I CFU devono essere un intero compreso tra 1 e 30"

    raw_color = data.get("color")
    if raw_color is None or raw_color == "":
        color = fallback_color
    elif isinstance(raw_color, str) and HEX_COLOR_RE.fullmatch(raw_color.strip()):
        color = raw_color.strip()
    else:
        return None, "Colore non valido: usa il formato esadecimale #RRGGBB"

    return (name, cfu, color), None


def validate_session_fields(data):
    parsed_date = parse_iso_date(data.get("examDate"))
    if not parsed_date:
        return None, "Formato data non valido, atteso YYYY-MM-DD"

    raw_type = data.get("sessionType")
    session_type = raw_type.strip() if isinstance(raw_type, str) else None
    if session_type not in VALID_SESSION_TYPES:
        return None, "Tipo di appello non valido (Scritto, Orale o Tesina)"

    return (parsed_date, session_type), None



@exams_bp.route("", methods=["GET"])
@login_required
def get_exams():
    query = (
        db.select(Exam)
        .where(Exam.user_id == session["user_id"])
        .order_by(Exam.id)
    )
    exams = db.session.scalars(query).all()
    return jsonify([e.to_dict() for e in exams]), 200



@exams_bp.route("", methods=["POST"])
@login_required
def add_exam():
    data = get_json_dict()
    parsed, error = validate_exam_fields(data, DEFAULT_EXAM_COLOR)
    if error:
        return jsonify({"error": error}), 400

    name, cfu, color = parsed
    new_exam = Exam(
        name=name,
        cfu=cfu,
        color=color,
        user_id=session["user_id"],
    )

    db.session.add(new_exam)
    db.session.commit()

    return jsonify(new_exam.to_dict()), 201



@exams_bp.route("/<int:exam_id>", methods=["PUT"])
@login_required
def edit_exam(exam_id):
    exam = get_user_exam(exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    data = get_json_dict()
    parsed, error = validate_exam_fields(data, exam.color)
    if error:
        return jsonify({"error": error}), 400

    exam.name, exam.cfu, exam.color = parsed
    db.session.flush()
    refresh_saved_option()
    db.session.commit()

    return jsonify(exam.to_dict()), 200



@exams_bp.route("/<int:exam_id>", methods=["DELETE"])
@login_required
def delete_exam(exam_id):
    exam = get_user_exam(exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    db.session.delete(exam)
    db.session.flush()
    refresh_saved_option()
    db.session.commit()
    return "", 204



@exams_bp.route("/<int:exam_id>/sessions", methods=["POST"])
@login_required
def add_session(exam_id):
    exam = get_user_exam(exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    data = get_json_dict()
    parsed, error = validate_session_fields(data)
    if error:
        return jsonify({"error": error}), 400

    parsed_date, session_type = parsed
    new_session = ExamSession(
        exam_date=parsed_date,
        session_type=session_type,
        exam_id=exam.id,
    )

    db.session.add(new_session)
    db.session.commit()

    return jsonify(new_session.to_dict()), 201



@exams_bp.route("/sessions/<int:session_id>", methods=["PUT"])
@login_required
def edit_session(session_id):
    exam_session = get_user_exam_session(session_id)
    if not exam_session:
        return jsonify({"error": "Exam session not found"}), 404

    data = get_json_dict()
    parsed, error = validate_session_fields(data)
    if error:
        return jsonify({"error": error}), 400

    exam_session.exam_date, exam_session.session_type = parsed
    db.session.flush()
    refresh_saved_option()
    db.session.commit()

    return jsonify(exam_session.to_dict()), 200



@exams_bp.route("/sessions/<int:session_id>", methods=["DELETE"])
@login_required
def delete_session(session_id):
    exam_session = get_user_exam_session(session_id)
    if not exam_session:
        return jsonify({"error": "Exam session not found"}), 404

    db.session.delete(exam_session)
    db.session.flush()
    refresh_saved_option()
    db.session.commit()
    return "", 204



@exams_bp.route("/optimize", methods=["POST"])
@login_required
def optimize_exams():
    data = get_json_dict()

    finish_early = parse_weight(data.get("finish_early"))
    max_distance = parse_weight(data.get("max_distance"))
    hard_exams_priority = parse_weight(data.get("hard_exams_priority"))
    if None in (finish_early, max_distance, hard_exams_priority):
        return jsonify({"error": "I pesi devono essere numeri finiti compresi tra 0 e 1"}), 400

    query = (
        db.select(Exam)
        .where(Exam.user_id == session["user_id"])
        .order_by(Exam.id)
    )
    exams = db.session.scalars(query).all()
    exams_data = [e.to_dict() for e in exams]

    options = optimize_sessions(
        exams_data,
        finish_early,
        max_distance,
        hard_exams_priority,
    )

    return jsonify({"options": options}), 200



@exams_bp.route("/selected-option", methods=["GET"])
@login_required
def get_selected_option():
    option = get_user_option()
    if not option:
        return jsonify(None), 200

    return jsonify(option.to_dict()), 200



@exams_bp.route("/selected-option", methods=["PUT"])
@login_required
def save_selected_option():
    data = get_json_dict()

    finish_early = parse_weight(data.get("finishEarly"))
    max_distance = parse_weight(data.get("maxDistance"))
    hard_exams_priority = parse_weight(data.get("hardExamsPriority"))
    if None in (finish_early, max_distance, hard_exams_priority):
        return jsonify({"error": "I pesi devono essere numeri finiti compresi tra 0 e 1"}), 400

    raw_sessions = data.get("sessions")
    if not isinstance(raw_sessions, list) or not (1 <= len(raw_sessions) <= MAX_OPTION_SESSIONS):
        return jsonify({"error": "La lista degli appelli selezionati non è valida"}), 400

    seen_ids = set()
    verified_sessions = []
    for item in raw_sessions:
        raw_id = item.get("id") if isinstance(item, dict) else item
        session_id = parse_int(raw_id)
        if session_id is None or session_id <= 0 or session_id in seen_ids:
            return jsonify({"error": "ID appello non valido o duplicato"}), 400
        seen_ids.add(session_id)

        exam_session = get_user_exam_session(session_id)
        if not exam_session:
            return jsonify({"error": "Appello non trovato o non autorizzato"}), 404

        exam = db.session.get(Exam, exam_session.exam_id)
        verified_sessions.append(serialize_option_session(exam_session, exam))

    verified_sessions.sort(key=lambda s: s["examDate"])

    option = get_user_option()
    if not option:
        option = Option(user_id=session["user_id"])
        db.session.add(option)

    option.finish_early = finish_early
    option.max_distance = max_distance
    option.hard_exams_priority = hard_exams_priority
    option.sessions = verified_sessions

    db.session.commit()
    return jsonify(option.to_dict()), 200
