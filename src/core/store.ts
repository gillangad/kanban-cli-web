import type { KanbanBoard, Column, Task } from "./types.ts";
import * as fs from "node:fs/promises";
import * as path from "node:path";
import { notifyWebClients } from "./notify.ts";

function getDataDir(): string {
  return process.env.DATA_DIR || path.join(process.cwd(), "data");
}

function getKanbanFile(): string {
  return process.env.KANBAN_FILE || path.join(getDataDir(), "kanban.json");
}

function generateId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function getDefaultBoard(): KanbanBoard {
  return {
    columns: [
      { id: "col_todo", name: "To Do", order: 0 },
      { id: "col_inprogress", name: "In Progress", order: 1 },
      { id: "col_done", name: "Done", order: 2 }
    ],
    tasks: []
  };
}

export async function ensureDataFile(): Promise<void> {
  const dataDir = getDataDir();
  const kanbanFile = getKanbanFile();
  try {
    await fs.access(kanbanFile);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
    await fs.writeFile(kanbanFile, JSON.stringify(getDefaultBoard(), null, 2));
  }
}

export async function loadBoard(): Promise<KanbanBoard> {
  const kanbanFile = getKanbanFile();
  try {
    const content = await fs.readFile(kanbanFile, "utf-8");
    return JSON.parse(content);
  } catch (error) {
    throw new Error(`Failed to load kanban board: ${(error as Error).message}`);
  }
}

export async function saveBoard(board: KanbanBoard): Promise<void> {
  const kanbanFile = getKanbanFile();
  try {
    await fs.writeFile(kanbanFile, JSON.stringify(board, null, 2));
  } catch (error) {
    throw new Error(`Failed to save kanban board: ${(error as Error).message}`);
  }
}

export async function initBoard(): Promise<KanbanBoard> {
  await ensureDataFile();
  return await loadBoard();
}

export async function addTask(columnId: string, title: string, description: string = "", priority: Task["priority"] = "medium"): Promise<Task> {
  if (!title || title.trim() === "") {
    throw new Error("Task title is required");
  }

  const board = await loadBoard();
  
  const column = board.columns.find(col => col.id === columnId);
  if (!column) {
    throw new Error(`Column '${columnId}' not found`);
  }

  const now = new Date().toISOString();
  const newTask: Task = {
    id: generateId("task"),
    columnId,
    title,
    description,
    priority,
    dueDate: null,
    order: board.tasks.filter(t => t.columnId === columnId).length,
    createdAt: now,
    updatedAt: now
  };

  board.tasks.push(newTask);
  await saveBoard(board);
  
  notifyWebClients("TASK_CREATED", newTask);
  
  return newTask;
}

export async function updateTask(taskId: string, updates: Partial<Pick<Task, "title" | "description" | "priority" | "dueDate">>): Promise<Task> {
  const board = await loadBoard();
  const taskIndex = board.tasks.findIndex(t => t.id === taskId);
  
  if (taskIndex === -1) {
    throw new Error(`Task '${taskId}' not found`);
  }

  const task = board.tasks[taskIndex];
  const updatedTask: Task = {
    ...task,
    ...updates,
    updatedAt: new Date().toISOString()
  };

  board.tasks[taskIndex] = updatedTask;
  await saveBoard(board);
  
  notifyWebClients("TASK_UPDATED", updatedTask);
  
  return updatedTask;
}

export async function deleteTask(taskId: string): Promise<void> {
  const board = await loadBoard();
  const initialLength = board.tasks.length;
  board.tasks = board.tasks.filter(t => t.id !== taskId);
  
  if (board.tasks.length === initialLength) {
    throw new Error(`Task '${taskId}' not found`);
  }

  await saveBoard(board);
  
  notifyWebClients("TASK_DELETED", { taskId });
}

export async function moveTask(taskId: string, newColumnId: string): Promise<Task> {
  const board = await loadBoard();
  const taskIndex = board.tasks.findIndex(t => t.id === taskId);
  
  if (taskIndex === -1) {
    throw new Error(`Task '${taskId}' not found`);
  }

  const column = board.columns.find(col => col.id === newColumnId);
  if (!column) {
    throw new Error(`Column '${newColumnId}' not found`);
  }

  const task = board.tasks[taskIndex];
  const oldOrder = task.order;
  
  const tasksInOldColumn = board.tasks.filter(t => t.columnId === task.columnId && t.id !== taskId);
  tasksInOldColumn.forEach(t => {
    if (t.order > oldOrder) t.order--;
  });

  const tasksInNewColumn = board.tasks.filter(t => t.columnId === newColumnId);
  task.columnId = newColumnId;
  task.order = tasksInNewColumn.length;
  task.updatedAt = new Date().toISOString();

  await saveBoard(board);
  
  notifyWebClients("TASK_MOVED", task);
  
  return task;
}

export async function getBoard(): Promise<KanbanBoard> {
  return await loadBoard();
}

export async function getTasks(columnId?: string): Promise<Task[]> {
  const board = await loadBoard();
  if (columnId) {
    return board.tasks.filter(t => t.columnId === columnId).sort((a, b) => a.order - b.order);
  }
  return board.tasks.sort((a, b) => a.order - b.order);
}

export async function getColumns(): Promise<Column[]> {
  const board = await loadBoard();
  return board.columns.sort((a, b) => a.order - b.order);
}
