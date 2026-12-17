
// Load saved assignments
let tasks = JSON.parse(localStorage.getItem("studySyncTasks")) || [];
let editingId = null;
let currentDate = new Date();

// Navigation
function showPage(pageId, button) {
    document.querySelectorAll(".page").forEach(page => {
        page.hidden = true;
    });

    document.getElementById(pageId).hidden = false;

    document.querySelectorAll(".nav-btn").forEach(btn => {
        btn.classList.remove("active");
    });

    button.classList.add("active");

    if (pageId === "calendar") {
        renderCalendar();
    }
}

// Save assignments
function saveTasks() {
    localStorage.setItem("studySyncTasks", JSON.stringify(tasks));
    updateDashboard();
    renderTasks();
    renderCalendar();
}

// Prevent HTML injection
function escapeHTML(value) {
    const element = document.createElement("div");
    element.textContent = value;
    return element.innerHTML;
}

// Add or update an assignment
document.getElementById("taskForm").addEventListener("submit", function(event) {
    event.preventDefault();

    const name = document.getElementById("taskName").value.trim();
    const course = document.getElementById("courseName").value.trim();
    const date = document.getElementById("dueDate").value;
    const priority = document.getElementById("priority").value;

    if (!name || !course || !date) {
        showFeedback("Please complete all required fields.");
        return;
    }

    if (editingId !== null) {
        const task = tasks.find(task => task.id === editingId);

        task.name = name;
        task.course = course;
        task.date = date;
        task.priority = priority;

        editingId = null;

        document.getElementById("submitBtn").textContent = "Add Assignment";

        showFeedback("Assignment updated successfully!");
    } else {
        const newTask = {
            id: Date.now(),
            name: name,
            course: course,
            date: date,
            priority: priority,
            completed: false
        };

        tasks.push(newTask);

        showFeedback("Assignment added successfully!");
    }

    this.reset();
    saveTasks();
});

// Display feedback
function showFeedback(message) {
    const feedback = document.getElementById("feedback");
    feedback.textContent = message;

    setTimeout(() => {
        feedback.textContent = "";
    }, 3000);
}

// Display assignments

// Display assignments
function renderTasks() {
    const taskList = document.getElementById("taskList");
    const filter = document.getElementById("taskFilter").value;
    const search = document.getElementById("taskSearch").value.toLowerCase().trim();
    const sort = document.getElementById("taskSort").value;

    let filteredTasks = [...tasks];

    // Filter by completion status
    if (filter === "pending") {
        filteredTasks = filteredTasks.filter(task => !task.completed);
    }

    if (filter === "completed") {
        filteredTasks = filteredTasks.filter(task => task.completed);
    }

    // Search by assignment or course
    filteredTasks = filteredTasks.filter(task =>
        task.name.toLowerCase().includes(search) ||
        task.course.toLowerCase().includes(search)
    );

    // Sort assignments
    if (sort === "date") {
        filteredTasks.sort((a, b) => a.date.localeCompare(b.date));
    }

    if (sort === "priority") {
        const priorities = {
            High: 3,
            Medium: 2,
            Low: 1
        };

        filteredTasks.sort((a, b) =>
            priorities[b.priority] - priorities[a.priority]
        );
    }

    if (sort === "name") {
        filteredTasks.sort((a, b) => a.name.localeCompare(b.name));
    }

    taskList.innerHTML = "";

    if (filteredTasks.length === 0) {
        taskList.innerHTML =
            '<p class="empty-message">No assignments found.</p>';
        return;
    }

    filteredTasks.forEach(task => {
        const status = getDeadlineStatus(task);
        const overdue = status.includes("overdue");

        taskList.innerHTML += `
            <div class="task-item
                ${task.completed ? "completed" : ""}
                ${overdue ? "overdue-task" : ""}">

                <div class="task-info">
                    <h3>${escapeHTML(task.name)}</h3>
                    <p>Course: ${escapeHTML(task.course)}</p>
                    <p>Due: ${formatDate(task.date)}</p>

                    <span class="priority ${task.priority.toLowerCase()}">
                        ${task.priority}
                    </span>

                    ${status}
                </div>

                <div class="task-actions">
                    <button class="complete-btn"
                        onclick="toggleComplete(${task.id})">
                        ${task.completed ? "Undo" : "Complete"}
                    </button>

                    <button class="edit-btn"
                        onclick="editTask(${task.id})">
                        Edit
                    </button>

                    <button class="delete-btn"
                        onclick="deleteTask(${task.id})">
                        Delete
                    </button>
                </div>
            </div>
        `;
    });
}


// Mark an assignment as completed
function toggleComplete(id) {
    const task = tasks.find(task => task.id === id);

    task.completed = !task.completed;

    saveTasks();

    showFeedback(
        task.completed
            ? "Assignment completed!"
            : "Assignment marked as pending."
    );
}

// Edit an assignment
function editTask(id) {
    const task = tasks.find(task => task.id === id);

    document.getElementById("taskName").value = task.name;
    document.getElementById("courseName").value = task.course;
    document.getElementById("dueDate").value = task.date;
    document.getElementById("priority").value = task.priority;

    editingId = id;

    document.getElementById("submitBtn").textContent = "Update Assignment";

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });
}

// Delete an assignment
function deleteTask(id) {
    if (confirm("Are you sure you want to delete this assignment?")) {
        tasks = tasks.filter(task => task.id !== id);

        if (editingId === id) {
            editingId = null;
            document.getElementById("taskForm").reset();
            document.getElementById("submitBtn").textContent = "Add Assignment";
        }

        saveTasks();
        showFeedback("Assignment deleted.");
    }
}

// Update dashboard statistics
function updateDashboard() {
    const total = tasks.length;

    const completed = tasks.filter(task => task.completed).length;

    const pending = total - completed;

    const progress = total === 0
        ? 0
        : Math.round((completed / total) * 100);

    document.getElementById("totalTasks").textContent = total;
    document.getElementById("pendingTasks").textContent = pending;
    document.getElementById("completedTasks").textContent = completed;

    document.getElementById("progressFill").style.width = progress + "%";

    document.getElementById("progressText").textContent =
        progress + "% completed";

    const upcomingList = document.getElementById("upcomingList");

    const upcoming = tasks
        .filter(task => !task.completed)
        .sort((a, b) => a.date.localeCompare(b.date))
        .slice(0, 5);

    upcomingList.innerHTML = "";

    if (upcoming.length === 0) {
        upcomingList.innerHTML =
            '<p class="empty-message">No upcoming assignments.</p>';
        return;
    }

    upcoming.forEach(task => {
        upcomingList.innerHTML += `
            <div class="task-item">
                <div class="task-info">
                    <h3>${escapeHTML(task.name)}</h3>
                    <p>${escapeHTML(task.course)} | ${formatDate(task.date)}</p>
                </div>

                <span class="priority ${task.priority.toLowerCase()}">
                    ${task.priority}
                </span>
            </div>
        `;
    });
}

// Format dates
function formatDate(date) {
    return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric"
    });
}

// Display calendar
function renderCalendar() {
    const calendarGrid = document.getElementById("calendarGrid");

    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    document.getElementById("monthYear").textContent =
        currentDate.toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    calendarGrid.innerHTML = "";

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    weekdays.forEach(day => {
        calendarGrid.innerHTML += `<div class="day-name">${day}</div>`;
    });

    for (let i = 0; i < firstDay; i++) {
        calendarGrid.innerHTML += '<div></div>';
    }

    const today = new Date();

    for (let day = 1; day <= daysInMonth; day++) {
        const dateString =
            year + "-" +
            String(month + 1).padStart(2, "0") + "-" +
            String(day).padStart(2, "0");

        const dayTasks = tasks.filter(task => task.date === dateString);

        const isToday =
            day === today.getDate() &&
            month === today.getMonth() &&
            year === today.getFullYear();

        let dayHTML = `
            <div class="calendar-day ${isToday ? "today" : ""}">
                <strong>${day}</strong>
        `;

        dayTasks.forEach(task => {
            dayHTML += `
                <div class="calendar-task ${task.completed ? "completed" : ""}">
                    ${escapeHTML(task.name)}
                </div>
            `;
        });

        dayHTML += "</div>";

        calendarGrid.innerHTML += dayHTML;
    }
}

// Change calendar month
function changeMonth(amount) {
    currentDate = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth() + amount,
        1
    );

    renderCalendar();
}

// Light and dark mode
function toggleDarkMode() {
    document.body.classList.toggle("dark-mode");

    localStorage.setItem(
        "studySyncDarkMode",
        document.body.classList.contains("dark-mode")
    );
}

// Load saved appearance
if (localStorage.getItem("studySyncDarkMode") === "true") {
    document.body.classList.add("dark-mode");
}

// Initialize website
updateDashboard();
renderTasks();
renderCalendar();

// Check assignment deadline status
function getDeadlineStatus(task) {
    if (task.completed) {
        return "";
    }

    const today = new Date();
    const dueDate = new Date(task.date + "T00:00:00");

    const todayUTC = Date.UTC(
        today.getFullYear(),
        today.getMonth(),
        today.getDate()
    );

    const dueUTC = Date.UTC(
        dueDate.getFullYear(),
        dueDate.getMonth(),
        dueDate.getDate()
    );

    const daysLeft = (dueUTC - todayUTC) / 86400000;

    if (daysLeft < 0) {
        return '<span class="deadline-status overdue">Overdue</span>';
    }

    if (daysLeft <= 3) {
        return '<span class="deadline-status due-soon">Due Soon</span>';
    }

    return '<span class="deadline-status on-track">On Track</span>';
}
