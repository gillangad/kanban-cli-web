import type { KanbanBoard, Task, Priority } from "../core/types.ts";
import { getBoard, addTask, updateTask, deleteTask, moveTask } from "../core/store.ts";
import { serve } from "bun";
import { addClient, removeClient } from "./websocket.ts";

const CONTENT_TYPES: Record<string, string> = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "application/javascript",
  ".json": "application/json"
};

function getContentType(path: string): string {
  const ext = path.substring(path.lastIndexOf("."));
  return CONTENT_TYPES[ext] || "text/plain";
}

function sendJSON(data: unknown, status: number = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

function sendError(message: string, status: number = 400): Response {
  return new Response(JSON.stringify({ error: message }), {
    status,
    headers: { "Content-Type": "application/json" }
  });
}

export async function startServer(port: number = 3000) {
  const server = serve({
    port,
    websocket: {
      open(ws) {
        addClient(ws);
      },
      close(ws) {
        removeClient(ws);
      },
      message(ws, message) {
        console.log("Received message:", message);
      }
    },
    async fetch(req) {
      const url = new URL(req.url);
      const pathname = url.pathname;

      console.log(`${req.method} ${pathname}`);

      if (pathname === "/") {
        const html = await Bun.file("src/web/public/index.html").text();
        return new Response(html, {
          headers: { "Content-Type": "text/html" }
        });
      }

      if (pathname.startsWith("/api/")) {
        try {
          if (pathname === "/api/kanban" && req.method === "GET") {
            const board = await getBoard();
            return sendJSON(board);
          }

          if (pathname === "/api/tasks" && req.method === "POST") {
            const body = await req.json() as { columnId: string; title: string; description?: string; priority?: Priority };
            
            if (!body.columnId || !body.title) {
              return sendError("columnId and title are required");
            }

            const task = await addTask(body.columnId, body.title, body.description || "", body.priority);
            return sendJSON(task, 201);
          }

          if (pathname.startsWith("/api/tasks/") && pathname.endsWith("/move") && req.method === "PUT") {
            const taskId = pathname.split("/")[3];
            if (!taskId) return sendError("Invalid task ID");

            const body = await req.json() as { columnId: string };
            if (!body.columnId) return sendError("columnId is required");

            const task = await moveTask(taskId, body.columnId);
            return sendJSON(task);
          }

          if (pathname.startsWith("/api/tasks/") && req.method === "PUT") {
            const taskId = pathname.split("/").pop();
            if (!taskId) return sendError("Invalid task ID");

            const body = await req.json() as Partial<Pick<Task, "title" | "description" | "priority" | "dueDate">>;
            const task = await updateTask(taskId, body);
            return sendJSON(task);
          }

          if (pathname.startsWith("/api/tasks/") && req.method === "DELETE") {
            const taskId = pathname.split("/").pop();
            if (!taskId) return sendError("Invalid task ID");

            await deleteTask(taskId);
            return sendJSON({ success: true });
          }

          return sendError("Not found", 404);
        } catch (error) {
          console.error("API Error:", error);
          return sendError((error as Error).message, 500);
        }
      }

      if (pathname.startsWith("/public/")) {
        const filePath = pathname.replace("/public/", "src/web/public/");
        try {
          const file = Bun.file(filePath);
          if (await file.exists()) {
            return new Response(file, {
              headers: { "Content-Type": getContentType(filePath) }
            });
          }
        } catch {
          return sendError("File not found", 404);
        }
      }

      return sendError("Not found", 404);
    }
  });

  console.log(`✓ Web server running at http://localhost:${port}`);
  console.log("Press Ctrl+C to stop");

  process.on("SIGINT", () => {
    console.log("\nShutting down server...");
    server.stop();
    process.exit(0);
  });
}

if (import.meta.main) {
  const port = process.argv[2] ? parseInt(process.argv[2]) : 3000;
  startServer(port);
}
