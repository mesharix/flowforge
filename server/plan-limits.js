// One place to enforce plan limits. Called from /api/chat, the workflow-ownership
// recording path inside the chat handler, and /api/connections.
// Add a new limit type by adding a new case here — nowhere else.

import { getUserById } from "./db.js";
import { getPlan } from "./plans.js";
import {
  countActiveAutomations,
  countConnections,
  getChatMsgCountToday,
  getRunsThisMonth,
} from "./db.js";

// Thrown by enforce() — index.js translates these to a friendly response.
export class PlanLimitError extends Error {
  constructor(message, code, info = {}) {
    super(message);
    this.code = code;
    this.info = info;
    this.status = 402; // Payment Required (used to surface paywall toasts)
  }
}

function planForUser(userId) {
  const u = getUserById(userId);
  return getPlan(u?.plan || "free");
}

// `action` is one of:
//   - "chat_message"        — sending a chat message (count msgs/day)
//   - "create_automation"   — about to record a newly-created workflow
//   - "add_connection"      — about to save a new credential
// Throws PlanLimitError if the action would exceed the user's tier.
export function enforce(userId, action) {
  const plan = planForUser(userId);
  const L = plan.limits;

  if (action === "chat_message") {
    if (L.max_chat_msgs_per_day === Infinity) return;
    const used = getChatMsgCountToday(userId);
    if (used >= L.max_chat_msgs_per_day) {
      throw new PlanLimitError(
        `You've reached the daily chat limit on the ${plan.name_en} plan (${L.max_chat_msgs_per_day}/day).`,
        "chat_daily_limit",
        { plan: plan.id, used, max: L.max_chat_msgs_per_day }
      );
    }
    return;
  }

  if (action === "create_automation") {
    if (L.max_active_automations === Infinity) return;
    const active = countActiveAutomations(userId);
    if (active >= L.max_active_automations) {
      throw new PlanLimitError(
        `You've reached the active automation limit on the ${plan.name_en} plan (${L.max_active_automations}). Upgrade for more.`,
        "automation_limit",
        { plan: plan.id, active, max: L.max_active_automations }
      );
    }
    return;
  }

  if (action === "add_connection") {
    if (L.max_connections === Infinity) return;
    const have = countConnections(userId);
    if (have >= L.max_connections) {
      throw new PlanLimitError(
        `You've reached the connection limit on the ${plan.name_en} plan (${L.max_connections}). Upgrade for more.`,
        "connection_limit",
        { plan: plan.id, have, max: L.max_connections }
      );
    }
    return;
  }
}

// Summary used by /api/usage to power the sidebar usage meter.
export function planSummary(userId) {
  const plan = planForUser(userId);
  const L = plan.limits;
  return {
    plan: plan.id,
    plan_name_en: plan.name_en,
    plan_name_ar: plan.name_ar,
    runs: {
      used: getRunsThisMonth(userId),
      max: L.max_runs_per_month === Infinity ? null : L.max_runs_per_month,
    },
    automations: {
      used: countActiveAutomations(userId),
      max: L.max_active_automations === Infinity ? null : L.max_active_automations,
    },
    connections: {
      used: countConnections(userId),
      max: L.max_connections === Infinity ? null : L.max_connections,
    },
    chat_msgs_today: {
      used: getChatMsgCountToday(userId),
      max: L.max_chat_msgs_per_day === Infinity ? null : L.max_chat_msgs_per_day,
    },
  };
}
