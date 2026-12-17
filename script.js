
// Load saved assignments
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-app.js";
import { getAuth, onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, sendPasswordResetEmail, signOut } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";
import { getFirestore, collection, doc, setDoc, deleteDoc, onSnapshot } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-firestore.js";
const app = initializeApp({apiKey: "AIzaSyCYAHv1xfx6lQUnc5IaLJ0nHJvs4ElimeY", authDomain: "studysync-ebf91.firebaseapp.com", projectId: "studysync-ebf91", appId: "1:702259180723:web:a58bc71682ff0129e32cc6"});
const auth = getAuth(app), db = getFirestore(app);
let tasks = [], unsubscribe, ready = false, busy = false;
const el = id => document.getElementById(id);
const status = message => el("syncStatus").textContent = message;
const authMessage = message => el("authStatus").textContent = message;
async function authAction(action) { try { authMessage("Please wait..."); await action(); authMessage("Done."); } catch(e) { authMessage(e.message); } }
el("authForm").onsubmit = e => { e.preventDefault(); authAction(() => signInWithEmailAndPassword(auth, el("email").value.trim(), el("password").value)); };
el("register").onclick = () => authAction(() => createUserWithEmailAndPassword(auth, el("email").value.trim(), el("password").value));
el("resetPassword").onclick = () => authAction(async () => { await sendPasswordResetEmail(auth, el("email").value.trim()); });
el("logout").onclick = () => authAction(() => signOut(auth));
onAuthStateChanged(auth, user => {
    if (unsubscribe) unsubscribe(); ready = false; tasks = []; editingId = null; el("taskForm").reset(); el("submitBtn").textContent = "Add Assignment"; refresh();
    el("authPanel").hidden = !!user; el("appShell").hidden = !user; el("password").value = "";
    if (!user) { authMessage("Sign in or create an account."); return; }
    el("accountEmail").textContent = user.email; status("Loading cloud tasks...");
    unsubscribe = onSnapshot(collection(db,"users",user.uid,"tasks"), snap => {
        if (auth.currentUser?.uid !== user.uid) return;
        tasks = snap.docs.map(d => ({...d.data(), id: Number(d.id)})).filter(t => Number.isSafeInteger(t.id) && typeof t.name === "string" && typeof t.course === "string" && typeof t.date === "string" && ["High","Medium","Low"].includes(t.priority));
        ready = true; refresh(); status(snap.metadata.hasPendingWrites ? "Saving..." : "Cloud tasks loaded");
    }, e => { ready = false; status("Database error: " + e.message); });
});
async function writeTask(task, remove = false) {
    if (!ready || busy || !auth.currentUser) { status("Please wait for cloud storage to connect."); return false; }
    busy = true; const uid = auth.currentUser.uid;
    try { const ref = doc(db,"users",uid,"tasks",String(task.id)); await (remove ? deleteDoc(ref) : setDoc(ref,task)); return auth.currentUser?.uid === uid; }
    catch(e) { status("Save failed: " + e.message); return false; } finally { busy = false; }
}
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
function refresh() {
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
el("taskForm").addEventListener("submit", async function(event) {
    event.preventDefault();
    const name = el("taskName").value.trim(), course = el("courseName").value.trim(), date = el("dueDate").value, priority = el("priority").value, category = el("category").value;
    if (!name || !course || !date) return showFeedback("Please complete all required fields.");
    const old = tasks.find(t => t.id === editingId);
    if (editingId !== null && !old) return showFeedback("Task no longer exists.");
    const task = {id: old?.id ?? (Date.now()*1000 + Math.floor(Math.random()*1000)), name, course, date, priority, category, completed: old?.completed ?? false};
    if (await writeTask(task)) { editingId = null; this.reset(); el("submitBtn").textContent = "Add Assignment"; showFeedback("Task saved!"); }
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
                    <p>${escapeHTML(task.category || "Assignment")} | Course: ${escapeHTML(task.course)}</p>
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
async function toggleComplete(id) { const task = tasks.find(t => t.id === id); if(task) await writeTask({...task, completed: !task.completed}); }

// Edit an assignment
function editTask(id) {
    const task = tasks.find(task => task.id === id);

    if (!task) return;
    el("category").value = task.category || "Assignment";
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
async function deleteTask(id) { if (confirm("Delete this task?") && await writeTask({id},true)) { if(editingId === id) { editingId = null; el("taskForm").reset(); el("submitBtn").textContent = "Add Assignment"; } showFeedback("Task deleted."); } }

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

Object.assign(window,{showPage,renderTasks,toggleComplete,editTask,deleteTask,changeMonth,toggleDarkMode});
