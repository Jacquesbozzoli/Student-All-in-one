from flask import Blueprint, jsonify, session
from models import db, Section, Task
from routes.auth import login_required
from validators import clean_str, get_json_dict, parse_int

todos_bp = Blueprint("todos", __name__, url_prefix="/api/todos")

VALID_PRIORITIES = (1, 2, 3)


def get_user_section(section_id):
    section = db.session.get(Section, section_id)
    if section and section.user_id == session["user_id"]:
        return section
    return None


def get_user_task(task_id):
    task = db.session.get(Task, task_id)
    if task and get_user_section(task.section_id):
        return task
    return None


def validate_task_fields(data):
    task_text = clean_str(data.get("taskText"), 255)
    if not task_text:
        return None, "Il testo del task è obbligatorio (max 255 caratteri)"

    task_priority = parse_int(data.get("taskPriority"))
    if task_priority not in VALID_PRIORITIES:
        return None, "La priorità del task deve essere 1, 2 o 3"

    return (task_text, task_priority), None



@todos_bp.route("/sections", methods=["GET"])
@login_required
def get_todos():
    query = (
        db.select(Section)
        .where(Section.user_id == session["user_id"])
        .order_by(Section.id)
    )
    sections = db.session.scalars(query).all()
    return jsonify([s.to_dict() for s in sections]), 200


@todos_bp.route("/sections/<int:section_id>/tasks", methods=["POST"])
@login_required
def add_todo(section_id):
    section = get_user_section(section_id)
    if not section:
        return jsonify({"error": "Section not found"}), 404

    data = get_json_dict()
    parsed, error = validate_task_fields(data)
    if error:
        return jsonify({"error": error}), 400

    task_text, task_priority = parsed
    new_task = Task(
        task_text=task_text,
        task_priority=task_priority,
        section_id=section.id,
    )

    db.session.add(new_task)
    db.session.commit()

    return jsonify(new_task.to_dict()), 201


@todos_bp.route("/sections", methods=["POST"])
@login_required
def add_section():
    data = get_json_dict()

    title = clean_str(data.get("sectionTitle"), 100)
    if not title:
        return jsonify({"error": "Il titolo della sezione è obbligatorio (max 100 caratteri)"}), 400

    new_section = Section(
        title=title,
        user_id=session["user_id"],
        tasks=[],
    )

    db.session.add(new_section)
    db.session.commit()

    return jsonify(new_section.to_dict()), 201


@todos_bp.route("/sections/<int:section_id>", methods=["PUT"])
@login_required
def edit_section(section_id):
    section = get_user_section(section_id)
    if not section:
        return jsonify({"error": "Section not found"}), 404

    data = get_json_dict()
    title = clean_str(data.get("sectionTitle"), 100)
    if not title:
        return jsonify({"error": "Il titolo della sezione è obbligatorio (max 100 caratteri)"}), 400

    section.title = title
    db.session.commit()

    return jsonify(section.to_dict()), 200


@todos_bp.route("/sections/<int:section_id>", methods=["DELETE"])
@login_required
def remove_section(section_id):
    section = get_user_section(section_id)
    if not section:
        return jsonify({"error": "Section not found"}), 404
    db.session.delete(section)
    db.session.commit()
    return "", 204


@todos_bp.route("/tasks/<int:task_id>", methods=["DELETE"])
@login_required
def remove_task(task_id):
    task = get_user_task(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404
    db.session.delete(task)
    db.session.commit()
    return "", 204


@todos_bp.route("/tasks/<int:task_id>", methods=["PUT"])
@login_required
def edit_task(task_id):
    task = get_user_task(task_id)
    if not task:
        return jsonify({"error": "Task not found"}), 404

    data = get_json_dict()
    parsed, error = validate_task_fields(data)
    if error:
        return jsonify({"error": error}), 400

    task.task_text, task.task_priority = parsed
    db.session.commit()

    return jsonify(task.to_dict()), 200
