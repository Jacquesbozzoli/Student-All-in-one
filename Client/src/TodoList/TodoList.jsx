import { useState, useEffect } from 'react';
import './TodoList.css';
import {getTodos, addTask, addSection, removeSection, removeTask} from './TodoAPI';


function TodoList() {

    const [sections, setSections] = useState([]);
    const [sectionTitle, setSectionTitle] = useState("");
    const [taskText, setTaskText] = useState("");
    const [taskPriority, setTaskPriority] = useState(1);
    const [editIndex, setEditIndex] = useState({}); 
    const [editTask, setEditTask] = useState("");
    const [editPriority, setEditPriority] = useState(1);
    const [activeSectionForm, setActiveSectionForm] = useState(null);



    useEffect(() => {
        
        getTodos()
        .then(data => {
            if (data) {
                setSections(data)
            } 
        })
        
    }, [])


    function handleAddSection() {
        if (!sectionTitle.trim()) {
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


    function handleRemoveSection(sectionId) {
        removeSection(sectionId)
        .then(ok => {
            if (ok) {
                setSections(s => s.filter(s => s.id !== sectionId));
            }
        });
    }


    function handleAddTask(section_index) {
    if (!taskText.trim()) {
        return;  
    }

    addTask(sections[section_index].id, taskText, Number(taskPriority))
    .then(savedTask => {
        if (savedTask) {
            setSections(prevSections => prevSections.map((section, index) => {

                if (index !== section_index) {
                    return section;
                }
            
                const updatedTasks = [...section.tasks, savedTask]
                updatedTasks.sort( (a, b) => b.taskPriority - a.taskPriority );

                return { ...section, tasks: updatedTasks };
            })
            );

            setTaskText("");
            setTaskPriority(1);
            setActiveSectionForm(null);     
        }    
    })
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


    function startEditing(section_index, task, index) {
        setEditIndex({ section_index, index });
        setEditTask(task.taskText);
        setEditPriority(task.taskPriority);
    }


    function saveEdit() {
        const targetTask = sections[editIndex.section_index].tasks[editIndex.index];
        targetTask.taskText = editTask;
        targetTask.taskPriority = Number(editPriority);

        setSections(s => [...s]);
        setEditIndex({});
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


    return (
        <div className="advanced-todo-board">

            <h1> My To-do List</h1>

            {/* 1. Lista delle sezioni (Sviluppo orizzontale) */}
            <div className="sections-container">
                {sections.map((section, section_index) => (
                    <div key={section.id} className="todo-section">
                        
                        {/* Intestazione della sezione */}
                        <div className="section-header">
                            <h3>{section.sectionTitle}</h3>
                            <button onClick={() => handleRemoveSection(section.id)}>
                                Delete Section
                            </button>
                        </div>

                        {/* 2. Lista dei task della sezione */}
                        <div className="task-list">
                            {section.tasks.map((task, index) => (
                                <div key={task.id} className="task-card">
                                    
                                    {editIndex.section_index === section_index && editIndex.index === index ? (
                                        
                                        /* Modalità Modifica: Testo + Priorità */
                                        <div className="task-edit">
                                            <input 
                                                type="text" 
                                                value={editTask} 
                                                onChange={handleEditTaskChange} 
                                            />
                                            <select value={editPriority} onChange={handleEditPriorityChange}>
                                                <option value={1}>Priorità: Bassa</option>
                                                <option value={2}>Priorità: Media</option>
                                                <option value={3}>Priorità: Alta</option>
                                            </select>
                                            <button onClick={saveEdit}>Salva</button>
                                            <button onClick={() => setEditIndex({})}>Annulla</button>
                                        </div>

                                    ) : (

                                        /* Modalità Lettura: Pallino + Testo + Modifica/Elimina */
                                        <div className="task-view">
                                            <span className={`priority-dot priority-${task.taskPriority}`}
                                                onClick={() => handleRemoveTask(section.id, task.id)}></span>
                                            <span onClick={() => startEditing(section_index, task, index)}>{task.taskText}</span>
                                        </div>

                                    )}

                                </div>
                            ))}
                        </div>

                        {/* 3. Form "Add task" a scomparsa */}
                        {activeSectionForm === section_index ? (
                            <div className="add-task-form">
                                <input 
                                    type="text" 
                                    placeholder="Nuova task..." 
                                    value={taskText} 
                                    onChange={handleTaskTextChange} 
                                />
                                <select value={taskPriority} onChange={handleTaskPriorityChange}>
                                    <option value={1}>Priorità: Bassa</option>
                                    <option value={2}>Priorità: Media</option>
                                    <option value={3}>Priorità: Alta</option>
                                </select>
                                <button onClick={() => handleAddTask(section_index)}>
                                    Conferma
                                </button>
                                <button onClick={() => setActiveSectionForm(null)}>
                                    Annulla
                                </button>
                            </div>
                        ) : (
                            <button 
                                className="add-task-trigger" 
                                onClick={() => setActiveSectionForm(section_index)}
                            >
                                Add task
                            </button>
                        )}

                    </div>
                ))}

                {/* 4. Creazione di una nuova sezione (affiancata alle colonne) */}
                <div className="create-section">
                    <input 
                        type="text" 
                        placeholder="Section..." 
                        value={sectionTitle} 
                        onChange={handleSectionTitleChange} 
                    />
                    <button onClick={handleAddSection}>+ Add section</button>
                </div>
            </div>

        </div>
    );
}

export default TodoList;