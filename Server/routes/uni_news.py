import math
from flask import Blueprint, current_app, jsonify, request, session
from models import db, NewsItem, User, utc_now
from news_scraper import scrape_university_news
from routes.auth import login_required

uni_news_bp = Blueprint("uni_news", __name__, url_prefix="/api/uni-news")

REFRESH_COOLDOWN_SECONDS = 120


def serialize_user_news(user):
    query = (
        db.select(NewsItem)
        .where(NewsItem.user_id == user.id)
        .order_by(NewsItem.id)
    )
    items = db.session.scalars(query).all()
    return {
        "newsUrl": user.news_url,
        "updatedAt": user.news_updated_at.isoformat() if user.news_updated_at else None,
        "items": [item.to_dict() for item in items],
    }


@uni_news_bp.route("", methods=["GET"])
@login_required
def get_uni_news():
    user = db.session.get(User, session["user_id"])
    return jsonify(serialize_user_news(user)), 200


@uni_news_bp.route("/refresh", methods=["POST"])
@login_required
def refresh_uni_news():
    user = db.session.get(User, session["user_id"])
    data = request.get_json(silent=True) or {}

    target_url = (data.get("url") or user.news_url or "").strip()
    if not target_url:
        return jsonify({"error": "Inserisci un URL da cui estrarre le notizie"}), 400

    if user.news_updated_at:
        elapsed = (utc_now() - user.news_updated_at).total_seconds()
        if elapsed < REFRESH_COOLDOWN_SECONDS:
            remaining = max(1, math.ceil(REFRESH_COOLDOWN_SECONDS - elapsed))
            return jsonify({
                "error": f"Attendi ancora {remaining} secondi prima di aggiornare nuovamente le notizie"
            }), 429

    try:
        scraped_items = scrape_university_news(target_url)
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except Exception:
        current_app.logger.exception("Errore durante lo scraping per URL: %s", target_url)
        return jsonify({"error": "Impossibile recuperare le notizie dalla pagina indicata"}), 502

    db.session.execute(
        db.delete(NewsItem).where(NewsItem.user_id == user.id)
    )

    for item in scraped_items:
        db.session.add(
            NewsItem(
                title=item["title"],
                date=item["date"],
                url=item["url"],
                summary=item["summary"],
                user_id=user.id,
            )
        )

    user.news_url = target_url
    user.news_updated_at = utc_now()
    db.session.commit()

    return jsonify(serialize_user_news(user)), 200
