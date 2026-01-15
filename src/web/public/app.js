let boardData = { columns: [], tasks: [] };
let ws = null;

const API_BASE = "/api";

function connectWebSocket() {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const wsUrl = `${protocol}//${window.location.host}`;

  ws = new WebSocket(wsUrl);

  ws.onopen = () => {
    console.log("WebSocket connected");
  };

  ws.onmessage = (event) => {
    const message = JSON.parse(event.data);
    console.log("Received update:", message);

    switch (message.type) {
      case "TASK_CREATED":
        boardData.tasks.push(message.data);
        renderBoard();
        break;
      case "TASK_UPDATED":
        const updatedTask = boardData.tasks.find(t => t.id === message.data.id);
        if (updatedTask) {
          Object.assign(updatedTask, message.data);
          renderBoard();
        }
        break;
      case "TASK_MOVED":
        const movedTask = boardData.tasks.find(t => t.id === message.data.id);
        if (movedTask) {
          Object.assign(movedTask, message.data);
          renderBoard();
        }
        break;
      case "TASK_DELETED":
        boardData.tasks = boardData.tasks.filter(t => t.id !== message.data.taskId);
        renderBoard();
        break;
    }
  };

  ws.onclose = () => {
    console.log("WebSocket disconnected, reconnecting in 3s...");
    setTimeout(connectWebSocket, 3000);
  };

  ws.onerror = (error) => {
    console.error("WebSocket error:", error);
  };
}

async function fetchBoard() {
  const response = await fetch(`${API_BASE}/kanban`);
  if (!response.ok) throw new Error("Failed to load board");
  return await response.json();
}

async function createTask(task) {
  const response = await fetch(`${API_BASE}/tasks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(task)
  });
  if (!response.ok) throw new Error("Failed to create task");
  return await response.json();
}

async function updateTask(taskId, updates) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(updates)
  });
  if (!response.ok) throw new Error("Failed to update task");
  return await response.json();
}

async function moveTask(taskId, columnId) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}/move`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ columnId })
  });
  if (!response.ok) throw new Error("Failed to move task");
  return await response.json();
}

async function deleteTask(taskId) {
  const response = await fetch(`${API_BASE}/tasks/${taskId}`, {
    method: "DELETE"
  });
  if (!response.ok) throw new Error("Failed to delete task");
}

function renderBoard() {
  const board = document.getElementById("board");
  board.innerHTML = "";

  boardData.columns.forEach(column => {
    const columnDiv = document.createElement("div");
    columnDiv.className = "column";
    columnDiv.dataset.columnId = column.id;

    const tasks = boardData.tasks
      .filter(task => task.columnId === column.id)
      .sort((a, b) => a.order - b.order);

    columnDiv.innerHTML = `
      <div class="column-header">${column.name}</div>
      <div class="tasks" data-column-id="${column.id}">
        ${tasks.length === 0 ? '<div class="empty-column">No tasks</div>' : tasks.map(task => renderTask(task)).join("")}
      </div>
    `;

    board.appendChild(columnDiv);
  });

  setupDragAndDrop();
}

function renderTask(task) {
  const isOverdue = task.dueDate && new Date(task.dueDate) < new Date();
  
  return `
    <div class="task" draggable="true" data-task-id="${task.id}">
      <div class="task-title">${escapeHtml(task.title)}</div>
      ${task.description ? `<div class="task-description">${escapeHtml(task.description)}</div>` : ""}
      <div class="task-meta">
        <span class="priority ${task.priority}">${task.priority.charAt(0).toUpperCase() + task.priority.slice(1)}</span>
        ${task.dueDate ? `<span class="due-date ${isOverdue ? "overdue" : ""}">📅 ${task.dueDate}</span>` : ""}
      </div>
    </div>
  `;
}

function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

function setupDragAndDrop() {
  const tasks = document.querySelectorAll(".task");
  const taskContainers = document.querySelectorAll(".tasks");

  tasks.forEach(task => {
    task.addEventListener("dragstart", handleDragStart);
    task.addEventListener("dragend", handleDragEnd);
    task.addEventListener("click", handleTaskClick);
  });

  taskContainers.forEach(container => {
    container.addEventListener("dragover", handleDragOver);
    container.addEventListener("dragleave", handleDragLeave);
    container.addEventListener("drop", handleDrop);
  });
}

let draggedTask = null;
let draggedTaskId = null;

function handleDragStart(e) {
  draggedTask = e.target;
  draggedTaskId = e.target.dataset.taskId;
  e.target.classList.add("dragging");
  e.dataTransfer.effectAllowed = "move";
}

function handleDragEnd(e) {
  e.target.classList.remove("dragging");
  draggedTask = null;
  draggedTaskId = null;
}

function handleDragOver(e) {
  e.preventDefault();
  e.dataTransfer.dropEffect = "move";
  e.currentTarget.classList.add("drag-over");
}

function handleDragLeave(e) {
  e.currentTarget.classList.remove("drag-over");
}

async function handleDrop(e) {
  e.preventDefault();
  const container = e.target.closest(".tasks");
  if (!container || !draggedTaskId) return;

  container.classList.remove("drag-over");

  const newColumnId = container.dataset.columnId;
  const task = boardData.tasks.find(t => t.id === draggedTaskId);
  
  if (task && task.columnId !== newColumnId) {
    try {
      await moveTask(draggedTaskId, newColumnId);
      task.columnId = newColumnId;
      renderBoard();
    } catch (error) {
      console.error("Failed to move task:", error);
      alert("Failed to move task: " + error.message);
    }
  }
}

function handleTaskClick(e) {
  const taskElement = e.target.closest(".task");
  if (!taskElement) return;

  const taskId = taskElement.dataset.taskId;
  const task = boardData.tasks.find(t => t.id === taskId);
  
  if (task) {
    openTaskModal(task);
  }
}

function openTaskModal(task = null) {
  const modal = document.getElementById("taskModal");
  const form = document.getElementById("taskForm");
  const title = document.getElementById("modalTitle");
  const deleteBtn = document.getElementById("deleteBtn");
  const taskColumn = document.getElementById("taskColumn");

  form.reset();
  document.getElementById("taskId").value = task?.id || "";

  taskColumn.innerHTML = boardData.columns.map(col => 
    `<option value="${col.id}">${col.name}</option>`
  ).join("");

  if (task) {
    title.textContent = "Edit Task";
    document.getElementById("taskTitle").value = task.title;
    document.getElementById("taskDescription").value = task.description;
    taskColumn.value = task.columnId;
    document.getElementById("taskPriority").value = task.priority;
    document.getElementById("taskDueDate").value = task.dueDate || "";
    deleteBtn.classList.remove("hidden");
  } else {
    title.textContent = "Add Task";
    taskColumn.value = boardData.columns[0]?.id || "";
    deleteBtn.classList.add("hidden");
  }

  modal.classList.remove("hidden");
}

function closeTaskModal() {
  document.getElementById("taskModal").classList.add("hidden");
}

async function handleTaskSubmit(e) {
  e.preventDefault();
  
  const taskId = document.getElementById("taskId").value;
  const taskData = {
    columnId: document.getElementById("taskColumn").value,
    title: document.getElementById("taskTitle").value,
    description: document.getElementById("taskDescription").value,
    priority: document.getElementById("taskPriority").value,
    dueDate: document.getElementById("taskDueDate").value || null
  };

  try {
    if (taskId) {
      await updateTask(taskId, taskData);
      const task = boardData.tasks.find(t => t.id === taskId);
      Object.assign(task, taskData);
    } else {
      const newTask = await createTask(taskData);
      boardData.tasks.push(newTask);
    }

    closeTaskModal();
    renderBoard();
  } catch (error) {
    console.error("Failed to save task:", error);
    alert("Failed to save task: " + error.message);
  }
}

async function handleTaskDelete() {
  const taskId = document.getElementById("taskId").value;
  if (!taskId) return;

  if (confirm("Are you sure you want to delete this task?")) {
    try {
      await deleteTask(taskId);
      boardData.tasks = boardData.tasks.filter(t => t.id !== taskId);
      closeTaskModal();
      renderBoard();
    } catch (error) {
      console.error("Failed to delete task:", error);
      alert("Failed to delete task: " + error.message);
    }
  }
}

function setupEventListeners() {
  document.getElementById("addTaskBtn").addEventListener("click", () => openTaskModal());
  document.getElementById("cancelBtn").addEventListener("click", closeTaskModal);
  document.getElementById("taskForm").addEventListener("submit", handleTaskSubmit);
  document.getElementById("deleteBtn").addEventListener("click", handleTaskDelete);
  
  document.getElementById("taskModal").addEventListener("click", (e) => {
    if (e.target === e.currentTarget) closeTaskModal();
  });
}

async function init() {
  try {
    boardData = await fetchBoard();
    renderBoard();
    setupEventListeners();
    connectWebSocket();
  } catch (error) {
    console.error("Failed to initialize:", error);
    document.getElementById("board").innerHTML = `<p style="color: red;">Failed to load board: ${error.message}</p>`;
  }
}

init();
