import { SERVER_URL } from "@/socket";

export const MOOD_OPTIONS = [
  { value: "😴", label: "Tired" },
  { value: "🥲", label: "Low" },
  { value: "😌", label: "Calm" },
  { value: "😊", label: "Good" },
  { value: "🤩", label: "Great" },
] as const;

export type Mood = (typeof MOOD_OPTIONS)[number]["value"];

export interface DailySummary {
  mood: Mood | null;
  streak: number;
}

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${SERVER_URL}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...init?.headers },
  });
  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || "Unable to save daily data");
  }
  return result as T;
}

export function getDailySummary(userId: string, date: string): Promise<DailySummary> {
  return request(`/daily/${encodeURIComponent(userId)}?date=${encodeURIComponent(date)}`);
}

export async function saveDailyMood(userId: string, date: string, mood: Mood): Promise<void> {
  await request(`/daily/${encodeURIComponent(userId)}/mood`, {
    method: "PUT",
    body: JSON.stringify({ date, mood }),
  });
}

export async function recordDailyActivity(userId: string, date: string): Promise<number> {
  const result = await request<{ streak: number }>(`/daily/${encodeURIComponent(userId)}/activity`, {
    method: "POST",
    body: JSON.stringify({ date }),
  });
  return result.streak;
}
