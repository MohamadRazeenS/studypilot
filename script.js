
"use strict";

document.addEventListener("DOMContentLoaded", () => {

    const $ = (selector) => document.querySelector(selector);

    const taskForm = $("#task-form");
    const taskList = $("#task-list");
    const addTaskButton = $("#add-task-button");

    const STORAGE_KEY = "studypilot.tasks.v1";

    const weekdays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

    let tasks = loadTasks();

    const today = new Date();
    let calendarYear = today.getFullYear();
    let calendarMonth = today.getMonth();


    // DATE FUNCTIONS

    function dateKey(date) {
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");

        return `${year}-${month}-${day}`;
    }

    function parseDate(value) {
        const [year, month, day] = value.split("-").map(Number);
        return new Date(year, month - 1, day);
    }

    function formatDate(value, options = {
        day: "numeric",
        month: "short",
        year: "numeric"
    }) {
        return parseDate(value).toLocaleDateString(undefined, options);
    }


    // LOCAL STORAGE

    function loadTasks() {
        try {
            const saved = JSON.parse(
                localStorage.getItem(STORAGE_KEY) || "[]"
            );

            if (!Array.isArray(saved)) return [];

            return saved.filter(task =>
                task &&
                typeof task.id === "string" &&
                typeof task.title === "string" &&
                typeof task.subject === "string" &&
                typeof task.deadline === "string"
            ).map(task => ({
                id: task.id,
                title: task.title,
                subject: task.subject,
                deadline: task.deadline,
                priority: ["Low", "Medium", "High"].includes(task.priority)
                    ? task.priority
                    : "Medium",
                completed: Boolean(task.completed)
            }));

        } catch (error) {
            console.warn("Could not load tasks:", error);
            return [];
        }
    }

    function saveTasks() {
        try {
            localStorage.setItem(
                STORAGE_KEY,
                JSON.stringify(tasks)
            );
        } catch (error) {
            console.warn("Could not save tasks:", error);
            alert("Unable to save tasks in browser storage.");
        }
    }


    // CLOCK AND GREETING

    function updateClock() {
        const now = new Date();

        $("#current-date").textContent =
            now.toLocaleDateString(undefined, {
                weekday: "short",
                day: "numeric",
                month: "short",
                year: "numeric"
            });

        $("#current-time").textContent =
            now.toLocaleTimeString(undefined, {
                hour: "2-digit",
                minute: "2-digit",
                second: "2-digit"
            });

        const hour = now.getHours();

        $(".topbar h1").textContent =
            hour < 12 ? "Good morning!" :
            hour < 18 ? "Good afternoon!" :
            "Good evening!";
    }


    // CREATE TASK ELEMENT

    function makeTaskElement(task) {

        const item = document.createElement("article");

        item.className = "task-item" +
            (task.completed ? " is-complete" : "");

        const checkbox = document.createElement("input");

        checkbox.type = "checkbox";
        checkbox.checked = task.completed;

        checkbox.setAttribute(
            "aria-label",
            `Mark ${task.title} as completed`
        );

        checkbox.addEventListener("change", () => {
            updateTask(task.id, {
                completed: checkbox.checked
            });
        });


        const details = document.createElement("div");
        details.className = "task-details";

        const title = document.createElement("h3");
        title.textContent = task.title;

        const subject = document.createElement("p");
        subject.textContent = task.subject;

        const deadline = document.createElement("p");
        deadline.textContent =
            `Deadline: ${formatDate(task.deadline)}`;

        const priority = document.createElement("span");

        priority.className =
            `priority ${task.priority.toLowerCase()}`;

        priority.textContent =
            `${task.priority} priority`;

        details.append(
            title,
            subject,
            deadline,
            priority
        );


        // DELETE BUTTON

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";
        deleteButton.textContent = "Delete";

        deleteButton.style.cssText =
            "border:0;background:transparent;color:#bd3434;font-size:12px;padding:4px;";

        deleteButton.addEventListener("click", () => {

            if (confirm(`Delete "${task.title}"?`)) {

                tasks = tasks.filter(
                    entry => entry.id !== task.id
                );

                saveTasks();
                renderAll();
            }
        });

        item.append(checkbox, details, deleteButton);

        return item;
    }


    // DISPLAY TASKS

    function renderTasks() {

        taskList.replaceChildren();

        if (tasks.length === 0) {

            const empty = document.createElement("p");

            empty.className = "empty-state";
            empty.textContent =
                "No tasks yet. Add your first study task!";

            taskList.append(empty);
            return;
        }

        const sortedTasks = [...tasks].sort((a, b) => {

            if (a.completed !== b.completed) {
                return Number(a.completed) - Number(b.completed);
            }

            return a.deadline.localeCompare(b.deadline);
        });

        sortedTasks.forEach(task => {
            taskList.append(makeTaskElement(task));
        });
    }


    // PROGRESS STATISTICS

    function renderProgress() {

        const total = tasks.length;

        const completed = tasks.filter(
            task => task.completed
        ).length;

        const pending = total - completed;

        const percentage = total === 0
            ? 0
            : Math.round((completed / total) * 100);

        $("#total-tasks").textContent = total;
        $("#completed-tasks").textContent = completed;
        $("#pending-tasks").textContent = pending;

        $("#progress-percent").textContent =
            `${percentage}%`;

        $("#progress-fill").style.width =
            `${percentage}%`;
    }


    // UPDATE TASK

    function updateTask(id, changes) {

        tasks = tasks.map(task =>
            task.id === id
                ? { ...task, ...changes }
                : task
        );

        saveTasks();
        renderAll();
    }


    // CALENDAR

    function renderCalendar() {

        const grid = $("#calendar-grid");

        grid.replaceChildren();

        const firstDay = new Date(
            calendarYear,
            calendarMonth,
            1
        ).getDay();

        const daysInMonth = new Date(
            calendarYear,
            calendarMonth + 1,
            0
        ).getDate();

        const todayKey = dateKey(new Date());

        const deadlines = new Set(
            tasks.map(task => task.deadline)
        );

        $("#calendar-month").textContent =
            new Date(calendarYear, calendarMonth, 1)
                .toLocaleDateString(undefined, {
                    month: "long",
                    year: "numeric"
                });


        // WEEKDAY HEADINGS

        weekdays.forEach(day => {

            const cell = document.createElement("div");

            cell.className = "calendar-day weekday";
            cell.textContent = day;

            grid.append(cell);
        });


        // EMPTY SPACES BEFORE FIRST DAY

        for (let i = 0; i < firstDay; i++) {

            const blank = document.createElement("div");

            blank.className = "calendar-day";

            grid.append(blank);
        }


        // MONTH DATES

        for (let day = 1; day <= daysInMonth; day++) {

            const date = new Date(
                calendarYear,
                calendarMonth,
                day
            );

            const key = dateKey(date);

            const cell = document.createElement("div");

            cell.className = "calendar-day";
            cell.textContent = day;

            if (key === todayKey) {
                cell.classList.add("today");
            }

            if (deadlines.has(key)) {

                cell.classList.add("has-deadline");

                cell.title = tasks
                    .filter(task => task.deadline === key)
                    .map(task => task.title)
                    .join(", ");
            }

            grid.append(cell);
        }
    }


    // UPCOMING DEADLINES

    function renderUpcomingDeadlines() {

        const container = $("#upcoming-deadlines");

        container.replaceChildren();

        const todayValue = dateKey(new Date());

        const upcoming = tasks
            .filter(task =>
                !task.completed &&
                task.deadline >= todayValue
            )
            .sort((a, b) =>
                a.deadline.localeCompare(b.deadline)
            )
            .slice(0, 5);

        if (upcoming.length === 0) {

            const empty = document.createElement("p");

            empty.className = "empty-state";
            empty.textContent = "No upcoming deadlines.";

            container.append(empty);
            return;
        }

        upcoming.forEach(task => {

            const item = document.createElement("div");

            item.className = "deadline-item";

            const title = document.createElement("strong");
            title.textContent = task.title;

            const date = document.createElement("span");

            date.textContent =
                ` — ${formatDate(task.deadline, {
                    day: "numeric",
                    month: "short"
                })}`;

            const subject = document.createElement("div");

            subject.style.color = "var(--muted)";
            subject.textContent = task.subject;

            item.append(title, date, subject);

            container.append(item);
        });
    }


    // STUDY RECOMMENDATIONS

    function renderRecommendation() {

        const recommendation = $("#study-recommendation");

        const pending = tasks.filter(
            task => !task.completed
        );

        const todayValue = dateKey(new Date());

        if (tasks.length === 0) {

            recommendation.textContent =
                "Add your study tasks to receive recommendations.";

            return;
        }

        const overdue = pending.filter(
            task => task.deadline < todayValue
        );

        if (overdue.length > 0) {

            recommendation.textContent =
                `You have ${overdue.length} overdue task(s). Start with "${overdue[0].title}".`;

            return;
        }

        const highPriority = pending
            .filter(task => task.priority === "High")
            .sort((a, b) =>
                a.deadline.localeCompare(b.deadline)
            );

        if (highPriority.length > 0) {

            recommendation.textContent =
                `Prioritize "${highPriority[0].title}" (${highPriority[0].subject}). It is marked as high priority.`;

        } else if (pending.length > 0) {

            recommendation.textContent =
                `Choose "${pending[0].title}" and focus on it for one uninterrupted study session.`;

        } else {

            recommendation.textContent =
                "Fantastic work! All your tasks are complete. Add a new goal to keep going!";
        }
    }


    // ADD TASK BUTTON

    addTaskButton.addEventListener("click", () => {

        taskForm.hidden = !taskForm.hidden;

        if (!taskForm.hidden) {
            $("#task-title").focus();
        }
    });


    // SAVE NEW TASK

    taskForm.addEventListener("submit", event => {

        event.preventDefault();

        const title = $("#task-title").value.trim();
        const subject = $("#task-subject").value.trim();
        const deadline = $("#task-deadline").value;
        const priority = $("#task-priority").value;

        if (!title || !subject || !deadline) {

            alert("Please complete all task fields.");
            return;
        }

        const id = window.crypto?.randomUUID
            ? window.crypto.randomUUID()
            : `${Date.now()}-${Math.random()}`;

        tasks.push({
            id,
            title,
            subject,
            deadline,
            priority,
            completed: false
        });

        saveTasks();

        taskForm.reset();

        $("#task-priority").value = "Medium";

        taskForm.hidden = true;

        renderAll();
    });


    // PREVIOUS MONTH

    $("#prev-month").addEventListener("click", () => {

        calendarMonth--;

        if (calendarMonth < 0) {
            calendarMonth = 11;
            calendarYear--;
        }

        renderCalendar();
    });


    // NEXT MONTH

    $("#next-month").addEventListener("click", () => {

        calendarMonth++;

        if (calendarMonth > 11) {
            calendarMonth = 0;
            calendarYear++;
        }

        renderCalendar();
    });


    // NAVIGATION ACTIVE STATE

    document.querySelectorAll(".nav-link").forEach(link => {

        link.addEventListener("click", () => {

            document.querySelectorAll(".nav-link")
                .forEach(item =>
                    item.classList.remove("active")
                );

            link.classList.add("active");
        });
    });


    // RENDER EVERYTHING

    function renderAll() {

        renderTasks();
        renderProgress();
        renderCalendar();
        renderUpcomingDeadlines();
        renderRecommendation();
    }


    // INITIALIZE APPLICATION

    updateClock();

    setInterval(updateClock, 1000);

    renderAll();

});
