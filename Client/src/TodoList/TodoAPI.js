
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


function removeSection(sectionId) {

    return (
        fetch(`http://localhost:5000/api/todos/deletesection/${sectionId}`, { method: 'DELETE' })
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

function removeTask(taskId) {

    return (
        fetch(`http://localhost:5000/api/todos/deletetask/${taskId}`, { method: 'DELETE' })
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

function editTask(taskId, taskText, taskPriority) {
    
    const new_task = {
        taskText: taskText,
        taskPriority: taskPriority 
    }
    
    return (
        fetch(`http://localhost:5000/api/todos/edittask/${taskId}`, {
            method: 'PUT',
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
            console.error('Failed to edit the task', error);
        })
    )
}



export { getTodos, addTask, addSection, removeSection, removeTask, editTask }