import { ServerWebSocket } from "bun";
import { setBroadcastFunction } from "../core/notify.ts";

const clients = new Set<ServerWebSocket>();

export function addClient(ws: ServerWebSocket) {
  clients.add(ws);
  console.log(`Client connected. Total clients: ${clients.size}`);
}

export function removeClient(ws: ServerWebSocket) {
  clients.delete(ws);
  console.log(`Client disconnected. Total clients: ${clients.size}`);
}

function broadcast(type: string, data: unknown) {
  const message = JSON.stringify({ type, data });
  console.log(`Broadcasting ${type} to ${clients.size} clients`);
  
  for (const client of clients) {
    try {
      client.send(message);
    } catch (error) {
      console.error("Failed to send to client:", error);
      clients.delete(client);
    }
  }
}

setBroadcastFunction(broadcast);
