
function getTodos() {

    return(fetch("http://localhost:5000/api/todos/gettodos")

    .then(response => {
        if (!response.ok) {
            throw new Error("Error in todos loading")
        }
        return response.json()
    })
    
    .then(todos => {
        return todos   
    })
    
    .catch(error => {
        console.error('Errore:', error);
    })
    )
}

function addTask(sectionId, taskText, taskPriority) {

    const new_task = {
        sectionId: sectionId,
        taskText: taskText,
        taskPriority: taskPriority 
    }
    
    return (
        fetch("http://localhost:5000/api/todos/addtodo", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(new_task)
        })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return response.json();
        })
        .then(savedTask => {
            return savedTask 
        })
        .catch(error => {
            console.error('Failed to add the new task', error);
        })
    )
}

function addSection(sectionTitle) {
    
    const new_section = {
        sectionTitle: sectionTitle,
    }

    return (
        fetch("http://localhost:5000/api/todos/addsection", {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(new_section)
        })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return response.json();
        })
        .then(savedSection => {
            return savedSection
        })
        .catch(error => {
            console.error('Failed to add the new section', error);
        })
    )
}


function removeSection(section_id) {

    return (
        fetch(`http://localhost:5000/api/todos/deletesection/${section_id}`, { method: 'DELETE' })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return true
        })
        .catch(error => {
            console.error('Failed to remove the section', error);
            return false
        })
    )
    
}

function removeTask(task_id) {

    return (
        fetch(`http://localhost:5000/api/todos/deletetask/${task_id}`, { method: 'DELETE' })
        .then(response => {
            if (!response.ok) {
                throw new Error("Errore nella risposta del server");
            }
            return true
        })
        .catch(error => {
            console.error('Failed to remove the task', error);
            return false
        })
    )
    
}




export { getTodos, addTask, addSection, removeSection, removeTask }