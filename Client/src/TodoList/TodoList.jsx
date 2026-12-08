import { useState, useEffect, useRef } from 'react';
import './TodoList.css';
import {getTodos, addTask, addSection, editSection as editSectionAPI, removeSection, removeTask, editTask as editTaskAPI} from './TodoAPI';


function TodoList({ compact = false }) {

    const [sections, setSections] = useState([]);
    const [sectionTitle, setSectionTitle] = useState("");
    const [taskText, setTaskText] = useState("");
    const [taskPriority, setTaskPriority] = useState(1);
    const [editingTaskId, setEditingTaskId] = useState(null);
    const [editTask, setEditTask] = useState("");
    const [editPriority, setEditPriority] = useState(1);
    const [activeSectionId, setActiveSectionId] = useState(null);
    const [editingSectionId, setEditingSectionId] = useState(null);
    const [editSectionTitle, setEditSectionTitle] = useState("");
    const sectionInputRef = useRef(null);



    useEffect(() => {
        
        getTodos()
        .then(data => {
            if (data) {
                setSections(data)
            } 
        })
        
    }, [])



    function handleAddSection(event) {
        event.preventDefault();
        if (!sectionTitle.trim()) {
            sectionInputRef.current?.focus();
            return;
        }
        addSection(sectionTitle)
        .then(savedSection => {
            if (savedSection) {
                setSections(s => [...s, savedSection]);
                setSectionTitle("");
            }
        })
    }

    function startEditingSection(section) {
        setEditingSectionId(section.id);
        setEditSectionTitle(section.sectionTitle);
    }

    function saveEditSection(sectionId) {
        if (!editSectionTitle.trim()) {
            return;
        }

        editSectionAPI(sectionId, editSectionTitle.trim())
        .then(savedSection => {
            if (savedSection) {
                setSections(prevSections =>
                    prevSections.map(s => (s.id === savedSection.id ? savedSection : s))
                );
                setEditingSectionId(null);
            }
        });
    }

    function handleRemoveSection(sectionId) {
        removeSection(sectionId)
        .then(ok => {
            if (ok) {
                setSections(s1 => s1.filter(s2 => s2.id !== sectionId));
            }
        });
    }


    function handleAddTask(sectionId) {
        if (!taskText.trim()) {
            return;
        }

        addTask(sectionId, taskText, Number(taskPriority))
        .then(savedTask => {
            if (savedTask) {
                setSections(prevSections => prevSections.map(section => {
                    if (section.id !== sectionId) {
                        return section;
                    }
                    const updatedTasks = [...section.tasks, savedTask];
                    updatedTasks.sort((a, b) => b.taskPriority - a.taskPriority);
                    return { ...section, tasks: updatedTasks };
                }));

                setTaskText("");
                setTaskPriority(1);
                setActiveSectionId(null);
            }
        });
    }

    function handleRemoveTask(sectionId, taskId) {
        removeTask(taskId)
            .then(response => {
                if (response) {
                    setSections(prevSections =>
                        prevSections.map(section => {
                            if (section.id !== sectionId) {
                                return section;
                            }
                            const updatedTasks = section.tasks.filter(t => t.id !== taskId);
                            return { ...section, tasks: updatedTasks };
                        })
                    );
                }
            });
    }

    function startEditing(task) {
        setEditingTaskId(task.id);
        setEditTask(task.taskText);
        setEditPriority(task.taskPriority);
    }

    function saveEdit(taskId) {


        if (!editTask.trim()) {
            return;  
        }

        editTaskAPI(taskId, editTask, Number(editPriority))
        .then(savedTask => {
            if (savedTask) {
                setSections(prevSections => prevSections.map(section => {

                    if (section.id !== savedTask.sectionId) {
                        return section;
                    }
                    
                    const updatedTasks = section.tasks
                    .map(t => {
                        if (t.id === savedTask.id) {
                            return savedTask
                        }
                        return t
                    })
                    .sort( (a, b) => b.taskPriority - a.taskPriority );

                    return { ...section, tasks: updatedTasks };
                })
                );

                setEditingTaskId(null);    
            }    
        })        
    }


    function handleEditTaskChange(event) {
        setEditTask(event.target.value);
    }


    function handleEditPriorityChange(event) {
        setEditPriority(event.target.value);
    }


    function handleTaskTextChange(event) {
        setTaskText(event.target.value);
    }


    function handleTaskPriorityChange(event) {
        setTaskPriority(event.target.value);
    }


    function handleSectionTitleChange(event) {
        setSectionTitle(event.target.value);
    }


    if (compact) {
        const activeSections = sections.filter(section => section.tasks.length > 0);

        if (activeSections.length === 0) {
            return <p className="todo-compact-empty">Nessun task in sospeso.</p>;
        }

        return (
            <div className="todo-compact-grid">
                {activeSections.map(section => (
                    <div key={section.id} className="todo-compact-section">
                        <div className="section-header">
                            <h3>
                                {section.sectionTitle}
                                <span className="task-count">{section.tasks.length}</span>
                            </h3>
                        </div>

                        <div className="task-list">
                            {section.tasks.slice(0, 3).map(task => (
                                <div key={task.id} className="task-card">
                                    <div className="task-view">
                                        <span
                                            className={`priority-dot priority-${task.taskPriority}`}
                                            onClick={() => handleRemoveTask(section.id, task.id)}
                                        ></span>
                                        <span>{task.taskText}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>
                ))}
            </div>
        );
    }

    return (
        <div className="advanced-todo-board">

            <h1>La mia To-Do List</h1>

            {/* 1. Lista delle sezioni (Sviluppo orizzontale) */}
            <div className="sections-container">
                {sections.map(section => (
                    <div key={section.id} className="todo-section">
                        
                        {/* Intestazione della sezione */}
                        <div className="section-header">
                            {editingSectionId === section.id ? (
                                <form
                                    className="section-edit"
                                    onSubmit={e => {
                                        e.preventDefault();
                                        saveEditSection(section.id);
                                    }}
                                >
                                    <input
                                        type="text"
                                        value={editSectionTitle}
                                        onChange={e => setEditSectionTitle(e.target.value)}
                                        autoFocus
                                    />
                                    <button type="submit">Salva</button>
                                    <button type="button" onClick={() => setEditingSectionId(null)}>
                                        Annulla
                                    </button>
                                </form>
                            ) : (
                                <>
                                    <h3 onClick={() => startEditingSection(section)}>
                                        {section.sectionTitle}
                                        <span className="task-count">{section.tasks.length}</span>
                                    </h3>
                                    <button type="button" onClick={() => handleRemoveSection(section.id)}>
                                        Elimina sezione
                                    </button>
                                </>
                            )}
                        </div>

                        {/* 2. Lista dei task della sezione */}
                        <div className="task-list">
                            {section.tasks.map(task => (
                                <div key={task.id} className="task-card">
                                    
                                    {editingTaskId === task.id ? (
                                        
                                        /* Modalità Modifica: Testo + Priorità */
                                        <form
                                            className="task-edit"
                                            onSubmit={e => {
                                                e.preventDefault();
                                                saveEdit(task.id);
                                            }}
                                        >
                                            <input 
                                                type="text" 
                                                value={editTask} 
                                                onChange={handleEditTaskChange} 
                                                autoFocus
                                            />
                                            <select value={editPriority} onChange={handleEditPriorityChange}>
                                                <option value={1}>Priorità: Bassa</option>
                                                <option value={2}>Priorità: Media</option>
                                                <option value={3}>Priorità: Alta</option>
                                            </select>
                                            <button type="submit">Salva</button>
                                            <button type="button" onClick={() => setEditingTaskId(null)}>Annulla</button>
                                        </form>

                                    ) : (

                                        /* Modalità Lettura: Pallino + Testo + Modifica/Elimina */
                                        <div className="task-view">
                                            <span
                                                className={`priority-dot priority-${task.taskPriority}`}
                                                onClick={() => handleRemoveTask(section.id, task.id)}
                                            ></span>
                                            <span onClick={() => startEditing(task)}>{task.taskText}</span>
                                        </div>

                                    )}

                                </div>
                            ))}
                        </div>

                        {/* 3. Form "Aggiungi task" a scomparsa */}
                        {activeSectionId === section.id ? (
                            <form
                                className="add-task-form"
                                onSubmit={e => {
                                    e.preventDefault();
                                    handleAddTask(section.id);
                                }}
                            >
                                <input 
                                    type="text" 
                                    placeholder="Nuova task..." 
                                    value={taskText} 
                                    onChange={handleTaskTextChange} 
                                    autoFocus
                                />
                                <select value={taskPriority} onChange={handleTaskPriorityChange}>
                                    <option value={1}>Priorità: Bassa</option>
                                    <option value={2}>Priorità: Media</option>
                                    <option value={3}>Priorità: Alta</option>
                                </select>
                                <button type="submit">
                                    Conferma
                                </button>
                                <button type="button" onClick={() => setActiveSectionId(null)}>
                                    Annulla
                                </button>
                            </form>
                        ) : (
                            <button 
                                type="button"
                                className="add-task-trigger" 
                                onClick={() => setActiveSectionId(section.id)}
                            >
                                Aggiungi task
                            </button>
                        )}

                    </div>
                ))}

                {/* 4. Creazione di una nuova sezione (affiancata alle colonne) */}
                <form className="create-section" onSubmit={handleAddSection}>
                    <input 
                        ref={sectionInputRef}
                        type="text" 
                        placeholder="Nuova sezione..." 
                        value={sectionTitle} 
                        onChange={handleSectionTitleChange} 
                    />
                    <button type="submit">+ Aggiungi sezione</button>
                </form>
            </div>

        </div>
    );
}

export default TodoList;
