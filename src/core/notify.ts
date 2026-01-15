let broadcastFunction: ((type: string, data: unknown) => void) | null = null;

export function setBroadcastFunction(fn: (type: string, data: unknown) => void) {
  broadcastFunction = fn;
}

export async function notifyWebClients(type: string, data: unknown) {
  if (broadcastFunction) {
    try {
      broadcastFunction(type, data);
    } catch (error) {
      // WebSocket not available or no clients connected
      // This is normal when CLI is used without web server
    }
  }
}
