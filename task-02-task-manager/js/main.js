const STORAGE_KEY = "task-manager.tasks";

const form = document.querySelector("#task-form");
const list = document.querySelector("#task-list");
const empty = document.querySelector("#empty");
const summary = document.querySelector("#summary");
const search = document.querySelector("#search");
const editDialog = document.querySelector("#edit-dialog");
const editForm = document.querySelector("#edit-form");

let tasks = loadTasks();
let statusFilter = "all";
let categoryFilter = "all";
let query = "";
let editingId = null;
let dragId = null;

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function todayStamp() {
  const now = new Date();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

function formatDue(value) {
  if (!value) return "";
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric"
  });
}

function visibleTasks() {
  const needle = query.trim().toLowerCase();
  return tasks.filter((task) => {
    if (statusFilter === "active" && task.done) return false;
    if (statusFilter === "done" && !task.done) return false;
    if (categoryFilter !== "all" && task.category !== categoryFilter) return false;
    if (needle && !task.title.toLowerCase().includes(needle)) return false;
    return true;
  });
}

function render() {
  const shown = visibleTasks();
  const openCount = tasks.filter((task) => !task.done).length;
  summary.textContent = openCount === 1 ? "1 open task" : `${openCount} open tasks`;
  list.replaceChildren();
  empty.hidden = shown.length > 0;
  empty.textContent = tasks.length === 0 ? "Add a task to get started." : "Nothing matches these filters.";

  shown.forEach((task) => {
    const item = document.createElement("li");
    item.className = task.done ? "item is-done" : "item";
    item.draggable = true;
    item.dataset.id = task.id;

    const check = document.createElement("input");
    check.className = "check";
    check.type = "checkbox";
    check.checked = task.done;
    check.setAttribute("aria-label", task.done ? "Mark active" : "Mark complete");
    check.addEventListener("change", () => {
      task.done = check.checked;
      saveTasks();
      render();
    });

    const body = document.createElement("div");
    const title = document.createElement("p");
    title.className = "title";
    title.textContent = task.title;

    const meta = document.createElement("p");
    meta.className = "meta";
    const pill = document.createElement("span");
    pill.className = `pill ${task.category.toLowerCase()}`;
    pill.textContent = task.category;
    meta.append(pill);

    if (task.due) {
      const due = document.createElement("span");
      const overdue = !task.done && task.due < todayStamp();
      due.className = overdue ? "overdue" : "";
      due.textContent = overdue ? `Overdue · ${formatDue(task.due)}` : `Due ${formatDue(task.due)}`;
      meta.append(due);
    }

    body.append(title, meta);

    const actions = document.createElement("div");
    actions.className = "actions";

    const edit = document.createElement("button");
    edit.type = "button";
    edit.className = "icon-button";
    edit.textContent = "Edit";
    edit.addEventListener("click", () => openEditor(task));

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "icon-button";
    remove.textContent = "Delete";
    remove.addEventListener("click", () => {
      tasks = tasks.filter((entry) => entry.id !== task.id);
      saveTasks();
      render();
    });

    actions.append(edit, remove);
    item.append(check, body, actions);

    item.addEventListener("dragstart", () => {
      dragId = task.id;
      item.classList.add("is-dragging");
    });
    item.addEventListener("dragend", () => {
      dragId = null;
      item.classList.remove("is-dragging");
    });
    item.addEventListener("dragover", (event) => {
      event.preventDefault();
    });
    item.addEventListener("drop", (event) => {
      event.preventDefault();
      reorder(dragId, task.id);
    });

    list.append(item);
  });
}

function reorder(fromId, toId) {
  if (!fromId || fromId === toId) return;
  const from = tasks.findIndex((task) => task.id === fromId);
  const to = tasks.findIndex((task) => task.id === toId);
  if (from < 0 || to < 0) return;
  const [moved] = tasks.splice(from, 1);
  tasks.splice(to, 0, moved);
  saveTasks();
  render();
}

function openEditor(task) {
  editingId = task.id;
  editForm.elements.title.value = task.title;
  editForm.elements.category.value = task.category;
  editForm.elements.due.value = task.due || "";
  editDialog.showModal();
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  const data = new FormData(form);
  const title = String(data.get("title")).trim();
  if (!title) return;

  tasks.unshift({
    id: crypto.randomUUID(),
    title,
    category: String(data.get("category")),
    due: String(data.get("due") || ""),
    done: false
  });
  saveTasks();
  form.reset();
  form.elements.category.value = "Work";
  render();
});

editForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const task = tasks.find((entry) => entry.id === editingId);
  if (!task) return;
  task.title = editForm.elements.title.value.trim();
  task.category = editForm.elements.category.value;
  task.due = editForm.elements.due.value;
  saveTasks();
  editDialog.close();
  render();
});

document.querySelector("#cancel-edit").addEventListener("click", () => {
  editDialog.close();
});

search.addEventListener("input", () => {
  query = search.value;
  render();
});

document.querySelectorAll("[data-status]").forEach((button) => {
  button.addEventListener("click", () => {
    statusFilter = button.dataset.status;
    document.querySelectorAll("[data-status]").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    render();
  });
});

document.querySelectorAll("[data-category]").forEach((button) => {
  button.addEventListener("click", () => {
    categoryFilter = button.dataset.category;
    document.querySelectorAll("[data-category]").forEach((item) => {
      item.setAttribute("aria-pressed", String(item === button));
    });
    render();
  });
});

render();
