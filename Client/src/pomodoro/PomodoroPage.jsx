import { useState, useEffect, useRef, useCallback } from 'react';
import './PomodoroPage.css';

const STORAGE_KEY = "saio_pomodoro_settings";
const STATE_STORAGE_KEY = "saio_pomodoro_state";
const VALID_MODES = new Set(["pomodoro", "shortBreak", "longBreak"]);

const DEFAULT_SETTINGS = {
    pomodoro: 25,
    shortBreak: 5,
    longBreak: 15,
    longBreakInterval: 4,
    autoStartBreaks: false,
    autoStartPomodoros: false,
};


function loadSettings() {
    try {
        const saved = localStorage.getItem(STORAGE_KEY);
        return saved ? { ...DEFAULT_SETTINGS, ...JSON.parse(saved) } : DEFAULT_SETTINGS;
    } catch {
        return DEFAULT_SETTINGS;
    }
}

function loadTimerState(settings) {
    const fallback = {
        mode: "pomodoro",
        secondsLeft: settings.pomodoro * 60,
        isRunning: false,
        endTime: null,
        completed: 0,
    };

    try {
        const raw = localStorage.getItem(STATE_STORAGE_KEY);
        if (!raw) return fallback;

        const saved = JSON.parse(raw);
        let mode = VALID_MODES.has(saved.mode) ? saved.mode : "pomodoro";
        let completed = Number.isInteger(saved.completed) && saved.completed >= 0 ? saved.completed : 0;

        if (!saved.isRunning || !Number.isFinite(saved.endTime)) {
            const secondsLeft = Number.isFinite(saved.secondsLeft) && saved.secondsLeft >= 0
                ? saved.secondsLeft
                : settings[mode] * 60;
            return { mode, secondsLeft, isRunning: false, endTime: null, completed };
        }

        const now = Date.now();
        let endTime = saved.endTime;
        let isRunning = true;

        for (let i = 0; i < 50 && endTime <= now; i++) {
            if (mode === "pomodoro") {
                completed += 1;
                mode = completed % settings.longBreakInterval === 0 ? "longBreak" : "shortBreak";
            } else {
                mode = "pomodoro";
            }

            const autoStartEnabled = mode === "pomodoro"
                ? settings.autoStartPomodoros
                : settings.autoStartBreaks;

            if (!autoStartEnabled) {
                isRunning = false;
                endTime = null;
                break;
            }
            endTime += settings[mode] * 60 * 1000;
        }

        if (!isRunning || endTime === null || endTime <= now) {
            return { mode, secondsLeft: settings[mode] * 60, isRunning: false, endTime: null, completed };
        }

        const secondsLeft = Math.max(0, Math.ceil((endTime - now) / 1000));
        return { mode, secondsLeft, isRunning: true, endTime, completed };
    } catch {
        return fallback;
    }
}

function formatTime(totalSeconds) {
    const min = String(Math.floor(totalSeconds / 60)).padStart(2, "0");
    const sec = String(totalSeconds % 60).padStart(2, "0");
    return `${min}:${sec}`;
}



function PomodoroPage({ compact = false }) {

    const [initial] = useState(() => {
        const loadedSettings = loadSettings();
        return {
            settings: loadedSettings,
            timer: loadTimerState(loadedSettings),
        };
    });

    const [settings, setSettings] = useState(initial.settings);
    const [mode, setMode] = useState(initial.timer.mode);
    const [secondsLeft, setSecondsLeft] = useState(initial.timer.secondsLeft);
    const [isRunning, setIsRunning] = useState(initial.timer.isRunning);
    const [completed, setCompleted] = useState(initial.timer.completed);

    const [showSettings, setShowSettings] = useState(false);
    const [draft, setDraft] = useState(initial.settings);

    const endTimeRef = useRef(initial.timer.endTime);


    useEffect(() => {
        localStorage.setItem(STATE_STORAGE_KEY, JSON.stringify({
            mode,
            secondsLeft,
            isRunning,
            endTime: endTimeRef.current,
            completed,
        }));
    }, [mode, secondsLeft, isRunning, completed]);


    const finishPhase = useCallback(() => {
        let nextMode = "pomodoro";
        if (mode === "pomodoro") {
            const nextCount = completed + 1;
            setCompleted(nextCount);
            nextMode = nextCount % settings.longBreakInterval === 0 ? "longBreak" : "shortBreak";
        }

        const nextSeconds = settings[nextMode] * 60;
        const autoStartEnabled = nextMode === "pomodoro"
            ? settings.autoStartPomodoros
            : settings.autoStartBreaks;

        setMode(nextMode);
        setSecondsLeft(nextSeconds);

        if (isRunning && autoStartEnabled) {
            endTimeRef.current = Date.now() + nextSeconds * 1000;
            setIsRunning(true);
        } else {
            endTimeRef.current = null;
            setIsRunning(false);
        }
    }, [mode, completed, settings, isRunning]);


    useEffect(() => {
        if (!isRunning) return;

        const id = setInterval(() => {
            const remaining = Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000));
            setSecondsLeft(remaining);

            if (remaining <= 0) {
                finishPhase();
            }
        }, 250);

        return () => clearInterval(id);
    }, [isRunning, finishPhase]);


    function toggleTimer() {
        if (isRunning) {
            setSecondsLeft(Math.max(0, Math.ceil((endTimeRef.current - Date.now()) / 1000)));
            endTimeRef.current = null;
            setIsRunning(false);
        } else {
            endTimeRef.current = Date.now() + secondsLeft * 1000;
            setIsRunning(true);
        }
    }

    function resetTimer() {
        endTimeRef.current = null;
        setIsRunning(false);
        setSecondsLeft(settings[mode] * 60);
    }

    function changeMode(nextMode) {
        endTimeRef.current = null;
        setIsRunning(false);
        setMode(nextMode);
        setSecondsLeft(settings[nextMode] * 60);
    }

    function openSettings() {
        setDraft(settings);
        setShowSettings(true);
    }

    function saveSettings(event) {
        event.preventDefault();

        const next = {
            pomodoro: Math.min(180, Math.max(1, parseInt(draft.pomodoro, 10) || 25)),
            shortBreak: Math.min(180, Math.max(1, parseInt(draft.shortBreak, 10) || 5)),
            longBreak: Math.min(180, Math.max(1, parseInt(draft.longBreak, 10) || 15)),
            longBreakInterval: Math.min(12, Math.max(1, parseInt(draft.longBreakInterval, 10) || 4)),
            autoStartBreaks: Boolean(draft.autoStartBreaks),
            autoStartPomodoros: Boolean(draft.autoStartPomodoros),
        };

        setSettings(next);
        localStorage.setItem(STORAGE_KEY, JSON.stringify(next));

        if (!isRunning) {
            setSecondsLeft(next[mode] * 60);
        }
        setShowSettings(false);
    }


    const timerCore = (
        <>
            <div className="pomo-tabs">
                <button
                    type="button"
                    className={mode === "pomodoro" ? "pomo-tab active" : "pomo-tab"}
                    onClick={() => changeMode("pomodoro")}
                >
                    Pomodoro
                </button>
                <button
                    type="button"
                    className={mode === "shortBreak" ? "pomo-tab active" : "pomo-tab"}
                    onClick={() => changeMode("shortBreak")}
                >
                    Pausa breve
                </button>
                <button
                    type="button"
                    className={mode === "longBreak" ? "pomo-tab active" : "pomo-tab"}
                    onClick={() => changeMode("longBreak")}
                >
                    Pausa lunga
                </button>
            </div>

            <div className="pomo-time">{formatTime(secondsLeft)}</div>

            <div className="pomo-controls">
                <button type="button" className="btn-pomo-sub" onClick={resetTimer}>
                    Reset
                </button>
                <button type="button" className="btn-pomo-main" onClick={toggleTimer}>
                    {isRunning ? "Pausa" : "Avvia"}
                </button>
                <button type="button" className="btn-pomo-sub" onClick={finishPhase}>
                    Salta
                </button>
            </div>
        </>
    );

    if (compact) {
        return <div className={`pomodoro-compact mode-${mode}`}>{timerCore}</div>;
    }

    return (
        <div className={`pomodoro-page mode-${mode}`}>
            <div className="pomodoro-container">

                <div className="pomodoro-topbar">
                    <span className="pomodoro-cycle">Sessione #{completed + 1}</span>
                    <button
                        type="button"
                        className="btn-pomo-settings"
                        onClick={openSettings}
                    >
                        Impostazioni
                    </button>
                </div>

                <div className="pomodoro-card">
                    {timerCore}
                </div>

            </div>

            {showSettings && (
                <div className="pomo-modal-backdrop" onClick={() => setShowSettings(false)}>
                    <form className="pomo-modal" onClick={e => e.stopPropagation()} onSubmit={saveSettings}>
                        <h2>Impostazioni</h2>

                        <div className="pomo-grid">
                            <label>
                                <span>Pomodoro (min)</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="180"
                                    value={draft.pomodoro}
                                    onChange={e => setDraft({ ...draft, pomodoro: e.target.value })}
                                />
                            </label>
                            <label>
                                <span>Pausa breve</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="180"
                                    value={draft.shortBreak}
                                    onChange={e => setDraft({ ...draft, shortBreak: e.target.value })}
                                />
                            </label>
                            <label>
                                <span>Pausa lunga</span>
                                <input
                                    type="number"
                                    min="1"
                                    max="180"
                                    value={draft.longBreak}
                                    onChange={e => setDraft({ ...draft, longBreak: e.target.value })}
                                />
                            </label>
                        </div>

                        <label className="pomo-row">
                            <span>Pomodori prima della pausa lunga</span>
                            <input
                                type="number"
                                min="1"
                                max="12"
                                value={draft.longBreakInterval}
                                onChange={e => setDraft({ ...draft, longBreakInterval: e.target.value })}
                            />
                        </label>

                        <label className="pomo-row">
                            <span>Avvio automatico delle pause</span>
                            <input
                                type="checkbox"
                                checked={draft.autoStartBreaks}
                                onChange={e => setDraft({ ...draft, autoStartBreaks: e.target.checked })}
                            />
                        </label>

                        <label className="pomo-row">
                            <span>Avvio automatico dei pomodori</span>
                            <input
                                type="checkbox"
                                checked={draft.autoStartPomodoros}
                                onChange={e => setDraft({ ...draft, autoStartPomodoros: e.target.checked })}
                            />
                        </label>

                        <div className="pomo-modal-actions">
                            <button type="button" className="btn-pomo-sub" onClick={() => setShowSettings(false)}>
                                Annulla
                            </button>
                            <button type="submit" className="btn-pomo-save">
                                Salva
                            </button>
                        </div>
                    </form>
                </div>
            )}
        </div>
    );
}

export default PomodoroPage;
