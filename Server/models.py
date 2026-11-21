from flask_sqlalchemy import SQLAlchemy
from sqlalchemy import ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

db = SQLAlchemy()

class Section(db.Model):
    __tablename__ = "section"

    id: Mapped[int] = mapped_column(primary_key=True)
    title: Mapped[str] = mapped_column(String(100))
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