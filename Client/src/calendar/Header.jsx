import { useState, useEffect } from 'react';
import {
    optimizeSessions,
    getSelectedOption,
    saveSelectedOption,
} from './CalendarAPI';
import { syncOptionToGoogle } from '../googleCalendar/GCalAPI';


function getSliderStyle(value) {
    const percent = Math.round(Number(value) * 100);
    return {
        background: `linear-gradient(90deg, #38bdf8 0%, #3b82f6 ${percent}%, #333333 ${percent}%, #333333 100%)`,
    };
}

function getOptionCardClass(isActive) {
    if (isActive) {
        return "optimizer-option-card active";
    }
    return "optimizer-option-card";
}

function getCalculateButtonText(isLoading) {
    if (isLoading) {
        return "Calcolo in corso...";
    }
    return "Calcola combinazioni";
}

function getExportButtonText(isSyncing) {
    if (isSyncing) {
        return "Esportazione...";
    }
    return "Esporta su Google Calendar";
}

function formatDistanceLabel(option) {
    if (option.examCount < 2) {
        return "1 solo esame";
    }
    return `Media: ${option.avgDistance} gg`;
}

function formatItalianDate(dateStr) {
    if (!dateStr) return "";
    const [year, month, day] = dateStr.split("-");
    return `${day}/${month}/${year}`;
}

function getPlaceholderText(hasSavedOption) {
    if (hasSavedOption) {
        return "Combinazione salvata caricata sul calendario. Clicca su \"Calcola combinazioni\" per ricalcolare le 3 proposte.";
    }
    return "Imposta i pesi di ottimizzazione e clicca su \"Calcola combinazioni\" per visualizzare le 3 migliori proposte sul calendario.";
}


function Header({ selectedOption, onSelectOption }) {

    const [finishEarly, setFinishEarly] = useState(0.5);
    const [maxDistance, setMaxDistance] = useState(0.5);
    const [hardExamsPriority, setHardExamsPriority] = useState(0.5);

    const [options, setOptions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");

    const [isSyncing, setIsSyncing] = useState(false);
    const [syncMessage, setSyncMessage] = useState("");
    const [syncIsError, setSyncIsError] = useState(false);


    useEffect(() => {
        getSelectedOption()
        .then(savedOption => {
            if (savedOption) {
                setFinishEarly(savedOption.finishEarly);
                setMaxDistance(savedOption.maxDistance);
                setHardExamsPriority(savedOption.hardExamsPriority);
                onSelectOption(savedOption);
            }
        });
    }, []);


    function handleChooseOption(option) {
        setSyncMessage("");
        onSelectOption(option);
        saveSelectedOption(
            finishEarly,
            maxDistance,
            hardExamsPriority,
            option.sessions
        );
    }


    function handleCalculate() {
        setIsLoading(true);
        setErrorMessage("");
        setSyncMessage("");

        optimizeSessions(finishEarly, maxDistance, hardExamsPriority)
        .then(calculatedOptions => {
            setIsLoading(false);

            if (!calculatedOptions) {
                setErrorMessage("Errore nel calcolo delle combinazioni.");
                return;
            }

            setOptions(calculatedOptions);

            if (calculatedOptions.length > 0) {
                handleChooseOption(calculatedOptions[0]);
            } else {
                setErrorMessage("Nessuna combinazione valida trovata.");
            }
        });
    }

    function handleExportToGoogle() {
        setIsSyncing(true);
        setSyncMessage("");
        setSyncIsError(false);

        syncOptionToGoogle()
        .then(response => {
            setIsSyncing(false);

            if (response.error) {
                setSyncIsError(true);
                setSyncMessage(response.error);
                return;
            }

            const { created, updated = 0, deleted = 0, total } = response.result;
            const parts = [`${created} nuovi`];
            if (updated > 0) parts.push(`${updated} aggiornati`);
            if (deleted > 0) parts.push(`${deleted} rimossi`);
            setSyncIsError(false);
            setSyncMessage(`Esportazione completata (${parts.join(", ")} su ${total} appelli).`);
        });
    }


    let selectedOptionNumber = null;
    if (selectedOption && selectedOption.optionNumber) {
        selectedOptionNumber = selectedOption.optionNumber;
    }

    let syncStatusClass = "optimizer-sync-ok";
    if (syncIsError) {
        syncStatusClass = "optimizer-error";
    }


    return (
        <header className="optimizer-header">

            {/* 1. Lato Sinistro: Controlli e Pesi */}
            <div className="optimizer-controls">
                <div className="optimizer-sliders">

                    <div className="slider-group">
                        <div className="slider-label-row">
                            <label htmlFor="slider-finish-early">Finire prima la sessione</label>
                            <span className="slider-value">{Number(finishEarly).toFixed(2)}</span>
                        </div>
                        <input
                            id="slider-finish-early"
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={finishEarly}
                            style={getSliderStyle(finishEarly)}
                            onChange={e => setFinishEarly(e.target.value)}
                        />
                    </div>

                    <div className="slider-group">
                        <div className="slider-label-row">
                            <label htmlFor="slider-max-distance">Massima distanza tra esami</label>
                            <span className="slider-value">{Number(maxDistance).toFixed(2)}</span>
                        </div>
                        <input
                            id="slider-max-distance"
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={maxDistance}
                            style={getSliderStyle(maxDistance)}
                            onChange={e => setMaxDistance(e.target.value)}
                        />
                    </div>

                    <div className="slider-group">
                        <div className="slider-label-row">
                            <div>
                                <label htmlFor="slider-hard-priority">Priorità esami difficili</label>
                                <p className="slider-subtitle">
                                    Lascia più spazio prima degli esami con più CFU (es. 9 o 12 CFU)
                                </p>
                            </div>
                            <span className="slider-value">{Number(hardExamsPriority).toFixed(2)}</span>
                        </div>
                        <input
                            id="slider-hard-priority"
                            type="range"
                            min="0"
                            max="1"
                            step="0.05"
                            value={hardExamsPriority}
                            style={getSliderStyle(hardExamsPriority)}
                            onChange={e => setHardExamsPriority(e.target.value)}
                        />
                    </div>

                </div>

                <div className="optimizer-action-row">
                    <button
                        className="btn-calculate"
                        disabled={isLoading}
                        onClick={handleCalculate}
                    >
                        {getCalculateButtonText(isLoading)}
                    </button>

                    {errorMessage && (
                        <span className="optimizer-error">{errorMessage}</span>
                    )}
                </div>
            </div>

            {/* 2. Lato Destro: Le 3 Scelte di Disposizione + Esportazione */}
            <div className="optimizer-results">
                <div className="optimizer-results-top">
                    <span className="optimizer-section-label">Combinazioni consigliate</span>

                    {selectedOption && (
                        <button
                            type="button"
                            className="btn-export-gcal"
                            disabled={isSyncing}
                            onClick={handleExportToGoogle}
                        >
                            {getExportButtonText(isSyncing)}
                        </button>
                    )}
                </div>

                {syncMessage && (
                    <span className={syncStatusClass}>{syncMessage}</span>
                )}

                {options.length === 0 ? (
                    <div className="optimizer-placeholder">
                        {getPlaceholderText(Boolean(selectedOption))}
                    </div>
                ) : (
                    <div className="optimizer-options-grid">
                        {options.map(option => (
                            <button
                                key={option.optionNumber}
                                type="button"
                                className={getOptionCardClass(selectedOptionNumber === option.optionNumber)}
                                onClick={() => handleChooseOption(option)}
                            >
                                <div className="option-card-top">
                                    <span className="option-title">Opzione {option.optionNumber}</span>
                                    <span className="option-score">{option.score}%</span>
                                </div>
                                <div className="option-card-details">
                                    <span>Fine: {formatItalianDate(option.endDate)}</span>
                                    <span>{formatDistanceLabel(option)}</span>
                                    <span>{option.examCount} esami</span>
                                </div>
                            </button>
                        ))}
                    </div>
                )}
            </div>

        </header>
    );
}

export default Header;
