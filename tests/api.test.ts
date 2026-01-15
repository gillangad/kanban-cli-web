import { describe, it, expect, beforeAll, afterAll } from "bun:test";
import { initBoard, addTask, getBoard } from "../src/core/store.ts";
import { serve } from "bun";
import * as fs from "node:fs/promises";
import * as path from "node:path";

const TEST_DIR = path.join(process.cwd(), "test_data_api");
const TEST_FILE = path.join(TEST_DIR, "kanban.json");
const PORT = 3001;
const BASE_URL = `http://localhost:${PORT}`;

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

let server: ReturnType<typeof serve>;

function startTestServer() {
  server = serve({
    port: PORT,
    async fetch(req) {
      const url = new URL(req.url);

      if (url.pathname === "/api/kanban" && req.method === "GET") {
        const board = await getBoard();
        return new Response(JSON.stringify(board), {
          headers: { "Content-Type": "application/json" }
        });
      }

      if (url.pathname === "/api/tasks" && req.method === "POST") {
        try {
          const body = await req.json();
          const task = await addTask(body.columnId, body.title, body.description, body.priority);
          return new Response(JSON.stringify(task), {
            status: 201,
            headers: { "Content-Type": "application/json" }
          });
        } catch (error) {
          return new Response(JSON.stringify({ error: (error as Error).message }), {
            status: 400,
            headers: { "Content-Type": "application/json" }
          });
        }
      }

      return new Response("Not found", { status: 404 });
    }
  });
}

async function waitForServer() {
  for (let i = 0; i < 10; i++) {
    try {
      await fetch(BASE_URL);
      return;
    } catch {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  throw new Error("Server failed to start");
}
}

describe("API Endpoints", () => {
  beforeAll(async () => {
    setupTestEnv();
    await cleanupTestEnv();
    startTestServer();
    await waitForServer();
    await initBoard();
  });

  afterAll(async () => {
    server.stop();
    await cleanupTestEnv();
  });

  describe("GET /api/kanban", () => {
    it("should return the full kanban board", async () => {
      const response = await fetch(`${BASE_URL}/api/kanban`);
      const data = await response.json();

      expect(response.status).toBe(200);
      expect(data.columns).toHaveLength(3);
      expect(data.columns[0].name).toBe("To Do");
      expect(data.tasks).toBeInstanceOf(Array);
    });
  });

  describe("POST /api/tasks", () => {
    it("should create a new task", async () => {
      const response = await fetch(`${BASE_URL}/api/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          columnId: "col_todo",
          title: "Test task",
          description: "Test description",
          priority: "high"
        })
      });

      const data = await response.json();

      expect(response.status).toBe(201);
      expect(data.title).toBe("Test task");
      expect(data.columnId).toBe("col_todo");
      expect(data.priority).toBe("high");
      expect(data.id).toMatch(/^task_/);
    });

    it("should require columnId and title", async () => {
      const response = await fetch(`${BASE_URL}/api/tasks`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: "Test task"
        })
      });

      expect(response.status).toBeGreaterThanOrEqual(400);
    });
  });
});
