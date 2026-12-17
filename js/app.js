/* ==========================================================================
   TASKFLOW – Smart Personal Task Manager
   Vanilla ES6+ Application Architecture
   ========================================================================== */

(() => {
  "use strict";

  const STORAGE_KEYS = {
    TASKS: "taskflow_tasks",
    THEME: "taskflow_theme",
    SETTINGS: "taskflow_settings"
  };

  const DEFAULT_SETTINGS = {
    displayName: "",
    confirmDelete: false
  };

  /* Application State */
  let tasks = [];
  let currentFilter = "all"; // "all" | "active" | "completed"
  let currentView = "dashboard"; // "dashboard" | "settings"
  let editingTaskId = null;
  let settings = { ...DEFAULT_SETTINGS };
  let pendingModalConfirm = null;
  let lastGeneratedId = 0;

  /* DOM References */
  const dom = {
    root: document.documentElement,
    sidebar: document.getElementById("sidebar"),
    sidebarBackdrop: document.getElementById("sidebar-backdrop"),
    menuToggle: document.getElementById("menu-toggle"),
    sidebarClose: document.getElementById("sidebar-close"),
    navItems: document.querySelectorAll(".nav-item[data-nav]"),
    navCountAll: document.getElementById("nav-count-all"),
    navCountActive: document.getElementById("nav-count-active"),
    navCountCompleted: document.getElementById("nav-count-completed"),

    themeToggle: document.getElementById("theme-toggle"),
    mobileThemeToggle: document.getElementById("mobile-theme-toggle"),
    themeLabel: document.getElementById("theme-label"),
    themeOptionButtons: document.querySelectorAll("[data-theme-choice]"),

    dashboardView: document.getElementById("dashboard-view"),
    settingsView: document.getElementById("settings-view"),
    backToDashboardBtn: document.getElementById("back-to-dashboard-btn"),

    greeting: document.getElementById("greeting"),
    currentDate: document.getElementById("current-date"),
    heroAddBtn: document.getElementById("hero-add-btn"),

    statTotal: document.getElementById("stat-total"),
    statCompleted: document.getElementById("stat-completed"),
    statPending: document.getElementById("stat-pending"),

    progressPercent: document.getElementById("progress-percent"),
    progressTrack: document.getElementById("progress-bar-track"),
    progressFill: document.getElementById("progress-bar-fill"),
    progressCompletedCount: document.getElementById("progress-completed-count"),
    remainingCount: document.getElementById("remaining-count"),

    taskForm: document.getElementById("task-form"),
    taskInput: document.getElementById("task-input"),
    formFeedback: document.getElementById("form-feedback"),

    tasksHeading: document.getElementById("tasks-heading"),
    visibleCountPill: document.getElementById("visible-count-pill"),
    filterButtons: document.querySelectorAll(".filter-btn[data-filter]"),
    clearCompletedBtn: document.getElementById("clear-completed-btn"),
    taskList: document.getElementById("task-list"),

    emptyState: document.getElementById("empty-state"),
    emptyStateTitle: document.getElementById("empty-state-title"),
    emptyStateDesc: document.getElementById("empty-state-desc"),

    profileForm: document.getElementById("profile-form"),
    displayNameInput: document.getElementById("display-name-input"),
    confirmDeleteToggle: document.getElementById("confirm-delete-toggle"),
    storageStatusText: document.getElementById("storage-status-text"),
    settingsClearCompletedBtn: document.getElementById("settings-clear-completed-btn"),
    settingsResetAllBtn: document.getElementById("settings-reset-all-btn"),

    confirmModal: document.getElementById("confirm-modal"),
    modalTitle: document.getElementById("modal-title"),
    modalDesc: document.getElementById("modal-desc"),
    modalCancelBtn: document.getElementById("modal-cancel-btn"),
    modalConfirmBtn: document.getElementById("modal-confirm-btn"),

    toastContainer: document.getElementById("toast-container")
  };

  /* ------------------------------------------------------------------------
     Utility Helpers
     ------------------------------------------------------------------------ */

  function generateId() {
    const now = Date.now();
    lastGeneratedId = Math.max(now, lastGeneratedId + 1);
    return lastGeneratedId;
  }

  function formatTaskDate(timestamp) {
    if (!Number.isFinite(timestamp)) {
      return "Just now";
    }
    try {
      return new Intl.DateTimeFormat(undefined, {
        month: "short",
        day: "numeric",
        hour: "numeric",
        minute: "2-digit"
      }).format(new Date(timestamp));
    } catch {
      return "Saved task";
    }
  }

  function createSvgIcon(paths, size = 16) {
    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    svg.setAttribute("width", String(size));
    svg.setAttribute("height", String(size));
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("fill", "none");
    svg.setAttribute("stroke", "currentColor");
    svg.setAttribute("stroke-width", "2.1");
    svg.setAttribute("stroke-linecap", "round");
    svg.setAttribute("stroke-linejoin", "round");
    svg.setAttribute("aria-hidden", "true");

    paths.forEach((spec) => {
      const el = document.createElementNS(svgNS, spec.tag);
      Object.entries(spec.attrs).forEach(([key, val]) => {
        el.setAttribute(key, String(val));
      });
      svg.appendChild(el);
    });

    return svg;
  }

  /* ------------------------------------------------------------------------
     LocalStorage Persistence (Tasks, Theme, Settings)
     ------------------------------------------------------------------------ */

  function isValidTaskRecord(item) {
    return (
      item !== null &&
      typeof item === "object" &&
      typeof item.text === "string" &&
      item.text.trim().length > 0 &&
      typeof item.done === "boolean" &&
      Number.isFinite(Number(item.id))
    );
  }

  function load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.TASKS);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }

      const sanitized = parsed
        .filter(isValidTaskRecord)
        .map((item) => {
          const numericId = Number(item.id);
          if (numericId > lastGeneratedId) {
            lastGeneratedId = numericId;
          }
          return {
            id: numericId,
            text: item.text.trim(),
            done: Boolean(item.done),
            createdAt: Number.isFinite(Number(item.createdAt))
              ? Number(item.createdAt)
              : Date.now()
          };
        });

      return sanitized;
    } catch {
      return [];
    }
  }

  function save() {
    try {
      localStorage.setItem(STORAGE_KEYS.TASKS, JSON.stringify(tasks));
      return true;
    } catch {
      showToast("Unable to save changes to browser storage.", "warning");
      return false;
    }
  }

  function loadSettings() {
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SETTINGS);
      if (!raw) {
        return { ...DEFAULT_SETTINGS };
      }
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== "object") {
        return { ...DEFAULT_SETTINGS };
      }
      return {
        displayName: typeof parsed.displayName === "string" ? parsed.displayName.trim() : "",
        confirmDelete: Boolean(parsed.confirmDelete)
      };
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }

  function saveSettings() {
    try {
      localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(settings));
    } catch {
      /* Ignore storage failure */
    }
  }

  function loadTheme() {
    try {
      const savedTheme = localStorage.getItem(STORAGE_KEYS.THEME);
      if (savedTheme === "dark" || savedTheme === "light") {
        return savedTheme;
      }
    } catch {
      /* Fallback to light */
    }
    if (window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches) {
      return "dark";
    }
    return "light";
  }

  function applyTheme(theme) {
    const normalized = theme === "dark" ? "dark" : "light";
    dom.root.setAttribute("data-theme", normalized);

    const isDark = normalized === "dark";
    dom.themeToggle.setAttribute("aria-pressed", String(isDark));
    dom.themeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light theme" : "Switch to dark theme"
    );
    dom.themeLabel.textContent = isDark ? "Light Mode" : "Dark Mode";

    dom.mobileThemeToggle.setAttribute(
      "aria-label",
      isDark ? "Switch to light theme" : "Switch to dark theme"
    );

    dom.themeOptionButtons.forEach((btn) => {
      btn.classList.toggle("is-selected", btn.dataset.themeChoice === normalized);
    });

    try {
      localStorage.setItem(STORAGE_KEYS.THEME, normalized);
    } catch {
      /* Ignore storage failure */
    }
  }

  /* ------------------------------------------------------------------------
     Dashboard Header, Greeting & View Navigation
     ------------------------------------------------------------------------ */

  function updateHeaderGreeting() {
    const now = new Date();
    const hour = now.getHours();
    let baseGreeting = "Good evening";
    if (hour < 12) {
      baseGreeting = "Good morning";
    } else if (hour < 17) {
      baseGreeting = "Good afternoon";
    }

    dom.greeting.textContent = settings.displayName
      ? `${baseGreeting}, ${settings.displayName}`
      : baseGreeting;

    try {
      dom.currentDate.textContent = new Intl.DateTimeFormat(undefined, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric"
      }).format(now);
    } catch {
      dom.currentDate.textContent = now.toDateString();
    }
  }

  function setView(viewName) {
    currentView = viewName === "settings" ? "settings" : "dashboard";
    const isSettings = currentView === "settings";

    dom.dashboardView.hidden = isSettings;
    dom.settingsView.hidden = !isSettings;

    updateNavHighlight();
    closeMobileSidebar();
  }

  function updateNavHighlight() {
    dom.navItems.forEach((item) => {
      const target = item.dataset.nav;
      let isActive = false;

      if (currentView === "settings") {
        isActive = target === "settings";
      } else if (target === "dashboard" && currentFilter === "all") {
        isActive = !item.dataset.explicitAllActive;
      } else if (target === currentFilter) {
        isActive = target !== "all" || Boolean(item.dataset.explicitAllActive);
      }

      item.classList.toggle("is-active", isActive);
      if (isActive) {
        item.setAttribute("aria-current", "page");
      } else {
        item.removeAttribute("aria-current");
      }
    });
  }

  function openMobileSidebar() {
    dom.sidebar.classList.add("is-open");
    dom.sidebarBackdrop.hidden = false;
    dom.menuToggle.setAttribute("aria-expanded", "true");
  }

  function closeMobileSidebar() {
    dom.sidebar.classList.remove("is-open");
    dom.sidebarBackdrop.hidden = true;
    dom.menuToggle.setAttribute("aria-expanded", "false");
  }

  /* ------------------------------------------------------------------------
     Statistics & Progress Updates
     ------------------------------------------------------------------------ */

  function updateStatistics() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.done).length;
    const pending = total - completed;

    dom.statTotal.textContent = String(total);
    dom.statCompleted.textContent = String(completed);
    dom.statPending.textContent = String(pending);

    dom.navCountAll.textContent = String(total);
    dom.navCountActive.textContent = String(pending);
    dom.navCountCompleted.textContent = String(completed);

    dom.clearCompletedBtn.disabled = completed === 0;
    dom.settingsClearCompletedBtn.disabled = completed === 0;
    dom.settingsResetAllBtn.disabled = total === 0;

    dom.storageStatusText.textContent =
      total === 1
        ? "1 task stored locally"
        : `${total} tasks stored locally`;
  }

  function updateProgress() {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.done).length;
    const remaining = total - completed;
    const percentage = total === 0 ? 0 : Math.round((completed / total) * 100);

    dom.progressPercent.textContent = `${percentage}%`;
    dom.progressFill.style.width = `${percentage}%`;
    dom.progressFill.classList.toggle("is-complete", total > 0 && percentage === 100);
    dom.progressTrack.setAttribute("aria-valuenow", String(percentage));

    dom.progressCompletedCount.textContent = `${completed} completed`;
    dom.remainingCount.textContent =
      remaining === 1 ? "1 task left" : `${remaining} tasks left`;
  }

  /* ------------------------------------------------------------------------
     Filtering & Rendering (Single Source of Truth)
     ------------------------------------------------------------------------ */

  function getFilteredTasks() {
    if (currentFilter === "active") {
      return tasks.filter((t) => !t.done);
    }
    if (currentFilter === "completed") {
      return tasks.filter((t) => t.done);
    }
    return tasks;
  }

  function filterTasks(filter) {
    if (filter !== "all" && filter !== "active" && filter !== "completed") {
      return;
    }
    currentFilter = filter;
    editingTaskId = null;

    dom.filterButtons.forEach((btn) => {
      const active = btn.dataset.filter === currentFilter;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-selected", String(active));
    });

    const headings = {
      all: "All Tasks",
      active: "Active Tasks",
      completed: "Completed Tasks"
    };
    dom.tasksHeading.textContent = headings[currentFilter];

    updateNavHighlight();
    render();
  }

  function updateEmptyState(visibleCount) {
    if (visibleCount > 0) {
      dom.emptyState.hidden = true;
      return;
    }

    dom.emptyState.hidden = false;

    if (tasks.length === 0) {
      dom.emptyStateTitle.textContent = "No tasks yet";
      dom.emptyStateDesc.textContent =
        "Add your first task above to get started and track your daily progress.";
      return;
    }

    if (currentFilter === "active") {
      dom.emptyStateTitle.textContent = "All caught up";
      dom.emptyStateDesc.textContent =
        "You have no active tasks remaining. Enjoy the momentum or add a new goal.";
      return;
    }

    if (currentFilter === "completed") {
      dom.emptyStateTitle.textContent = "No completed tasks yet";
      dom.emptyStateDesc.textContent =
        "Mark a task as complete to see your finished work here.";
      return;
    }

    dom.emptyStateTitle.textContent = "Nothing to show";
    dom.emptyStateDesc.textContent = "Try switching filters or adding a new task.";
  }

  function createTaskElement(task) {
    const li = document.createElement("li");
    li.className = "task-item";
    if (task.done) {
      li.classList.add("is-done");
    }
    li.dataset.id = String(task.id);

    if (editingTaskId === task.id) {
      li.classList.add("is-editing");

      const editForm = document.createElement("form");
      editForm.className = "task-edit-form";
      editForm.setAttribute("novalidate", "");

      const editLabel = document.createElement("label");
      editLabel.className = "sr-only";
      editLabel.htmlFor = `edit-input-${task.id}`;
      editLabel.textContent = "Edit task title";

      const editInput = document.createElement("input");
      editInput.type = "text";
      editInput.id = `edit-input-${task.id}`;
      editInput.className = "task-edit-input";
      editInput.maxLength = 240;
      editInput.value = task.text;

      const actions = document.createElement("div");
      actions.className = "task-edit-actions";

      const saveBtn = document.createElement("button");
      saveBtn.type = "submit";
      saveBtn.className = "btn btn-primary btn-sm";
      saveBtn.textContent = "Save";

      const cancelBtn = document.createElement("button");
      cancelBtn.type = "button";
      cancelBtn.className = "btn btn-secondary btn-sm";
      cancelBtn.dataset.action = "cancel-edit";
      cancelBtn.textContent = "Cancel";

      actions.append(saveBtn, cancelBtn);
      editForm.append(editLabel, editInput, actions);
      li.append(editForm);

      return li;
    }

    const main = document.createElement("div");
    main.className = "task-main";

    const toggleBtn = document.createElement("button");
    toggleBtn.type = "button";
    toggleBtn.className = "task-toggle-btn";
    toggleBtn.dataset.action = "toggle";
    toggleBtn.setAttribute("aria-pressed", String(task.done));
    toggleBtn.setAttribute(
      "aria-label",
      task.done ? `Mark "${task.text}" as incomplete` : `Mark "${task.text}" as complete`
    );
    toggleBtn.append(
      createSvgIcon(
        [{ tag: "polyline", attrs: { points: "20 6 9 17 4 12" } }],
        14
      )
    );

    const content = document.createElement("div");
    content.className = "task-content";

    const label = document.createElement("span");
    label.className = "task-text";
    label.textContent = task.text; // Safe against HTML injection

    const meta = document.createElement("span");
    meta.className = "task-meta";
    meta.textContent = `Added ${formatTaskDate(task.createdAt)}`;

    content.append(label, meta);
    main.append(toggleBtn, content);

    const actions = document.createElement("div");
    actions.className = "task-actions";

    const editBtn = document.createElement("button");
    editBtn.type = "button";
    editBtn.className = "task-action-btn";
    editBtn.dataset.action = "edit";
    editBtn.setAttribute("aria-label", `Edit "${task.text}"`);
    editBtn.append(
      createSvgIcon(
        [
          { tag: "path", attrs: { d: "M12 20h9" } },
          { tag: "path", attrs: { d: "M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z" } }
        ],
        14
      )
    );
    const editBtnText = document.createElement("span");
    editBtnText.textContent = "Edit";
    editBtn.append(editBtnText);

    const deleteBtn = document.createElement("button");
    deleteBtn.type = "button";
    deleteBtn.className = "task-action-btn is-delete";
    deleteBtn.dataset.action = "delete";
    deleteBtn.setAttribute("aria-label", `Delete "${task.text}"`);
    deleteBtn.append(
      createSvgIcon(
        [
          { tag: "polyline", attrs: { points: "3 6 5 6 21 6" } },
          { tag: "path", attrs: { d: "M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" } }
        ],
        14
      )
    );
    const deleteBtnText = document.createElement("span");
    deleteBtnText.textContent = "Delete";
    deleteBtn.append(deleteBtnText);

    actions.append(editBtn, deleteBtn);
    li.append(main, actions);

    return li;
  }

  function render() {
    const visibleTasks = getFilteredTasks();
    const fragment = document.createDocumentFragment();

    visibleTasks.forEach((task) => {
      fragment.append(createTaskElement(task));
    });

    dom.taskList.replaceChildren(fragment);

    dom.visibleCountPill.textContent =
      visibleTasks.length === 1 ? "1 item" : `${visibleTasks.length} items`;

    updateEmptyState(visibleTasks.length);
    updateStatistics();
    updateProgress();

    if (editingTaskId !== null) {
      const editInput = document.getElementById(`edit-input-${editingTaskId}`);
      if (editInput) {
        editInput.focus();
        editInput.setSelectionRange(editInput.value.length, editInput.value.length);
      }
    }
  }

  /* ------------------------------------------------------------------------
     Task CRUD Operations
     ------------------------------------------------------------------------ */

  function clearFormValidation() {
    dom.taskInput.classList.remove("is-invalid");
    dom.formFeedback.textContent = "";
  }

  function addTask(rawText) {
    const text = typeof rawText === "string" ? rawText.trim() : "";

    if (!text) {
      dom.taskInput.classList.add("is-invalid");
      dom.formFeedback.textContent = "Please enter a task description before adding.";
      dom.taskInput.focus();
      return false;
    }

    clearFormValidation();

    const newTask = {
      id: generateId(),
      text,
      done: false,
      createdAt: Date.now()
    };

    tasks.push(newTask);
    dom.taskInput.value = "";
    save();
    render();
    showToast("Task added", "success");
    return true;
  }

  function toggleTask(id) {
    const target = tasks.find((t) => t.id === id);
    if (!target) {
      return;
    }

    target.done = !target.done;
    save();
    render();
    showToast(
      target.done ? "Task completed" : "Task marked as active",
      target.done ? "success" : "info"
    );
  }

  function performDeleteTask(id) {
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) {
      return;
    }

    const removedTask = tasks[index];
    tasks = tasks.filter((t) => t.id !== id);
    if (editingTaskId === id) {
      editingTaskId = null;
    }

    save();
    render();

    showToast("Task deleted", "info", {
      label: "Undo",
      onClick: () => {
        const insertIndex = Math.min(index, tasks.length);
        tasks.splice(insertIndex, 0, removedTask);
        save();
        render();
        showToast("Task restored", "success");
      }
    });
  }

  function deleteTask(id) {
    const target = tasks.find((t) => t.id === id);
    if (!target) {
      return;
    }

    if (settings.confirmDelete) {
      openConfirmModal(
        "Delete Task",
        `Remove "${target.text}" from your task list?`,
        () => performDeleteTask(id)
      );
      return;
    }

    performDeleteTask(id);
  }

  function editTask(id, newText) {
    if (typeof newText === "undefined") {
      editingTaskId = id;
      render();
      return;
    }

    const trimmed = typeof newText === "string" ? newText.trim() : "";
    if (!trimmed) {
      showToast("Task title cannot be empty.", "warning");
      const activeEditInput = document.getElementById(`edit-input-${id}`);
      if (activeEditInput) {
        activeEditInput.focus();
      }
      return false;
    }

    const target = tasks.find((t) => t.id === id);
    if (!target) {
      editingTaskId = null;
      render();
      return false;
    }

    const changed = target.text !== trimmed;
    target.text = trimmed;
    editingTaskId = null;
    save();
    render();

    if (changed) {
      showToast("Task updated", "success");
    }
    return true;
  }

  function performClearCompleted() {
    const completedBackup = tasks.filter((t) => t.done);
    if (completedBackup.length === 0) {
      return;
    }

    tasks = tasks.filter((t) => !t.done);
    save();
    render();

    showToast("Completed tasks cleared", "info", {
      label: "Undo",
      onClick: () => {
        tasks = tasks.concat(completedBackup).sort((a, b) => a.createdAt - b.createdAt);
        save();
        render();
        showToast("Completed tasks restored", "success");
      }
    });
  }

  function clearCompleted() {
    const completedCount = tasks.filter((t) => t.done).length;
    if (completedCount === 0) {
      return;
    }

    if (settings.confirmDelete) {
      openConfirmModal(
        "Clear Completed Tasks",
        `Remove ${completedCount} completed ${completedCount === 1 ? "task" : "tasks"}?`,
        performClearCompleted
      );
      return;
    }

    performClearCompleted();
  }

  /* ------------------------------------------------------------------------
     Modal & Toast Notifications
     ------------------------------------------------------------------------ */

  function openConfirmModal(title, description, onConfirm) {
    dom.modalTitle.textContent = title;
    dom.modalDesc.textContent = description;
    pendingModalConfirm = onConfirm;
    dom.confirmModal.hidden = false;
    dom.modalConfirmBtn.focus();
  }

  function closeConfirmModal() {
    dom.confirmModal.hidden = true;
    pendingModalConfirm = null;
  }

  function showToast(message, type = "info", action = null) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.dataset.type = type;
    toast.setAttribute("role", "status");

    const body = document.createElement("div");
    body.className = "toast-body";

    const dot = document.createElement("span");
    dot.className = "toast-dot";
    dot.setAttribute("aria-hidden", "true");

    const text = document.createElement("span");
    text.textContent = message;

    body.append(dot, text);
    toast.append(body);

    let dismissed = false;
    const dismiss = () => {
      if (dismissed) {
        return;
      }
      dismissed = true;
      toast.remove();
    };

    if (action && typeof action.onClick === "function") {
      const actionBtn = document.createElement("button");
      actionBtn.type = "button";
      actionBtn.className = "toast-action-btn";
      actionBtn.textContent = action.label;
      actionBtn.addEventListener("click", () => {
        action.onClick();
        dismiss();
      });
      toast.append(actionBtn);
    }

    dom.toastContainer.append(toast);

    while (dom.toastContainer.children.length > 3) {
      dom.toastContainer.firstElementChild.remove();
    }

    const duration = action ? 5000 : 3200;
    window.setTimeout(dismiss, duration);
  }

  /* ------------------------------------------------------------------------
     Event Listeners & Initialization
     ------------------------------------------------------------------------ */

  function bindEvents() {
    /* Add Task Form */
    dom.taskForm.addEventListener("submit", (e) => {
      e.preventDefault();
      addTask(dom.taskInput.value);
    });

    dom.taskInput.addEventListener("input", () => {
      if (dom.taskInput.value.trim().length > 0) {
        clearFormValidation();
      }
    });

    /* Hero Add Task CTA */
    dom.heroAddBtn.addEventListener("click", () => {
      if (currentView !== "dashboard") {
        setView("dashboard");
      }
      dom.taskInput.focus();
      dom.taskInput.scrollIntoView({ behavior: "smooth", block: "center" });
    });

    /* Event Delegation on Task List */
    dom.taskList.addEventListener("click", (e) => {
      const actionBtn = e.target.closest("[data-action]");
      if (!actionBtn) {
        return;
      }

      const taskItem = actionBtn.closest("li[data-id]");
      if (!taskItem) {
        return;
      }

      const id = Number(taskItem.dataset.id);
      const action = actionBtn.dataset.action;

      if (action === "toggle") {
        toggleTask(id);
      } else if (action === "edit") {
        editTask(id);
      } else if (action === "cancel-edit") {
        editingTaskId = null;
        render();
      } else if (action === "delete") {
        deleteTask(id);
      }
    });

    dom.taskList.addEventListener("submit", (e) => {
      const editForm = e.target.closest(".task-edit-form");
      if (!editForm) {
        return;
      }
      e.preventDefault();
      const taskItem = editForm.closest("li[data-id]");
      if (!taskItem) {
        return;
      }
      const id = Number(taskItem.dataset.id);
      const input = editForm.querySelector(".task-edit-input");
      if (input) {
        editTask(id, input.value);
      }
    });

    dom.taskList.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && e.target.classList.contains("task-edit-input")) {
        editingTaskId = null;
        render();
      }
    });

    /* Filter Tabs */
    dom.filterButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        dom.navItems.forEach((n) => delete n.dataset.explicitAllActive);
        filterTasks(btn.dataset.filter);
      });
    });

    /* Clear Completed */
    dom.clearCompletedBtn.addEventListener("click", clearCompleted);
    dom.settingsClearCompletedBtn.addEventListener("click", clearCompleted);

    /* Sidebar Navigation */
    dom.navItems.forEach((item) => {
      item.addEventListener("click", () => {
        const navTarget = item.dataset.nav;
        dom.navItems.forEach((n) => delete n.dataset.explicitAllActive);

        if (navTarget === "settings") {
          setView("settings");
          return;
        }

        if (navTarget === "dashboard") {
          setView("dashboard");
          filterTasks("all");
          return;
        }

        if (navTarget === "all" || navTarget === "active" || navTarget === "completed") {
          if (navTarget === "all") {
            item.dataset.explicitAllActive = "true";
          }
          setView("dashboard");
          filterTasks(navTarget);
        }
      });
    });

    dom.backToDashboardBtn.addEventListener("click", () => {
      setView("dashboard");
    });

    /* Mobile Drawer */
    dom.menuToggle.addEventListener("click", openMobileSidebar);
    dom.sidebarClose.addEventListener("click", closeMobileSidebar);
    dom.sidebarBackdrop.addEventListener("click", closeMobileSidebar);

    /* Theme Toggles */
    const toggleCurrentTheme = () => {
      const current = dom.root.getAttribute("data-theme");
      applyTheme(current === "dark" ? "light" : "dark");
    };

    dom.themeToggle.addEventListener("click", toggleCurrentTheme);
    dom.mobileThemeToggle.addEventListener("click", toggleCurrentTheme);
    dom.themeOptionButtons.forEach((btn) => {
      btn.addEventListener("click", () => {
        applyTheme(btn.dataset.themeChoice);
      });
    });

    /* Settings Controls */
    dom.profileForm.addEventListener("submit", (e) => {
      e.preventDefault();
      settings.displayName = dom.displayNameInput.value.trim();
      saveSettings();
      updateHeaderGreeting();
      showToast("Greeting updated", "success");
    });

    dom.confirmDeleteToggle.addEventListener("change", () => {
      settings.confirmDelete = dom.confirmDeleteToggle.checked;
      saveSettings();
      showToast(
        settings.confirmDelete
          ? "Delete confirmation enabled"
          : "Delete confirmation disabled",
        "info"
      );
    });

    dom.settingsResetAllBtn.addEventListener("click", () => {
      if (tasks.length === 0) {
        return;
      }
      openConfirmModal(
        "Delete All Tasks",
        "This will permanently remove every task from your browser storage. Continue?",
        () => {
          tasks = [];
          editingTaskId = null;
          save();
          render();
          showToast("All tasks deleted", "info");
        }
      );
    });

    /* Confirmation Modal */
    dom.modalCancelBtn.addEventListener("click", closeConfirmModal);
    dom.modalConfirmBtn.addEventListener("click", () => {
      const action = pendingModalConfirm;
      closeConfirmModal();
      if (typeof action === "function") {
        action();
      }
    });

    dom.confirmModal.addEventListener("click", (e) => {
      if (e.target === dom.confirmModal) {
        closeConfirmModal();
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        if (!dom.confirmModal.hidden) {
          closeConfirmModal();
        } else if (dom.sidebar.classList.contains("is-open")) {
          closeMobileSidebar();
        }
      }
    });
  }

  function initializeApp() {
    settings = loadSettings();
    dom.displayNameInput.value = settings.displayName;
    dom.confirmDeleteToggle.checked = settings.confirmDelete;

    applyTheme(loadTheme());
    updateHeaderGreeting();

    tasks = load();
    bindEvents();
    render();
  }

  initializeApp();
})();
