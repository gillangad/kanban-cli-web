import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import {
  initBoard,
  addTask,
  updateTask,
  deleteTask,
  moveTask,
  getBoard,
  getTasks,
  getColumns
} from "../src/core/store.ts";
import * as fs from "node:fs/promises";
import * as path from "node:path";

const TEST_DIR = path.join(process.cwd(), "test_data_store");
const TEST_FILE = path.join(TEST_DIR, "kanban.json");

function setupTestEnv() {
  process.env.KANBAN_FILE = TEST_FILE;
  process.env.DATA_DIR = TEST_DIR;
}

async function cleanupTestEnv() {
  try {
    await fs.rm(TEST_DIR, { recursive: true, force: true });
  } catch {
    // Ignore cleanup errors
  }
}

async function createTestFile(content: string) {
  await fs.mkdir(TEST_DIR, { recursive: true });
  await fs.writeFile(TEST_FILE, content);
}

describe("Store", () => {
  beforeEach(async () => {
    setupTestEnv();
    await cleanupTestEnv();
  });

  afterEach(async () => {
    await cleanupTestEnv();
  });

  describe("initBoard", () => {
    it("should create a new board with default columns", async () => {
      const board = await initBoard();

      expect(board.columns).toHaveLength(3);
      expect(board.columns[0].name).toBe("To Do");
      expect(board.columns[1].name).toBe("In Progress");
      expect(board.columns[2].name).toBe("Done");
      expect(board.tasks).toHaveLength(0);
    });

    it("should load existing board if file exists", async () => {
      const existingBoard = {
        columns: [{ id: "custom_col", name: "Custom", order: 0 }],
        tasks: []
      };
      await createTestFile(JSON.stringify(existingBoard));

      const board = await initBoard();

      expect(board.columns).toHaveLength(1);
      expect(board.columns[0].name).toBe("Custom");
    });
  });

  describe("addTask", () => {
    it("should add a task to a column", async () => {
      await initBoard();
      const task = await addTask("col_todo", "Test task");

      expect(task.title).toBe("Test task");
      expect(task.columnId).toBe("col_todo");
      expect(task.priority).toBe("medium");
      expect(task.order).toBe(0);
      expect(task.id).toMatch(/^task_/);
    });

    it("should throw error for invalid column", async () => {
      await initBoard();

      await expect(addTask("invalid_col", "Test")).rejects.toThrow("Column 'invalid_col' not found");
    });

    it("should throw error for empty title", async () => {
      await initBoard();

      await expect(addTask("col_todo", "")).rejects.toThrow("Task title is required");
    });
  });

  describe("updateTask", () => {
    it("should update task title and priority", async () => {
      await initBoard();
      const task = await addTask("col_todo", "Original title");

      const updated = await updateTask(task.id, {
        title: "New title",
        priority: "high"
      });

      expect(updated.title).toBe("New title");
      expect(updated.priority).toBe("high");
      expect(updated.description).toBe("");
    });

    it("should throw error for invalid task id", async () => {
      await initBoard();

      await expect(updateTask("invalid_id", { title: "Test" })).rejects.toThrow("Task 'invalid_id' not found");
    });
  });

  describe("deleteTask", () => {
    it("should delete a task", async () => {
      await initBoard();
      const task = await addTask("col_todo", "To delete");

      await deleteTask(task.id);

      const board = await getBoard();
      expect(board.tasks).toHaveLength(0);
    });

    it("should throw error for invalid task id", async () => {
      await initBoard();

      await expect(deleteTask("invalid_id")).rejects.toThrow("Task 'invalid_id' not found");
    });
  });

  describe("moveTask", () => {
    it("should move task to another column", async () => {
      await initBoard();
      const task = await addTask("col_todo", "To move");

      const moved = await moveTask(task.id, "col_done");

      expect(moved.columnId).toBe("col_done");
      expect(moved.order).toBe(0);
    });

    it("should throw error for invalid column", async () => {
      await initBoard();
      const task = await addTask("col_todo", "Test");

      await expect(moveTask(task.id, "invalid_col")).rejects.toThrow("Column 'invalid_col' not found");
    });
  });

  describe("getBoard", () => {
    it("should return the full board", async () => {
      await initBoard();
      const board = await getBoard();

      expect(board.columns).toHaveLength(3);
      expect(board.tasks).toBeInstanceOf(Array);
    });
  });

  describe("getTasks", () => {
    it("should return all tasks", async () => {
      await initBoard();
      await addTask("col_todo", "Task 1");
      await addTask("col_todo", "Task 2");

      const tasks = await getTasks();

      expect(tasks).toHaveLength(2);
    });

    it("should return tasks for specific column", async () => {
      await initBoard();
      await addTask("col_todo", "Task 1");
      await addTask("col_done", "Task 2");

      const tasks = await getTasks("col_todo");

      expect(tasks).toHaveLength(1);
      expect(tasks[0].columnId).toBe("col_todo");
    });
  });

  describe("getColumns", () => {
    it("should return all columns", async () => {
      await initBoard();
      const columns = await getColumns();

      expect(columns).toHaveLength(3);
      expect(columns[0].name).toBe("To Do");
      expect(columns[1].name).toBe("In Progress");
      expect(columns[2].name).toBe("Done");
    });
  });
});
