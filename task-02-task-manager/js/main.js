const STORAGE_KEY = "task-manager.tasks";
const NAV_KEY = "task-manager.nav";
const THEME_KEY = "task-manager.theme";

const nav = document.querySelector("#nav");
const stage = document.querySelector("#stage");
const heading = document.querySelector("#heading");
const lede = document.querySelector("#lede");
const todayLabel = document.querySelector("#today-label");
const menuToggle = document.querySelector("#menu-toggle");
const themeToggle = document.querySelector("#theme-toggle");
const shell = document.querySelector(".shell");
const search = document.querySelector("#search");
const editor = document.querySelector("#editor");
const editorForm = document.querySelector("#editor-form");
const editorTitle = document.querySelector("#editor-title");
const saveButton = document.querySelector("#save-task");

const views = [
  { id: "dashboard", label: "Overview", group: "Workspace", icon: "grid" },
  { id: "all", label: "All tasks", group: "Workspace", icon: "list" },
  { id: "today", label: "Today", group: "Workspace", icon: "calendar" },
  { id: "upcoming", label: "Upcoming", group: "Workspace", icon: "clock" },
  { id: "done", label: "Completed", group: "Workspace", icon: "check" },
  { id: "overdue", label: "Overdue", group: "Workspace", icon: "alert" },
  { id: "Work", label: "Work", group: "Categories", icon: "briefcase" },
  { id: "Personal", label: "Personal", group: "Categories", icon: "user" },
  { id: "Study", label: "Study", group: "Categories", icon: "book" }
];

const glyphs = {
  grid: '<rect x="3.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="3.5" width="7" height="7" rx="1.6"/><rect x="3.5" y="13.5" width="7" height="7" rx="1.6"/><rect x="13.5" y="13.5" width="7" height="7" rx="1.6"/>',
  list: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="5" cy="6" r="1.1" fill="currentColor" stroke="none"/><circle cx="5" cy="12" r="1.1" fill="currentColor" stroke="none"/><circle cx="5" cy="18" r="1.1" fill="currentColor" stroke="none"/>',
  calendar: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3.5v3.5M16 3.5v3.5"/>',
  clock: '<circle cx="12" cy="12" r="8"/><path d="M12 8v4.5l3 2"/>',
  check: '<circle cx="12" cy="12" r="8"/><path d="m8.2 12.2 2.4 2.4 5.2-5.4"/>',
  alert: '<path d="M12 4.2 3.4 19h17.2L12 4.2z"/><path d="M12 10v4"/><circle cx="12" cy="16.4" r="0.7" fill="currentColor" stroke="none"/>',
  briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M8 7V5.5A1.5 1.5 0 0 1 9.5 4h5A1.5 1.5 0 0 1 16 5.5V7M3 12.5h18"/>',
  user: '<circle cx="12" cy="8" r="3.2"/><path d="M5.2 19.2c1.4-3 3.8-4.4 6.8-4.4s5.4 1.4 6.8 4.4"/>',
  book: '<path d="M5 5.2A2.2 2.2 0 0 1 7.2 3H20v16H7.2A2.2 2.2 0 0 0 5 21.2z"/><path d="M5 5.2A2.2 2.2 0 0 1 7.2 7.4H20"/>'
};

function iconEl(name) {
  const span = document.createElement("span");
  span.className = "ico";
  span.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${glyphs[name] || ""}</svg>`;
  return span;
}

const blurbs = {
  all: "Every task, in the order you left them.",
  today: "What is due before the day ends.",
  upcoming: "Dates that are still ahead.",
  done: "Tasks you have checked off.",
  overdue: "Open tasks whose date has passed.",
  Work: "Tasks filed under work.",
  Personal: "Tasks filed under personal.",
  Study: "Tasks filed under study."
};

let tasks = loadTasks();
let view = "dashboard";
let query = "";
let editingId = null;
let dragId = null;
let navOpen = savedNavOpen();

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

function isOverdue(task) {
  return !task.done && task.due && task.due < todayStamp();
}

function matchesQuery(task) {
  const needle = query.trim().toLowerCase();
  if (!needle) return true;
  return `${task.title} ${task.notes || ""}`.toLowerCase().includes(needle);
}

function inView(task) {
  const today = todayStamp();
  if (view === "today") return !task.done && task.due === today;
  if (view === "upcoming") return !task.done && task.due && task.due > today;
  if (view === "done") return task.done;
  if (view === "overdue") return isOverdue(task);
  if (view === "Work" || view === "Personal" || view === "Study") return task.category === view;
  return true;
}

function visibleTasks() {
  const shown = tasks.filter((task) => inView(task) && matchesQuery(task));
  if (view === "upcoming" || view === "overdue" || view === "today") {
    return shown.slice().sort((a, b) => (a.due || "").localeCompare(b.due || ""));
  }
  return shown;
}

function render() {
  todayLabel.textContent = new Date().toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long"
  });
  const message = pageCopy();
  heading.textContent = message.title;
  lede.textContent = message.text;
  applyNav();
  applyTheme();
  renderNav();
  stage.replaceChildren(view === "dashboard" ? dashboard() : taskBoard());
}

function savedNavOpen() {
  const saved = localStorage.getItem(NAV_KEY);
  if (saved === "open" || saved === "closed") return saved === "open";
  return window.matchMedia("(min-width: 901px)").matches;
}

function applyNav() {
  shell.classList.toggle("is-nav-closed", !navOpen);
  menuToggle.setAttribute("aria-expanded", String(navOpen));
  menuToggle.setAttribute("aria-label", navOpen ? "Hide menu" : "Show menu");
}

function applyTheme() {
  const theme = document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  themeToggle.setAttribute("aria-pressed", String(theme === "dark"));
  themeToggle.setAttribute("aria-label", theme === "dark" ? "Switch to light theme" : "Switch to dark theme");
}

function pageCopy() {
  if (view !== "dashboard") {
    return { title: views.find((item) => item.id === view).label, text: blurbs[view] };
  }
  const open = tasks.filter((task) => !task.done && matchesQuery(task));
  const done = tasks.filter((task) => task.done && matchesQuery(task));
  const todayCount = open.filter((task) => task.due === todayStamp()).length;
  const overdueCount = open.filter(isOverdue).length;
  return leadCopy(open.length, todayCount, overdueCount, done.length);
}

function renderNav() {
  nav.replaceChildren();
  let group = "";
  const overdueCount = tasks.filter(isOverdue).length;
  views.forEach((item) => {
    if (item.group !== group) {
      group = item.group;
      const label = document.createElement("p");
      label.className = "nav-label";
      label.textContent = group;
      nav.append(label);
    }
    const button = document.createElement("button");
    button.type = "button";
    button.className = "nav-button";
    const name = document.createElement("span");
    name.className = "nav-text";
    name.textContent = item.label;
    button.append(iconEl(item.icon), name);
    if (item.id === view) button.setAttribute("aria-current", "page");
    if (item.id === "overdue" && overdueCount) {
      const count = document.createElement("span");
      count.className = "nav-count";
      count.textContent = String(overdueCount);
      button.append(count);
    }
    button.addEventListener("click", () => {
      view = item.id;
      if (window.matchMedia("(max-width: 900px)").matches) {
        navOpen = false;
        localStorage.setItem(NAV_KEY, "closed");
      }
      render();
    });
    nav.append(button);
  });
}

function dashboard() {
  const wrap = document.createElement("div");
  wrap.className = "board";
  const open = tasks.filter((task) => !task.done && matchesQuery(task));
  const done = tasks.filter((task) => task.done && matchesQuery(task));
  const todayTasks = open.filter((task) => task.due === todayStamp());
  const overdue = open.filter(isOverdue);
  const upcoming = open
    .filter((task) => task.due && task.due > todayStamp())
    .sort((a, b) => a.due.localeCompare(b.due));
  const undated = open.filter((task) => !task.due);
  const total = tasks.filter(matchesQuery).length;
  const percent = total ? Math.round((done.length / total) * 100) : 0;

  const lead = document.createElement("section");
  lead.className = "lead";
  const leadTitle = document.createElement("h2");
  leadTitle.textContent = "Progress";
  const leadNote = document.createElement("p");
  leadNote.textContent = total
    ? `${done.length} of ${total} tasks checked off.`
    : "Add a task to start the count.";
  const progress = document.createElement("div");
  progress.className = "meter";
  const offset = (94 - (94 * percent) / 100).toFixed(1);
  progress.innerHTML = `<svg class="ring" viewBox="0 0 36 36" aria-hidden="true"><circle class="ring-track" cx="18" cy="18" r="15"></circle><circle class="ring-value" cx="18" cy="18" r="15" style="stroke-dashoffset:${offset}"></circle></svg><p><strong>${percent}%</strong> complete</p>`;
  lead.append(leadTitle, leadNote, progress);

  const stats = document.createElement("div");
  stats.className = "stats";
  [
    ["Open", open.length, "list", false],
    ["Today", todayTasks.length, "calendar", false],
    ["Completed", done.length, "check", false],
    ["Overdue", overdue.length, "alert", overdue.length > 0]
  ].forEach(([label, value, glyph, alert]) => {
    const card = document.createElement("article");
    card.className = alert ? "stat alert" : "stat";
    const badge = iconEl(glyph);
    badge.classList.add("stat-icon");
    const name = document.createElement("span");
    name.textContent = label;
    const strong = document.createElement("strong");
    strong.textContent = String(value);
    card.append(badge, name, strong);
    stats.append(card);
  });

  const top = document.createElement("div");
  top.className = "board-top";
  top.append(
    lead,
    panel("Due today", todayTasks, "Nothing is due today.", () => { view = "today"; render(); }),
    panel("Coming up", upcoming.slice(0, 4), "No later dates yet.", () => { view = "upcoming"; render(); })
  );

  wrap.append(top, stats);
  const extras = [];
  if (undated.length) extras.push(panel("No date yet", undated.slice(0, 4), "", () => { view = "all"; render(); }));
  if (overdue.length) extras.push(panel("Needs attention", overdue.slice(0, 4), "", () => { view = "overdue"; render(); }));
  if (extras.length) {
    const more = document.createElement("div");
    more.className = "columns";
    extras.forEach((section) => more.append(section));
    wrap.append(more);
  }
  return wrap;
}

function leadCopy(openCount, todayCount, overdueCount, doneCount) {
  if (!tasks.length) return { title: "No tasks yet.", text: "Add a task when you know the next thing to do." };
  if (overdueCount === 1) return { title: "1 task is overdue.", text: "Its date has already passed." };
  if (overdueCount) return { title: `${overdueCount} tasks are overdue.`, text: "Their dates have already passed." };
  if (todayCount === 1) return { title: "1 task is due today.", text: "Finish it before the day ends." };
  if (todayCount) return { title: `${todayCount} tasks are due today.`, text: "Finish them before the day ends." };
  if (!openCount && doneCount) return { title: "All tasks are done.", text: "Completed tasks stay in the list." };
  if (openCount === 1) return { title: "1 task is still open.", text: "Nothing is due today." };
  return { title: `${openCount} tasks are still open.`, text: "Nothing is due today." };
}

function panel(title, items, emptyText, onOpen) {
  const section = document.createElement("section");
  section.className = "panel";
  const head = document.createElement("div");
  head.className = "panel-head";
  const headingEl = document.createElement("h2");
  headingEl.textContent = title;
  head.append(headingEl);
  if (onOpen) {
    const jump = document.createElement("button");
    jump.type = "button";
    jump.className = "linkish";
    jump.textContent = "Open";
    jump.addEventListener("click", onOpen);
    head.append(jump);
  }
  const list = document.createElement("ul");
  list.className = "mini";
  if (!items.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = emptyText;
    section.append(head, empty);
    return section;
  }
  items.forEach((task) => list.append(miniItem(task)));
  section.append(head, list);
  return section;
}

function miniItem(task) {
  const item = document.createElement("li");
  const check = checkbox(task);
  const body = document.createElement("div");
  const title = document.createElement("p");
  title.className = "mini-title";
  title.textContent = task.title;
  body.append(title, metaLine(task));
  item.append(check, body);
  return item;
}

function taskBoard() {
  const wrap = document.createElement("div");
  const shown = visibleTasks();
  if (!shown.length) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = tasks.length ? "Nothing in this view." : "Add a task to start the list.";
    wrap.append(empty);
    return wrap;
  }
  shown.forEach((task) => wrap.append(taskRow(task)));
  return wrap;
}

function taskRow(task) {
  const item = document.createElement("article");
  item.className = task.done ? "task is-done" : "task";
  item.addEventListener("dragover", (event) => event.preventDefault());
  item.addEventListener("drop", (event) => {
    event.preventDefault();
    reorder(dragId, task.id);
  });

  const grip = document.createElement("button");
  grip.type = "button";
  grip.className = "grip";
  grip.draggable = true;
  grip.textContent = "⋮⋮";
  grip.setAttribute("aria-label", "Drag to reorder");
  grip.addEventListener("dragstart", () => {
    dragId = task.id;
    item.classList.add("is-dragging");
  });
  grip.addEventListener("dragend", () => {
    dragId = null;
    item.classList.remove("is-dragging");
  });

  const body = document.createElement("div");
  const title = document.createElement("p");
  title.className = "task-title";
  title.textContent = task.title;
  body.append(title);
  if (task.notes) {
    const notes = document.createElement("p");
    notes.className = "notes";
    notes.textContent = task.notes;
    body.append(notes);
  }
  body.append(metaLine(task));

  const actions = document.createElement("div");
  actions.className = "row-actions";
  const edit = document.createElement("button");
  edit.type = "button";
  edit.className = "text-button";
  edit.textContent = "Edit";
  edit.addEventListener("click", () => openEditor(task));
  const remove = document.createElement("button");
  remove.type = "button";
  remove.className = "text-button";
  remove.textContent = "Remove";
  remove.addEventListener("click", () => {
    tasks = tasks.filter((entry) => entry.id !== task.id);
    saveTasks();
    render();
  });
  actions.append(edit, remove);
  item.append(checkbox(task), body, actions);
  item.insertBefore(grip, item.firstChild);
  return item;
}

function checkbox(task) {
  const check = document.createElement("input");
  check.className = "check";
  check.type = "checkbox";
  check.checked = task.done;
  check.setAttribute("aria-label", task.done ? `Mark ${task.title} active` : `Mark ${task.title} complete`);
  check.addEventListener("change", () => {
    task.done = check.checked;
    saveTasks();
    render();
  });
  return check;
}

function metaLine(task) {
  const meta = document.createElement("p");
  meta.className = "meta";
  const category = document.createElement("span");
  category.className = `cat-${task.category.toLowerCase()}`;
  const dot = document.createElement("i");
  dot.className = "dot";
  category.append(dot, document.createTextNode(task.category));
  meta.append(category);
  if (task.due) {
    const due = document.createElement("span");
    due.className = isOverdue(task) ? "overdue" : "";
    due.textContent = isOverdue(task) ? `Overdue · ${formatDue(task.due)}` : `Due ${formatDue(task.due)}`;
    meta.append(due);
  }
  return meta;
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
  editingId = task ? task.id : null;
  editorTitle.textContent = task ? "Edit task" : "New task";
  saveButton.textContent = task ? "Save" : "Add task";
  editorForm.elements.title.value = task ? task.title : "";
  editorForm.elements.notes.value = task ? task.notes || "" : "";
  editorForm.elements.category.value = task ? task.category : "Work";
  editorForm.elements.due.value = task ? task.due || "" : "";
  editor.showModal();
  editorForm.elements.title.focus();
}

document.querySelector("#new-task").addEventListener("click", () => openEditor(null));

menuToggle.addEventListener("click", () => {
  navOpen = !navOpen;
  localStorage.setItem(NAV_KEY, navOpen ? "open" : "closed");
  applyNav();
});

document.querySelector("#scrim").addEventListener("click", () => {
  navOpen = false;
  localStorage.setItem(NAV_KEY, "closed");
  applyNav();
});

themeToggle.addEventListener("click", () => {
  const next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  document.documentElement.dataset.theme = next;
  localStorage.setItem(THEME_KEY, next);
  applyTheme();
});

editorForm.addEventListener("submit", (event) => {
  event.preventDefault();
  const title = editorForm.elements.title.value.trim();
  if (!title) return;
  const notes = editorForm.elements.notes.value.trim();
  const category = editorForm.elements.category.value;
  const due = editorForm.elements.due.value;
  if (editingId) {
    const task = tasks.find((entry) => entry.id === editingId);
    if (!task) return;
    task.title = title;
    task.notes = notes;
    task.category = category;
    task.due = due;
  } else {
    tasks.unshift({ id: crypto.randomUUID(), title, notes, category, due, done: false });
  }
  saveTasks();
  editor.close();
  render();
});

document.querySelector("#cancel-edit").addEventListener("click", () => editor.close());

search.addEventListener("input", () => {
  query = search.value;
  render();
});

render();
