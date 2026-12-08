import ipaddress
import json
import logging
import os
import socket
from urllib.parse import urljoin, urlparse

import requests
from bs4 import BeautifulSoup
from groq import Groq

logger = logging.getLogger(__name__)

DEFAULT_GROQ_MODEL = "openai/gpt-oss-20b"
MAX_TEXT_CHARS = 60000
CHUNK_SIZE_CHARS = 10000
CHUNK_OVERLAP_LINES = 3
MAX_CHUNKS = 6
MAX_REDIRECTS = 5

NOISY_TAGS = [
    "script",
    "style",
    "noscript",
    "svg",
    "nav",
    "aside",
    "iframe",
]
NOISY_ROLES = {"navigation", "banner", "contentinfo", "search"}
MAIN_CONTENT_SELECTORS = (
    "main",
    "[role='main']",
    "#main-content",
    "#content",
    ".main-content",
)

NEWS_JSON_SCHEMA = {
    "name": "university_news",
    "strict": True,
    "schema": {
        "type": "object",
        "properties": {
            "news": {
                "type": "array",
                "items": {
                    "type": "object",
                    "properties": {
                        "title": {"type": "string"},
                        "date": {"type": "string"},
                        "url": {"type": "string"},
                        "summary": {"type": "string"},
                    },
                    "required": ["title", "date", "url", "summary"],
                    "additionalProperties": False,
                },
            }
        },
        "required": ["news"],
        "additionalProperties": False,
    },
}

SYSTEM_PROMPT = (
    "Sei un estrattore rigoroso di notizie e avvisi universitari. "
    "Devi estrarre OGNI SINGOLA notizia, avviso, bando o evento presente nel testo fornito, "
    "senza limitarti ai primi risultati e senza saltarne nessuno. "
    "Ignora link di navigazione, menu, breadcrumb, filtri, cookie banner o voci di footer. "
    "Per ogni notizia restituisci:\n"
    "- title: il titolo esatto o fedele della notizia\n"
    "- date: la data se presente nel testo, altrimenti stringa vuota \"\"\n"
    "- url: l'URL completo associato alla notizia nel testo (o stringa vuota se assente)\n"
    "- summary: un breve riassunto in italiano (1 frase) basato sul testo disponibile; "
    "se nel testo compare solo il titolo senza descrizione, restituisci stringa vuota \"\"."
)


def validate_url(url):
    parsed = urlparse((url or "").strip())
    if parsed.scheme not in ("http", "https") or not parsed.hostname:
        raise ValueError("URL non valido: usa un indirizzo http:// o https://")

    try:
        addr_info = socket.getaddrinfo(parsed.hostname, None)
    except socket.gaierror as exc:
        raise ValueError("Impossibile risolvere il dominio indicato") from exc

    for entry in addr_info:
        ip = ipaddress.ip_address(entry[4][0])
        if ip.is_private or ip.is_loopback or ip.is_link_local or ip.is_reserved:
            raise ValueError("URL non consentito: indirizzi locali o privati bloccati")

    return parsed.geturl()


def _select_main_container(soup):
    for selector in MAIN_CONTENT_SELECTORS:
        candidate = soup.select_one(selector)
        if candidate and len(candidate.get_text(" ", strip=True)) >= 300:
            return candidate
    return soup.body or soup


def clean_html(html, base_url):
    soup = BeautifulSoup(html, "html.parser")

    for tag in soup(NOISY_TAGS):
        tag.decompose()

    for tag in soup.select("body > header, body > footer"):
        tag.decompose()

    for tag in soup.find_all(attrs={"role": True}):
        if str(tag.get("role", "")).lower() in NOISY_ROLES:
            tag.decompose()

    for tag in soup.find_all(attrs={"aria-hidden": "true"}):
        tag.decompose()

    container = _select_main_container(soup)

    for link in container.find_all("a", href=True):
        href = link["href"].strip()
        label = link.get_text(" ", strip=True)
        if label and href and not href.startswith(("#", "javascript:", "mailto:", "tel:")):
            full_url = urljoin(base_url, href)
            if label == full_url:
                link.replace_with(label)
            else:
                link.replace_with(f"{label} ({full_url})")

    lines = []
    prev_line = None
    for raw_line in container.get_text("\n").splitlines():
        line = " ".join(raw_line.split())
        if line and line != prev_line:
            lines.append(line)
            prev_line = line

    full_text = "\n".join(lines)
    logger.info(
        "HTML pulito: %d caratteri totali (troncati a %d se oltre limite)",
        len(full_text),
        MAX_TEXT_CHARS,
    )
    return full_text[:MAX_TEXT_CHARS]


def split_text_into_chunks(
    text,
    chunk_size=CHUNK_SIZE_CHARS,
    overlap_lines=CHUNK_OVERLAP_LINES,
    max_chunks=MAX_CHUNKS,
):
    lines = text.splitlines()
    if not lines:
        return []

    chunks = []
    start = 0
    total_lines = len(lines)

    while start < total_lines and len(chunks) < max_chunks:
        current_lines = []
        current_len = 0
        end = start

        while end < total_lines:
            line = lines[end]
            line_len = len(line) + 1
            if current_lines and current_len + line_len > chunk_size:
                break
            current_lines.append(line)
            current_len += line_len
            end += 1

        chunks.append("\n".join(current_lines))

        if end >= total_lines:
            break

        start = max(end - overlap_lines, start + 1)

    return chunks


def extract_news_with_groq(cleaned_text, source_url):
    api_key = os.getenv("GROQ_API_KEY")
    if not api_key:
        raise RuntimeError("GROQ_API_KEY non configurata nel file .env")

    model_name = os.getenv("GROQ_MODEL", DEFAULT_GROQ_MODEL)
    chunks = split_text_into_chunks(cleaned_text)
    client = Groq(api_key=api_key)

    all_raw_items = []
    for index, chunk in enumerate(chunks, start=1):
        request_kwargs = {
            "model": model_name,
            "temperature": 0.1,
            "max_completion_tokens": 8192,
            "response_format": {
                "type": "json_schema",
                "json_schema": NEWS_JSON_SCHEMA,
            },
            "messages": [
                {"role": "system", "content": SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": (
                        f"Pagina sorgente: {source_url}\n"
                        f"Sezione {index} di {len(chunks)} — estrai TUTTE le notizie presenti in questa sezione.\n\n"
                        f"Contenuto:\n{chunk}"
                    ),
                },
            ],
        }

        if "gpt-oss" in model_name.lower():
            request_kwargs["reasoning_effort"] = "low"

        completion = client.chat.completions.create(**request_kwargs)
        payload = json.loads(completion.choices[0].message.content or "{}")
        chunk_items = payload.get("news", [])
        logger.info(
            "Chunk %d/%d (%d char): estratte %d notizie grezze",
            index,
            len(chunks),
            len(chunk),
            len(chunk_items),
        )
        if isinstance(chunk_items, list):
            all_raw_items.extend(chunk_items)

    return all_raw_items


def validate_news_items(raw_items, fallback_url):
    if not isinstance(raw_items, list):
        raise ValueError("Formato risposta non valido dal modello")

    fallback_norm = fallback_url.rstrip("/").lower()
    deduped = {}
    order = []

    for item in raw_items:
        if not isinstance(item, dict):
            continue

        title = str(item.get("title") or "").strip()
        if not title:
            continue

        summary = str(item.get("summary") or "").strip()

        raw_url = str(item.get("url") or "").strip()
        resolved_url = urljoin(fallback_url, raw_url) if raw_url else fallback_url
        if urlparse(resolved_url).scheme not in ("http", "https"):
            resolved_url = fallback_url

        date_str = str(item.get("date") or "").strip() or None

        normalized_item = {
            "title": title[:300],
            "date": date_str[:50] if date_str else None,
            "url": resolved_url[:500],
            "summary": summary,
        }

        url_norm = resolved_url.rstrip("/").lower()
        key = url_norm if url_norm != fallback_norm else title.lower()

        if key not in deduped:
            deduped[key] = normalized_item
            order.append(key)
        else:
            existing = deduped[key]
            if not existing["date"] and normalized_item["date"]:
                existing["date"] = normalized_item["date"]
            if len(normalized_item["summary"]) > len(existing["summary"]):
                existing["summary"] = normalized_item["summary"]

    valid_items = [deduped[k] for k in order]
    logger.info(
        "Validazione completata: %d grezze -> %d uniche valide",
        len(raw_items),
        len(valid_items),
    )
    return valid_items


def scrape_university_news(url):
    current_url = validate_url(url)
    headers = {"User-Agent": "Mozilla/5.0 (compatible; StudentAllInOne/1.0)"}

    for _ in range(MAX_REDIRECTS + 1):
        response = requests.get(
            current_url,
            headers=headers,
            timeout=30,
            allow_redirects=False,
        )
        if response.is_redirect:
            current_url = validate_url(urljoin(current_url, response.headers["Location"]))
            continue
        break
    else:
        raise ValueError("Troppi redirect nella pagina indicata")

    if not response.ok:
        raise RuntimeError(f"Impossibile scaricare la pagina (HTTP {response.status_code})")

    if not response.encoding or response.encoding.lower() == "iso-8859-1":
        response.encoding = response.apparent_encoding

    cleaned_text = clean_html(response.text, response.url)
    if not cleaned_text:
        raise ValueError("Nessun contenuto testuale utile trovato nella pagina")

    raw_items = extract_news_with_groq(cleaned_text, response.url)
    return validate_news_items(raw_items, response.url)