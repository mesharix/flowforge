// Phase 3 Round-2 — Server-Sent Events fanout for live notifications.
//
// Every authenticated /app session opens a long-lived GET to /api/notifications/stream.
// We hold the response object in a per-user Set. When a notification is written via
// `notify()` (or `addNotification` directly), we publish to every connected client
// for that userId. Multiple tabs are fine: each tab is its own response in the Set.
//
// The connection self-heals on the client (EventSource auto-reconnects on close),
// and we send a heartbeat comment every 25s to keep proxies from killing idle streams.

const clients = new Map(); // userId -> Set<res>

export function addClient(userId, res) {
  if (!clients.has(userId)) clients.set(userId, new Set());
  clients.get(userId).add(res);
}

export function removeClient(userId, res) {
  const set = clients.get(userId);
  if (!set) return;
  set.delete(res);
  if (set.size === 0) clients.delete(userId);
}

export function publish(userId, event, data) {
  const set = clients.get(userId);
  if (!set || set.size === 0) return 0;
  const payload = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  let delivered = 0;
  for (const res of set) {
    try { res.write(payload); delivered++; } catch { /* client gone; cleanup next heartbeat */ }
  }
  return delivered;
}

// Connected-client gauge for /api/health.
export function connectedUserCount() { return clients.size; }
export function connectedSocketCount() {
  let n = 0; for (const set of clients.values()) n += set.size; return n;
}

// Heartbeat — every 25s, write an SSE comment to every open response.
// Comments (`: ping`) are ignored by EventSource but keep the TCP/proxy path alive.
setInterval(() => {
  for (const [userId, set] of clients) {
    for (const res of set) {
      try { res.write(`: ping ${Date.now()}\n\n`); }
      catch { set.delete(res); }
    }
    if (set.size === 0) clients.delete(userId);
  }
}, 25_000).unref();
