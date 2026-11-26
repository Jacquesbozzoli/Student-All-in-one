import { useState } from 'react';
import { optimizeSessions } from './CalendarAPI';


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

function formatDistanceLabel(option) {
    if (option.examCount < 2) {
        return "1 solo esame";
    }
    return `Media: ${option.avgDistance} gg`;
}


function SessionOptimizerHeader({ selectedOptionNumber, onSelectOption }) {

    const [finishEarly, setFinishEarly] = useState(0.5);
    const [maxDistance, setMaxDistance] = useState(0.5);
    const [hardExamsPriority, setHardExamsPriority] = useState(0.5);

    const [options, setOptions] = useState([]);
    const [isLoading, setIsLoading] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");


    function handleCalculate() {
    setIsLoading(true);
    setErrorMessage("");

    optimizeSessions(finishEarly, maxDistance, hardExamsPriority)
        .then(options => {
            setIsLoading(false);

            if (!options) {
                setErrorMessage("Errore nel calcolo delle combinazioni.");
                return;
            }

            setOptions(options);

            if (options.length > 0) {
                onSelectOption(options[0]);
            } else {
                setErrorMessage("Nessuna combinazione valida trovata.");
            }
        });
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

            {/* 2. Lato Destro: Le 3 Scelte di Disposizione */}
            <div className="optimizer-results">
                <span className="optimizer-section-label">Combinazioni consigliate</span>

                {options.length === 0 ? (
                    <div className="optimizer-placeholder">
                        Imposta i pesi di ottimizzazione e clicca su &ldquo;Calcola combinazioni&rdquo; per visualizzare le 3 migliori proposte sul calendario.
                    </div>
                ) : (
                    <div className="optimizer-options-grid">
                        {options.map(option => (
                            <button
                                key={option.optionNumber}
                                type="button"
                                className={getOptionCardClass(selectedOptionNumber === option.optionNumber)}
                                onClick={() => onSelectOption(option)}
                            >
                                <div className="option-card-top">
                                    <span className="option-title">Opzione {option.optionNumber}</span>
                                    <span className="option-score">{option.score}%</span>
                                </div>
                                <div className="option-card-details">
                                    <span>Fine: {option.endDate}</span>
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

export default SessionOptimizerHeader;
