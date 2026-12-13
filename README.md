# Student All-in-One

Applicazione web full-stack per organizzare la vita universitaria in un unico ambiente: pianificazione della sessione d'esami con ottimizzatore automatico, bacheca to-do a colonne, integrazione con Google Calendar, aggregatore di avvisi universitari e timer Pomodoro.

![React](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?logo=vite&logoColor=white)
![Python](https://img.shields.io/badge/Python-3.14-3776AB?logo=python&logoColor=white)
![Flask](https://img.shields.io/badge/Flask-3.1-000000?logo=flask&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-SQLAlchemy_2-4169E1?logo=postgresql&logoColor=white)
![FullCalendar](https://img.shields.io/badge/FullCalendar-7-1E40AF)
![Groq](https://img.shields.io/badge/Groq_API-Structured_JSON-F55036)
[![Licenza: MIT](https://img.shields.io/badge/Licenza-MIT-green.svg)](./LICENSE)

> Progetto realizzato per l'esame di **Tecnologie Web** (A.A. 2026-27) — Jacques Bozzoli

---

## Indice

1. [Obiettivo e problema risolto](#obiettivo-e-problema-risolto)
2. [Funzionalità principali e interfaccia](#funzionalità-principali-e-interfaccia)
3. [Architettura e scelte tecnologiche](#architettura-e-scelte-tecnologiche)
4. [Struttura del progetto](#struttura-del-progetto)
5. [Installazione e avvio locale](#installazione-e-avvio-locale)
6. [Presentazione del progetto](#presentazione-del-progetto)
7. [Dichiarazione sull'uso di strumenti di AI](#dichiarazione-sulluso-di-strumenti-di-ai)

---

## Obiettivo e problema risolto

Uno studente universitario si trova abitualmente a gestire il proprio studio su strumenti scollegati tra loro: un foglio o delle note per incastrare le date degli appelli, un'app separata per le liste di cose da fare, Google Calendar per gli impegni personali, un timer per le sessioni di studio e il sito del proprio corso di laurea da controllare a mano per bandi e avvisi.

Il problema più oneroso riguarda la **pianificazione della sessione d'esami**: con 4–6 esami e più appelli per ciascuno — spesso divisi in scritto e orale con vincolo d'ordine — valutare a mano le combinazioni possibili bilanciando la data di chiusura della sessione, la distanza tra un appello e il successivo e i giorni di preparazione prima degli esami da più CFU diventa rapidamente scomodo.

**Student All-in-One** riunisce questi flussi in una singola applicazione multi-utente con isolamento dei dati per account, offrendo:
- gestione strutturata di esami, appelli e calcolo automatico delle 3 migliori combinazioni secondo pesi impostati dallo studente;
- esportazione e sincronizzazione della combinazione scelta direttamente sul proprio Google Calendar;
- gestione di task suddivisi in sezioni con ordinamento per priorità;
- raccolta automatica e riassunto degli avvisi da una qualunque pagina web universitaria configurata dall'utente;
- timer Pomodoro integrato.

---

## Funzionalità principali e interfaccia

L'interfaccia è una **Single Page Application** con barra di navigazione e menu utente a tendina. Le viste disponibili sono 7:

1. **Login / Registrazione (`LoginPage`)**: accesso con email e password oppure tramite Google OAuth 2.0.
2. **Dashboard (`DashboardPage`)**: griglia che aggrega le anteprime compatte dei moduli principali: prossimi 3 appelli della combinazione attiva, impegni Google Calendar dei prossimi 7 giorni, timer Pomodoro interattivo, task in sospeso e ultime notizie universitarie.
3. **Sessione Esami (`ExamCalendar`, `Sidebar`, `Header`)**:
   - sidebar sinistra con countdown ai prossimi appelli e gestione completa di esami (nome, CFU, colore) e relativi appelli (data, tipologia *Scritto / Orale / Tesina*);
   - header superiore con 3 slider di preferenza, calcolo delle 3 migliori combinazioni e pulsante di esportazione su Google Calendar;
   - calendario mensile interattivo (`FullCalendar`) che si sposta automaticamente sul mese del primo appello della combinazione selezionata.
4. **To-Do List (`TodoList`)**: bacheca con sezioni personalizzabili, task ordinati per priorità (Alta, Media, Bassa).
5. **Google Calendar (`GoogleCalendarPage`)**: collegamento all'account Google e visualizzazione mensile degli eventi del proprio calendar.
6. **Notizie Università (`UniNewsPage`)**: configurazione dell'URL della bacheca del proprio corso, estrazione on-demand con riassunto in italiano e griglia di card con link diretto alla fonte originale.
7. **Pomodoro (`PomodoroPage`)**: timer configurabile (durata Pomodoro, pausa breve, pausa lunga, intervallo, avvio automatico).

### Operazioni CRUD implementate

Tutte le rotte protette richiedono sessione autenticata (`@login_required`) e filtrano ogni query sull'identificativo dell'utente corrente (`session["user_id"]`), restituendo `404` se una risorsa appartiene a un altro utente.

| Entità | Create | Read | Update | Delete |
| :--- | :--- | :--- | :--- | :--- |
| **Utente (`User`)** | `POST /api/auth/register` (o primo login Google) | `GET /api/auth/me` | `PUT /api/auth/me` (username), `POST /api/auth/google/disconnect` | Logout sessione `POST /api/auth/logout` |
| **Sezioni To-Do (`Section`)** | `POST /api/todos/sections` | `GET /api/todos/sections` | `PUT /api/todos/sections/<id>` | `DELETE /api/todos/sections/<id>` (cascade sui task) |
| **Task (`Task`)** | `POST /api/todos/sections/<id>/tasks` | Inclusi ordinati per priorità in `GET /api/todos/sections` | `PUT /api/todos/tasks/<id>` | `DELETE /api/todos/tasks/<id>` |
| **Esami (`Exam`)** | `POST /api/exams` | `GET /api/exams` | `PUT /api/exams/<id>` | `DELETE /api/exams/<id>` (cascade sugli appelli) |
| **Appelli (`ExamSession`)** | `POST /api/exams/<id>/sessions` | Inclusi ordinati per data in `GET /api/exams` | `PUT /api/exams/sessions/<id>` | `DELETE /api/exams/sessions/<id>` |
| **Combinazione salvata (`Option`)** | `PUT /api/exams/selected-option` (upsert 1:1) | `GET /api/exams/selected-option` | `PUT /api/exams/selected-option` + riallineamento automatico su modifica esami/appelli | Rimozione automatica se tutti gli appelli referenziati vengono eliminati |
| **Notizie (`NewsItem`)** | `POST /api/uni-news/refresh` (sostituzione atomica cache utente) | `GET /api/uni-news` | Aggiornamento tramite `POST /api/uni-news/refresh` | Pulizia automatica dei vecchi record utente ad ogni refresh |

### Screenshot dell'interfaccia

| Dashboard | Sessione Esami & Ottimizzatore |
| :---: | :---: |
| ![Dashboard](./.docs/screenshots/Dashboard.png) | ![Sessione Esami](./.docs/screenshots/Sessione_esami.png) |

| To-Do List | Notizie Università |
| :---: | :---: |
| ![To-Do List](./.docs/screenshots/Todo_list.png) | ![Notizie Università](./.docs/screenshots/Notizie_uni.png) |

| Google Calendar | Pomodoro |
| :---: | :---: |
| ![Google Calendar](./.docs/screenshots/Google_calendar.png) | ![Pomodoro](./.docs/screenshots/Pomodoro.png) |

| Login / Registrazione |
| :---: |
| ![Login](./.docs/screenshots/Login.png) |

---

## Architettura e scelte tecnologiche

L'applicazione adotta un'architettura **client-server disaccoppiata**: il frontend è una SPA React che comunica via `fetch` (con cookie di sessione `credentials: "include"`) con un backend Flask esposto come API REST JSON. Il backend funge anche da **proxy/gateway** verso tutti i servizi esterni (Google OAuth, Google Calendar API, bacheche universitarie, Groq Cloud), mantenendo segreti e token esclusivamente lato server.

```mermaid
flowchart TD
    Browser["Client SPA (React 19 + Vite)<br/>localhost:5173"]
    LS[("Browser localStorage<br/>Impostazioni e stato Pomodoro")]

    subgraph Backend["Backend REST API (Python + Flask — localhost:5000)"]
        Routes["Flask Blueprints<br/>auth · todos · exams · google_calendar · uni_news"]
        Validators["validators.py<br/>Validazione input & type-safety"]
        Optimizer["sessionOptimizerAlgoritm.py<br/>Backtracking"]
        Scraper["news_scraper.py<br/>Anti-SSRF · BeautifulSoup"]
        Models["models.py<br/>SQLAlchemy ORM + Fernet (token Google)"]
    end

    DB[("PostgreSQL<br/>Migrazioni Flask-Migrate / Alembic")]
    Google["Google OAuth 2.0 &<br/>Google Calendar API v3"]
    UniSite["Pagine Avvisi Universitarie<br/>(HTML pubblico)"]
    Groq["Groq Cloud API<br/>LLM + JSON Schema strict"]

    Browser <-->|"Stato locale timer"| LS
    Browser <-->|"HTTP/JSON + Cookie sessione (CORS)"| Routes
    Routes --> Validators
    Routes --> Optimizer
    Routes --> Scraper
    Routes --> Models
    Models <-->|"SQL (psycopg2)"| DB
    Routes <-->|"OAuth2 / REST Events"| Google
    Scraper -->|"HTTP GET validato"| UniSite
    Scraper <-->|"Estrazione strutturata"| Groq
```

### Stack tecnologico

| Livello | Tecnologie e librerie | Ruolo nel progetto |
| :--- | :--- | :--- |
| **Frontend** | React 19, React DOM, Vanilla CSS | Interfaccia a componenti, stato locale/condiviso, layout dark Bento Grid |
| **Calendario UI** | `@fullcalendar/react` 7 (`dayGridPlugin`, `classicThemePlugin`, `itLocale`) | Calendario mensile per appelli d'esame ed eventi Google Calendar |
| **Tooling Frontend** | Node.js, Vite 8, `@vitejs/plugin-react`, `oxlint` | Dev server, linting statico |
| **Backend** | Python 3, Flask 3.1, Flask-CORS, Werkzeug, `python-dotenv` | API REST modulari a Blueprint, cookie firmati, hashing password, gestione errori globale |
| **Database & ORM** | PostgreSQL, SQLAlchemy 2, Flask-SQLAlchemy, Flask-Migrate, Alembic, `psycopg2-binary` | Modello relazionale multi-utente, query tipizzate, evoluzione schema versionata |
| **Sicurezza & Integrazioni** | `cryptography` (Fernet), `requests`, `beautifulsoup4`, `groq` | Cifratura token OAuth nel DB, chiamate Google/scraping, estrazione AI strutturata |

### Motivazione critica delle scelte (Trade-off)

- **SPA React con navigazione a stato invece di React Router**
  - *Scelta*: il cambio di schermata è governato dallo stato `activeView` e dal rendering condizionale, con un unico `index.html`.
  - *Trade-off*: azzera il boilerplate di routing e i ricaricamenti di pagina, mantenendo l'intera app leggera (solo 2 dipendenze runtime: React e FullCalendar). Il compromesso noto è che l'URL nel browser resta `/` (quindi `F5` riporta alla Dashboard e i tasti Indietro/Avanti non cambiano vista), scelta accettabile per un workspace privato autenticato che non richiede indicizzazione SEO.
- **Componenti polimorfici (`compact`) e organizzazione *feature-based***
  - *Scelta*: ogni modulo frontend raccoglie nella propria cartella vista, foglio di stile e layer API dedicato; i 5 componenti principali accettano una prop `compact` per essere montati sia a schermo intero sia dentro le card della Dashboard.
  - *Trade-off*: evita di duplicare logica di fetch e stato tra pagine e widget, al costo di qualche ramo condizionale in più nei componenti.
- **Flask + Blueprints invece di un framework monolitico (es. Django) o Node/Express**
  - *Scelta*: Flask permette di strutturare il backend in modo esplicito (separando entry point, modelli, validazione e blueprint per dominio) e si integra naturalmente con l'ecosistema Python usato per l'algoritmo di backtracking, `BeautifulSoup` e l'SDK di `Groq`.
  - *Trade-off*: richiede di configurare manualmente validazione, migrazioni e CORS, ma garantisce pieno controllo su ogni richiesta e nessuna "magia" nascosta.
- **Database relazionale PostgreSQL con colonna `JSON` ibrida per `Option` e `localStorage` per Pomodoro**
  - *Scelta*: le entità strutturate (`users`, `section`, `task`, `exam`, `exam_session`, `news_item`) sono modellate relazionalmente con chiavi esterne e cancellazioni in cascata (`delete-orphan`). La combinazione scelta (`Option.sessions`) è invece salvata come colonna `JSON` su una relazione 1:1 (`user_id` univoco) e mantenuta coerente dalla funzione `refresh_saved_option()` ad ogni modifica o eliminazione di esami/appelli. Lo stato del Pomodoro vive invece in `localStorage`.
  - *Trade-off*: si ottiene integrità referenziale dove serve, lettura immediata della combinazione senza join complesse e zero chiamate di rete per il timer locale.
- **Cookie di sessione firmati (`HttpOnly`) invece di JWT in `localStorage`**
  - *Scelta*: autenticazione tramite `session["user_id"]` firmata da Flask con `SECRET_KEY`.
  - *Trade-off*: protegge il token di sessione da lettura via JavaScript (attacchi XSS) senza dover gestire manualmente refresh token lato frontend; in compenso, essendo cookie stateless, la revoca forzata lato server prima della scadenza richiederebbe sessioni server-side (es. Redis/`Flask-Session`).
- **Ottimizzatore della sessione d'esami tramite backtracking**
  - *Scelta*: modulo Python puro (disaccoppiato da Flask e SQLAlchemy) che esplora le combinazioni di appelli futuri imponendo i vincoli di dominio (un solo appello per coppia `(esame, tipologia)`, mai due prove nello stesso giorno, *Scritto* prima dell'*Orale*) e valuta le soluzioni su 3 metriche — data di fine sessione, penalità inversa sulla vicinanza tra appelli consecutivi $\sum -1/d$ e giorni di preparazione pesati sui CFU — normalizzate in $[0, 1]$ e pesate secondo gli slider utente.
  - *Trade-off*: per evitare esplosioni combinatorie con molti esami sono stati introdotti pruning anticipato e tetti rigidi (`MAX_SOLUTIONS = 50000`, `MAX_STEPS = 200000`); questo garantisce tempi di risposta rapidi ma, in casi estremi o con vincoli impossibili (es. due unici appelli nello stesso giorno), può esplorare solo una parte dello spazio o non proporre soluzioni parziali.
- **OAuth 2.0 lato server, cifratura Fernet dei token e sync idempotente con Google Calendar**
  - *Scelta*: l'intero flusso Authorization Code è gestito dal backend, inclusi account linking, controllo dei conflitti, rinnovo automatico del token e disconnessione manuale. I token di accesso e refresh sono cifrati nel database con Fernet. L'esportazione degli appelli usa ID deterministici e proprietà private: in caso di conflitto (`409`) l'evento esistente viene aggiornato invece di essere duplicato, e al termine vengono rimossi gli eventi rimasti da combinazioni precedenti.
  - *Trade-off*: gestire l'intero flusso lato server e cifrare i token aggiunge un po' di complessità al backend rispetto a chiamate dirette dal browser, ma evita di esporre segreti e credenziali al client e rende sicure le esportazioni ripetute.
- **Pipeline di scraping universale con BeautifulSoup + Groq LLM invece di parser fissi per singolo ateneo**
  - *Scelta*: per funzionare su bacheche universitarie con HTML molto diversi tra loro, la pagina viene prima validata contro attacchi SSRF (controllo DNS e limite sui redirect), poi ripulita dal rumore HTML con `BeautifulSoup` preservando i link. Il testo viene quindi suddiviso in blocchi con overlap e passato a Groq con uno schema JSON rigido per estrarre titolo, data, link e riassunto; infine i risultati vengono deduplicati e salvati in cache su PostgreSQL.
  - *Trade-off*: permette di supportare siti diversi senza scrivere selettori specifici, al costo di maggiore latenza in fase di aggiornamento e dipendenza da un'API esterna; per questo le letture normali attingono alla cache del database e il refresh è limitato a una volta ogni 2 minuti per utente.
- **Timer Pomodoro**
  - *Scelta*: invece di decrementare un contatore ogni secondo, il timer calcola la differenza rispetto all'istante esatto di fine fase e salva stato e impostazioni nel `localStorage` del browser.
  - *Trade-off*: evita rallentamenti quando la scheda va in background, mantiene sincronizzati pagina completa e widget della Dashboard e sopravvive al cambio vista e al refresh della pagina; l'unico limite è che eventuali cambi di fase automatici scattano alla riapertura della vista anziché in background.

---

## Struttura del progetto

```text
Student All-in-one/
├── LICENSE                                # Licenza MIT
├── README.md                              # Documentazione del progetto
├── .docs/                                 # Documentazione e media di consegna
│   ├── presentazione.pdf                  # Slide di presentazione del progetto
│   └── screenshots/                       # Screenshot delle schermate dell'app
├── Client/                                # Frontend React + Vite (SPA)
│   ├── index.html                         # Entry HTML unica della SPA
│   ├── package.json                       # Dipendenze e script (dev, build, lint)
│   ├── vite.config.js                     # Configurazione Vite + plugin React
│   ├── public/                            # Asset statici (logo.png, user.png)
│   └── src/
│       ├── main.jsx                       # Bootstrap React DOM
│       ├── App.jsx                        # Auth gate e navigazione tra le viste
│       ├── index.css                      # Stili globali e tema dark
│       ├── auth/                          # LoginPage (.jsx/.css) e AuthAPI.js
│       ├── navbar/                        # Barra superiore e menu utente
│       ├── dashboard/                     # Dashboard aggregata (Bento Grid)
│       ├── calendar/                      # Sessione Esami: Calendar, Sidebar, Header, CalendarAPI
│       ├── TodoList/                      # Bacheca To-Do a colonne e TodoAPI
│       ├── googleCalendar/                # Vista Google Calendar e GCalAPI
│       ├── uniNews/                       # Vista Notizie Università e UniNewsAPI
│       └── pomodoro/                      # Timer Pomodoro persistente
│
└── Server/                                # Backend Python + Flask (API REST)
    ├── requirements.txt                   # Dipendenze Python bloccate
    ├── app.py                             # Inizializzazione Flask, CORS, Blueprint, error handler
    ├── models.py                          # Modelli SQLAlchemy ORM e cifratura Fernet
    ├── validators.py                      # Validazione input server-side (regex, date, pesi)
    ├── sessionOptimizerAlgoritm.py        # Algoritmo backtracking + scoring multi-criterio
    ├── news_scraper.py                    # Pipeline anti-SSRF, BeautifulSoup e Groq LLM
    ├── routes/                            # Controller HTTP suddivisi per dominio
    │   ├── auth.py                        # /api/auth (sessione, login, Google OAuth)
    │   ├── todos.py                       # /api/todos (sezioni e task REST)
    │   ├── exams.py                       # /api/exams (esami, appelli, ottimizzazione, opzione)
    │   ├── google_calendar.py             # /api/google-calendar (eventi e sync)
    │   └── uni_news.py                    # /api/uni-news (cache e refresh con cooldown)
    └── migrations/                        # Migrazioni versionate Flask-Migrate / Alembic
        └── versions/                      # Cronologia strutturale dello schema PostgreSQL
```

---

## Installazione e avvio locale

### Prerequisiti

- **Python** `3.11+` (sviluppato e testato su `3.14`)
- **Node.js** `20+` e **npm**
- **PostgreSQL** `14+` in esecuzione in locale (con un database vuoto già creato, es. `student_all_in_one`)
- *(Opzionali per le integrazioni esterne)*: credenziali OAuth 2.0 su [Google Cloud Console](https://console.cloud.google.com/) con redirect URI `http://localhost:5000/api/auth/google/callback` e API Key su [Groq Console](https://console.groq.com/).

### Configurazione delle variabili d'ambiente

Creare il file `Server/.env` con le seguenti chiavi:

| Variabile | Obbligatoria | Default | Descrizione |
| :--- | :---: | :--- | :--- |
| `DATABASE_URL` | Sì | — | URI di connessione PostgreSQL (es. `postgresql://postgres:password@localhost:5432/student_all_in_one`) |
| `SECRET_KEY` | Sì | — | Chiave segreta per firmare i cookie di sessione Flask |
| `TOKEN_ENCRYPTION_KEY` | No | Derivata da `SECRET_KEY` | Chiave dedicata per la cifratura Fernet dei token Google nel DB |
| `FRONTEND_URL` | No | `http://localhost:5173` | Origine autorizzata in CORS e destinazione del redirect OAuth |
| `FLASK_DEBUG` | No | `0` | Impostare a `1` per abilitare la modalità debug di Flask |
| `GOOGLE_CLIENT_ID` | Per Google | — | Client ID OAuth 2.0 di Google Cloud |
| `GOOGLE_CLIENT_SECRET` | Per Google | — | Client Secret OAuth 2.0 di Google Cloud |
| `GROQ_API_KEY` | Per Notizie | — | API Key Groq per l'estrazione delle notizie universitarie |
| `GROQ_MODEL` | No | `openai/gpt-oss-20b` | Nome del modello LLM utilizzato su Groq |

Esempio di `Server/.env`:

```env
DATABASE_URL=postgresql://postgres:la_tua_password@localhost:5432/student_all_in_one
SECRET_KEY=sostituisci_con_una_chiave_casuale_lunga
TOKEN_ENCRYPTION_KEY=opzionale_chiave_fernet_o_passphrase
FRONTEND_URL=http://localhost:5173
FLASK_DEBUG=1
GOOGLE_CLIENT_ID=il_tuo_client_id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=il_tuo_client_secret
GROQ_API_KEY=gsk_la_tua_chiave_groq
GROQ_MODEL=openai/gpt-oss-20b
```

### Avvio passo-passo

#### 1. Clona il repository

```bash
git clone https://github.com/Jacquesbozzoli/Student-All-in-one.git
cd Student-All-in-one
```

#### 2. Configura e avvia il Backend (Flask)

```bash
cd Server
python3 -m venv venv
source venv/bin/activate  # su Windows: venv\Scripts\activate

# Installazione delle dipendenze backend
pip install -r requirements.txt

# Crea e compila Server/.env come indicato nella sezione precedente

# Applicazione delle migrazioni sul database PostgreSQL
flask --app app db upgrade

# Avvio del server API su http://localhost:5000
python app.py
```

#### 3. Configura e avvia il Frontend (React + Vite)

In un secondo terminale, dalla root del progetto:

```bash
cd Client
npm install
npm run dev
```

L'applicazione sarà raggiungibile all'indirizzo `http://localhost:5173` (con backend attivo su `http://localhost:5000`).

Comandi utili aggiuntivi nella cartella `Client/`:
- `npm run lint` — esegue il controllo statico con `oxlint`;
- `npm run build` — genera il bundle statico di produzione in `Client/dist/`.

---

## Presentazione del progetto

- [Scarica la presentazione (PDF)](./.docs/presentazione.pdf)

---

## Dichiarazione sull'uso di strumenti di AI

Si dichiara che per la realizzazione del presente progetto software ci si è avvalsi dell'ausilio dei seguenti strumenti di Intelligenza Artificiale Generativa:
- **Google Antigravity**: utilizzato come supporto alla scrittura del codice.
- **Google Gemini**: utilizzato come supporto per il confronto relativamente all'approfondimento di tecnologie e stili architetturali.

L'architettura del software e la logica di business rimangono interamente frutto dell'elaborazione originale dell'autore.
L'autore dichiara di aver effettuato personalmente la verifica funzionale e di sicurezza del codice generato, assumendosi la piena e personale responsabilità del progetto presentato.
