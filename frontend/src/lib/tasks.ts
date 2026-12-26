import type { Task } from "@/lib/mock";

export const TASKS_STORAGE_KEY = "dreamline:tasks";

const DEMO_TASK_IDS = new Set(["t1", "t2", "t3", "t4", "t5", "t6"]);

function isTask(value: unknown): value is Task {
  if (typeof value !== "object" || value === null) return false;
  if (!("id" in value) || typeof value.id !== "string" || DEMO_TASK_IDS.has(value.id)) return false;
  if (!("title" in value) || typeof value.title !== "string") return false;
  if (!("category" in value) || typeof value.category !== "string") return false;
  return ["study", "health", "social", "personal", "general"].includes(value.category);
}

export function loadTasks(): Task[] {
  try {
    const raw = localStorage.getItem(TASKS_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter(isTask) : [];
  } catch {
    return [];
  }
}
