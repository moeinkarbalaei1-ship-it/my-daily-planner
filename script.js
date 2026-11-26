const STORAGE_KEY = "myDailyPlannerTasks";
const taskForm = document.getElementById("taskForm");
const titleInput = document.getElementById("taskTitle");
const startInput = document.getElementById("startTime");
const endInput = document.getElementById("endTime");
const taskList = document.getElementById("taskList");
const emptyState = document.getElementById("emptyState");
const formError = document.getElementById("formError");
const submitButton = document.getElementById("submitButton");
const cancelEdit = document.getElementById("cancelEdit");
let tasks = loadTasks();
let editingId = null;
let currentFilter = "all";

function loadTasks() {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveTasks() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
}

function toPersianNumber(value) {
  return new Intl.NumberFormat("fa-IR").format(value);
}

function showDate() {
  document.getElementById("todayDate").textContent =
    new Intl.DateTimeFormat("fa-IR", { weekday:"long", day:"numeric", month:"long" }).format(new Date());
}

function render() {
  const completed = tasks.filter(task => task.done).length;
  const total = tasks.length;
  const percent = total ? Math.round(completed / total * 100) : 0;

  document.getElementById("progressPercent").textContent = toPersianNumber(percent) + "٪";
  document.getElementById("progressFill").style.width = percent + "%";
  document.getElementById("completedCount").textContent = `${toPersianNumber(completed)} کار انجام‌شده`;
  document.getElementById("totalCount").textContent = `${toPersianNumber(total)} کار در برنامه`;
  document.getElementById("taskBadge").textContent = `${toPersianNumber(total)} کار`;
  document.getElementById("progressText").textContent = total
    ? `${toPersianNumber(completed)} تا از ${toPersianNumber(total)} کار را انجام داده‌ای.`
    : "هنوز کاری ثبت نکرده‌ای.";

  const visibleTasks = tasks
    .filter(task => currentFilter === "all" || (currentFilter === "done" ? task.done : !task.done))
    .sort((a, b) => a.start.localeCompare(b.start));

  taskList.innerHTML = "";
  emptyState.classList.toggle("hidden", visibleTasks.length > 0);

  if (!visibleTasks.length && tasks.length && currentFilter !== "all") {
    emptyState.querySelector("h3").textContent = "موردی پیدا نشد";
    emptyState.querySelector("p").textContent = "در این بخش هنوز کاری وجود ندارد.";
  } else {
    emptyState.querySelector("h3").textContent = "هنوز برنامه‌ای نداری";
    emptyState.querySelector("p").textContent = "اولین کارت را از فرم بالا اضافه کن تا روزت را بچینی.";
  }

  visibleTasks.forEach(task => {
    const item = document.createElement("article");
    item.className = `task-item${task.done ? " completed" : ""}`;

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.className = "task-check";
    checkbox.checked = task.done;
    checkbox.setAttribute("aria-label", `انجام شد: ${task.title}`);
    checkbox.addEventListener("change", () => {
      task.done = checkbox.checked;
      saveTasks();
      render();
    });

    const main = document.createElement("div");
    main.className = "task-main";
    const name = document.createElement("p");
    name.className = "task-name";
    name.textContent = task.title;
    const time = document.createElement("p");
    time.className = "task-time";
    time.textContent = `${task.start}  تا  ${task.end}`;
    main.append(name, time);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editButton = document.createElement("button");
    editButton.type = "button";
    editButton.className = "icon-button";
    editButton.textContent = "✎";
    editButton.title = "ویرایش کار";
    editButton.setAttribute("aria-label", "ویرایش کار");
    editButton.addEventListener("click", () => startEdit(task.id));

    const deleteButton = document.createElement("button");
    deleteButton.type = "button";
    deleteButton.className = "icon-button delete";
    deleteButton.textContent = "×";
    deleteButton.title = "حذف کار";
    deleteButton.setAttribute("aria-label", "حذف کار");
    deleteButton.addEventListener("click", () => deleteTask(task.id));

    actions.append(editButton, deleteButton);
    item.append(checkbox, main, actions);
    taskList.append(item);
  });

  document.querySelectorAll(".filter-button").forEach(button => {
    button.classList.toggle("active", button.dataset.filter === currentFilter);
  });
}

taskForm.addEventListener("submit", event => {
  event.preventDefault();
  const title = titleInput.value.trim();
  const start = startInput.value;
  const end = endInput.value;

  if (!title) {
    formError.textContent = "لطفاً عنوان کار را وارد کن.";
    return;
  }
  if (!start || !end || end <= start) {
    formError.textContent = "ساعت پایان باید بعد از ساعت شروع باشد.";
    return;
  }

  if (editingId) {
    const task = tasks.find(item => item.id === editingId);
    if (task) Object.assign(task, { title, start, end });
  } else {
    tasks.push({ id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()), title, start, end, done:false });
  }

  saveTasks();
  resetForm();
  render();
});

function startEdit(id) {
  const task = tasks.find(item => item.id === id);
  if (!task) return;
  editingId = id;
  titleInput.value = task.title;
  startInput.value = task.start;
  endInput.value = task.end;
  document.getElementById("formHeading").textContent = "ویرایش کار";
  submitButton.textContent = "ذخیره تغییرات";
  cancelEdit.classList.remove("hidden");
  titleInput.focus();
  document.querySelector(".form-card").scrollIntoView({ behavior:"smooth", block:"center" });
}

function deleteTask(id) {
  if (!confirm("این کار از برنامه حذف شود؟")) return;
  tasks = tasks.filter(task => task.id !== id);
  if (editingId === id) resetForm();
  saveTasks();
  render();
}

function resetForm() {
  editingId = null;
  taskForm.reset();
  startInput.value = "09:00";
  endInput.value = "10:00";
  document.getElementById("formHeading").textContent = "افزودن کار جدید";
  submitButton.textContent = "＋ افزودن به برنامه";
  cancelEdit.classList.add("hidden");
  formError.textContent = "";
}

cancelEdit.addEventListener("click", resetForm);

document.querySelectorAll(".filter-button").forEach(button => {
  button.addEventListener("click", () => {
    currentFilter = button.dataset.filter;
    render();
  });
});

showDate();
render();
