import { useState, useEffect } from 'react';
import { getUniNews, refreshUniNews } from './UniNewsAPI';
import './UniNewsPage.css';


function formatUpdatedAt(isoString) {
    if (!isoString) {
        return "";
    }

    let utcString = isoString;
    if (!utcString.endsWith("Z")) {
        utcString = `${utcString}Z`;
    }

    return new Date(utcString).toLocaleString("it-IT", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

function getRefreshButtonText(isRefreshing) {
    if (isRefreshing) {
        return "Estrazione notizie in corso...";
    }
    return "Salva e aggiorna";
}


function UniNewsPage({ compact = false }) {

    const [newsUrl, setNewsUrl] = useState("");
    const [items, setItems] = useState([]);
    const [updatedAt, setUpdatedAt] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isRefreshing, setIsRefreshing] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");


    useEffect(() => {
        getUniNews()
        .then(result => {
            setIsLoading(false);

            if (result.error) {
                setErrorMessage(result.error);
                return;
            }

            setNewsUrl(result.data.newsUrl || "");
            setUpdatedAt(result.data.updatedAt);
            setItems(result.data.items || []);
        });
    }, []);


    function handleRefresh(event) {
        event.preventDefault();
        setIsRefreshing(true);
        setErrorMessage("");

        refreshUniNews(newsUrl.trim())
        .then(result => {
            setIsRefreshing(false);

            if (result.error) {
                setErrorMessage(result.error);
                return;
            }

            setNewsUrl(result.data.newsUrl || "");
            setUpdatedAt(result.data.updatedAt);
            setItems(result.data.items || []);
        });
    }


    if (compact) {
        if (isLoading) {
            return <p className="uni-news-compact-empty">Caricamento notizie...</p>;
        }
        if (items.length === 0) {
            return <p className="uni-news-compact-empty">Nessuna notizia salvata.</p>;
        }
        return (
            <div className="uni-news-compact-list">
                {items.slice(0, 4).map(item => (
                    <a
                        key={item.id}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="uni-news-compact-item"
                    >
                        {item.date && <span className="uni-news-date">{item.date}</span>}
                        <span className="uni-news-compact-title">{item.title}</span>
                    </a>
                ))}
            </div>
        );
    }

    const formattedUpdatedAt = formatUpdatedAt(updatedAt);


    return (
        <div className="uni-news-page">
            <div className="uni-news-container">

                <header className="uni-news-header">
                    <div className="uni-news-title-row">
                        <h1>Notizie Università</h1>
                        {formattedUpdatedAt && (
                            <span className="uni-news-updated">
                                Ultimo aggiornamento: {formattedUpdatedAt}
                            </span>
                        )}
                    </div>

                    <form className="uni-news-form" onSubmit={handleRefresh}>
                        <input
                            type="url"
                            placeholder="https://... (inserisci l'URL della pagina avvisi o notizie del tuo corso)"
                            value={newsUrl}
                            disabled={isRefreshing}
                            onChange={e => setNewsUrl(e.target.value)}
                            required
                        />
                        <button
                            type="submit"
                            className="btn-refresh-news"
                            disabled={isRefreshing}
                        >
                            {getRefreshButtonText(isRefreshing)}
                        </button>
                    </form>

                    {errorMessage && (
                        <div className="uni-news-error">{errorMessage}</div>
                    )}
                </header>

                {isLoading && (
                    <div className="uni-news-placeholder">
                        Caricamento notizie salvate...
                    </div>
                )}

                {!isLoading && items.length === 0 && (
                    <div className="uni-news-placeholder">
                        Nessuna notizia disponibile. Inserisci l&apos;URL della bacheca avvisi del tuo corso e clicca su &ldquo;Salva e aggiorna&rdquo;.
                    </div>
                )}

                {!isLoading && items.length > 0 && (
                    <div className="uni-news-grid">
                        {items.map(item => (
                            <article key={item.id} className="uni-news-card">
                                <div className="uni-news-card-body">
                                    {item.date && (
                                        <span className="uni-news-date">{item.date}</span>
                                    )}
                                    <h2 className="uni-news-card-title">{item.title}</h2>
                                    <p className="uni-news-summary">{item.summary}</p>
                                </div>

                                <a
                                    href={item.url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="uni-news-link"
                                >
                                    Leggi notizia completa &rarr;
                                </a>
                            </article>
                        ))}
                    </div>
                )}

            </div>
        </div>
    );
}

export default UniNewsPage;
