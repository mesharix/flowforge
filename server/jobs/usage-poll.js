// Background job: every 60s, ask n8n which executions happened since we last
// checked, and credit `workflow_runs` to each automation's owner. Uses the
// `execution_cursor` table to never double-count even across restarts.

import {
  allOwnedWorkflowIds,
  getExecutionCursor,
  setExecutionCursor,
  recordUsage,
  listWorkflows,
  alreadyAlerted,
  recordAlertSent,
} from "../db.js";
import { engine } from "../engine/index.js";
import { notify } from "../notifications.js";

const TICK_MS = 60_000;
let timer = null;

async function tickOnce() {
  const owned = allOwnedWorkflowIds();
  for (const { id: workflowId, user_id: userId } of owned) {
    let executions;
    try {
      // Newest-first; the n8n API returns `data` as an array.
      const resp = await engine.listExecutions(workflowId, 25);
      executions = resp?.data || resp || [];
    } catch {
      continue; // skip this workflow this tick
    }
    if (!Array.isArray(executions) || executions.length === 0) continue;

    const lastSeen = getExecutionCursor(workflowId);
    let counted = 0;
    let newCursor = lastSeen;
    const failuresToAlert = [];

    // Walk newest → oldest; stop when we hit `lastSeen`.
    for (const e of executions) {
      const execId = String(e.id);
      if (lastSeen && execId === lastSeen) break;
      counted++;
      if (!newCursor || execId > newCursor) newCursor = execId;
      const status = e.status || (e.finished ? "success" : "running");
      if (status === "error" || status === "failed") failuresToAlert.push(e);
    }
    if (counted) recordUsage(userId, "workflow_runs", counted);
    if (executions[0]?.id) setExecutionCursor(workflowId, String(executions[0].id));

    // Send failure notifications (in-app + Telegram via the user's own bot).
    if (failuresToAlert.length) {
      const workflowName =
        (listWorkflows(userId).find((w) => w.id === workflowId)?.name) || "Untitled automation";
      for (const e of failuresToAlert) {
        if (alreadyAlerted(e.id)) continue;
        recordAlertSent(e.id, workflowId, userId);
        try {
          await notify({
            userId,
            kind: "failure",
            workflowId,
            title: `Automation failed: ${workflowName}`,
            body: `Run at ${e.startedAt || "—"} ended with status "${e.status || "error"}".`,
          });
        } catch { /* never let one bad notify break the poller */ }
      }
    }
  }
}

export function startUsagePoller() {
  if (timer) return;
  // Run once on boot, then every TICK_MS.
  tickOnce().catch(() => {});
  timer = setInterval(() => tickOnce().catch(() => {}), TICK_MS);
}

export function stopUsagePoller() {
  if (timer) { clearInterval(timer); timer = null; }
}
