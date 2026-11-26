from datetime import date
from flask import Blueprint, jsonify, request
from models import db, Exam, ExamSession, Option
from SessionOptimizerAlgoritm import optimize_sessions

exams_bp = Blueprint("exams", __name__, url_prefix="/api/exams")



@exams_bp.route("", methods=["GET"])
def get_exams():
    query = db.select(Exam).order_by(Exam.id)
    exams = db.session.scalars(query).all()
    return jsonify([e.to_dict() for e in exams]), 200



@exams_bp.route("", methods=["POST"])
def add_exam():
    data = request.get_json()

    new_exam = Exam(
        name=data["name"],
        cfu=int(data["cfu"]),
        color=data.get("color") or "#3b82f6",
    )

    db.session.add(new_exam)
    db.session.commit()

    return jsonify(new_exam.to_dict()), 201



@exams_bp.route("/<int:exam_id>", methods=["PUT"])
def edit_exam(exam_id):
    data = request.get_json()
    exam = db.session.get(Exam, exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    exam.name = data["name"]
    exam.cfu = int(data["cfu"])
    if data.get("color"):
        exam.color = data["color"]

    db.session.commit()
    return jsonify(exam.to_dict()), 200



@exams_bp.route("/<int:exam_id>", methods=["DELETE"])
def delete_exam(exam_id):
    exam = db.session.get(Exam, exam_id)
    if not exam:
        return jsonify({"error": "Exam not found"}), 404

    db.session.delete(exam)
    db.session.commit()
    return "", 204


# Il nuovo appello non esiste ancora nel db, quindi non ha ancora un proprio id,
# quindi aggiungo l'id dell'esame a cui fa riferimento
@exams_bp.route("/<int:exam_id>/sessions", methods=["POST"])
def add_session(exam_id):
    exam = db.session.get(Exam, exam_id)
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
def edit_session(session_id):
    session = db.session.get(ExamSession, session_id)
    if not session:
        return jsonify({"error": "Exam session not found"}), 404

    data = request.get_json()

    try:
        session.exam_date = date.fromisoformat(data["examDate"])
    except (KeyError, ValueError, TypeError):
        return jsonify({"error": "Invalid date format, expected YYYY-MM-DD"}), 400

    session.session_type = data["sessionType"]
    db.session.commit()

    return jsonify(session.to_dict()), 200



@exams_bp.route("/sessions/<int:session_id>", methods=["DELETE"])
def delete_session(session_id):
    session = db.session.get(ExamSession, session_id)
    if not session:
        return jsonify({"error": "Exam session not found"}), 404

    db.session.delete(session)
    db.session.commit()
    return "", 204



@exams_bp.route("/optimize", methods=["POST"])
def optimize_exams():
    data = request.get_json()

    finish_early = float(data["finish_early"])
    max_distance = float(data["max_distance"])
    hard_exams_priority = float(data["hard_exams_priority"])

    query = db.select(Exam).order_by(Exam.id)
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
def get_selected_option():
    option = db.session.scalar(db.select(Option))
    if not option:
        return jsonify(None), 200

    return jsonify(option.to_dict()), 200



@exams_bp.route("/selected-option", methods=["PUT"])
def save_selected_option():
    data = request.get_json()
    option = db.session.scalar(db.select(Option))

    if not option:
        option = Option(
            finish_early=float(data["finishEarly"]),
            max_distance=float(data["maxDistance"]),
            hard_exams_priority=float(data["hardExamsPriority"]),
            sessions=data["sessions"],
        )
        db.session.add(option)
    else:
        option.finish_early = float(data["finishEarly"])
        option.max_distance = float(data["maxDistance"])
        option.hard_exams_priority = float(data["hardExamsPriority"])
        option.sessions = data["sessions"]

    db.session.commit()
    return jsonify(option.to_dict()), 200