import { describe, it, expect, beforeEach, afterEach } from "bun:test";
import { initBoard, addTask } from "../src/core/store.ts";
import * as fs from "node:fs/promises";
import * as path from "node:path";

const TEST_DIR = path.join(process.cwd(), "test_data_cli");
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

describe("CLI Commands", () => {
  beforeEach(async () => {
    setupTestEnv();
    await cleanupTestEnv();
  });

  afterEach(async () => {
    await cleanupTestEnv();
  });

  describe("init command", () => {
    it("should initialize the board", async () => {
      await initBoard();

      const board = await initBoard();
      expect(board.columns).toHaveLength(3);
      expect(board.tasks).toHaveLength(0);
    });
  });

  describe("add command", () => {
    it("should add a task", async () => {
      await initBoard();
      const task = await addTask("col_todo", "Test task");

      expect(task.title).toBe("Test task");
      expect(task.columnId).toBe("col_todo");
    });

    it("should require a title", async () => {
      await initBoard();

      await expect(addTask("col_todo", "")).rejects.toThrow();
    });
  });

  describe("list command", () => {
    it("should list all tasks", async () => {
      await initBoard();
      await addTask("col_todo", "Task 1");
      await addTask("col_todo", "Task 2");

      const board = await initBoard();
      const tasks = board.tasks;

      expect(tasks).toHaveLength(2);
    });
  });

  describe("columns command", () => {
    it("should list all columns", async () => {
      await initBoard();
      const board = await initBoard();
      const columns = board.columns;

      expect(columns).toHaveLength(3);
      expect(columns.map(c => c.name)).toEqual(["To Do", "In Progress", "Done"]);
    });
  });
});
