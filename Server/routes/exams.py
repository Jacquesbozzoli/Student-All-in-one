from datetime import date
from flask import Blueprint, jsonify, request, session
from models import db, Exam, ExamSession, Option
from routes.auth import login_required
from sessionOptimizerAlgoritm import optimize_sessions

exams_bp = Blueprint("exams", __name__, url_prefix="/api/exams")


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
    data = request.get_json()

    new_exam = Exam(
        name=data["name"],
        cfu=int(data["cfu"]),
        color=data.get("color") or "#3b82f6",
        user_id=session["user_id"],
    )

    db.session.add(new_exam)
    db.session.commit()

    return jsonify(new_exam.to_dict()), 201



@exams_bp.route("/<int:exam_id>", methods=["PUT"])
@login_required
def edit_exam(exam_id):
    data = request.get_json()
    exam = get_user_exam(exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    exam.name = data["name"]
    exam.cfu = int(data["cfu"])
    if data.get("color"):
        exam.color = data["color"]

    db.session.commit()
    return jsonify(exam.to_dict()), 200



@exams_bp.route("/<int:exam_id>", methods=["DELETE"])
@login_required
def delete_exam(exam_id):
    exam = get_user_exam(exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    db.session.delete(exam)
    db.session.commit()
    return "", 204



@exams_bp.route("/<int:exam_id>/sessions", methods=["POST"])
@login_required
def add_session(exam_id):
    exam = get_user_exam(exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    data = request.get_json()

    try:
        parsed_date = date.fromisoformat(data["examDate"])
    except (KeyError, ValueError, TypeError):
        return jsonify({"error": "Invalid date format, expected YYYY-MM-DD"}), 400

    new_session = ExamSession(
        exam_date=parsed_date,
        session_type=data["sessionType"],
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

    data = request.get_json()

    try:
        exam_session.exam_date = date.fromisoformat(data["examDate"])
    except (KeyError, ValueError, TypeError):
        return jsonify({"error": "Invalid date format, expected YYYY-MM-DD"}), 400

    exam_session.session_type = data["sessionType"]
    db.session.commit()

    return jsonify(exam_session.to_dict()), 200



@exams_bp.route("/sessions/<int:session_id>", methods=["DELETE"])
@login_required
def delete_session(session_id):
    exam_session = get_user_exam_session(session_id)
    if not exam_session:
        return jsonify({"error": "Exam session not found"}), 404

    db.session.delete(exam_session)
    db.session.commit()
    return "", 204



@exams_bp.route("/optimize", methods=["POST"])
@login_required
def optimize_exams():
    data = request.get_json()

    finish_early = float(data["finish_early"])
    max_distance = float(data["max_distance"])
    hard_exams_priority = float(data["hard_exams_priority"])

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
    data = request.get_json()
    option = get_user_option()

    if not option:
        option = Option(user_id=session["user_id"])
        db.session.add(option)

    option.finish_early = float(data["finishEarly"])
    option.max_distance = float(data["maxDistance"])
    option.hard_exams_priority = float(data["hardExamsPriority"])
    option.sessions = data["sessions"]

    db.session.commit()
    return jsonify(option.to_dict()), 200
