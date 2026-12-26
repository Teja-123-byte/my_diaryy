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
  storage: "server" | "device";
}

interface LocalDailyEntry {
  mood?: Mood;
  completedTask?: boolean;
}

const DAILY_STORAGE_KEY = "dreamline:daily";

export function getLocalDateKey(date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isMood(value: unknown): value is Mood {
  return MOOD_OPTIONS.some((option) => option.value === value);
}

function readLocalEntries(): Record<string, Record<string, LocalDailyEntry>> {
  const raw = localStorage.getItem(DAILY_STORAGE_KEY);
  if (!raw) return {};
  const parsed: unknown = JSON.parse(raw);
  if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
    throw new Error("Saved daily data has an invalid format.");
  }

  const entries: Record<string, Record<string, LocalDailyEntry>> = {};
  for (const [userId, value] of Object.entries(parsed)) {
    if (typeof value !== "object" || value === null || Array.isArray(value)) {
      throw new Error("Saved daily data has an invalid format.");
    }
    const userEntries: Record<string, LocalDailyEntry> = {};
    for (const [date, entry] of Object.entries(value)) {
      if (typeof entry !== "object" || entry === null || Array.isArray(entry)) {
        throw new Error("Saved daily data has an invalid format.");
      }
      const localEntry: LocalDailyEntry = {};
      if ("mood" in entry) {
        if (!isMood(entry.mood)) throw new Error("Saved mood has an invalid value.");
        localEntry.mood = entry.mood;
      }
      if ("completedTask" in entry) {
        if (typeof entry.completedTask !== "boolean") {
          throw new Error("Saved activity has an invalid value.");
        }
        localEntry.completedTask = entry.completedTask;
      }
      userEntries[date] = localEntry;
    }
    entries[userId] = userEntries;
  }
  return entries;
}

function saveLocalEntry(userId: string, date: string, update: LocalDailyEntry): void {
  const entries = readLocalEntries();
  entries[userId] ||= {};
  entries[userId][date] = { ...entries[userId][date], ...update };
  localStorage.setItem(DAILY_STORAGE_KEY, JSON.stringify(entries));
}

function getLocalStreak(entries: Record<string, LocalDailyEntry>, today: string): number {
  const cursor = new Date(`${today}T00:00:00`);
  if (!entries[today]?.completedTask) cursor.setDate(cursor.getDate() - 1);

  let streak = 0;
  while (entries[getLocalDateKey(cursor)]?.completedTask) {
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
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
  return request<Omit<DailySummary, "storage">>(
    `/daily/${encodeURIComponent(userId)}?date=${encodeURIComponent(date)}`,
  )
    .then((summary): DailySummary => ({ ...summary, storage: "server" }))
    .catch(() => {
      const entries = readLocalEntries()[userId] || {};
      return {
        mood: entries[date]?.mood || null,
        streak: getLocalStreak(entries, date),
        storage: "device",
      };
    });
}

export async function saveDailyMood(userId: string, date: string, mood: Mood): Promise<"server" | "device"> {
  try {
    await request(`/daily/${encodeURIComponent(userId)}/mood`, {
      method: "PUT",
      body: JSON.stringify({ date, mood }),
    });
    saveLocalEntry(userId, date, { mood });
    return "server";
  } catch {
    saveLocalEntry(userId, date, { mood });
    return "device";
  }
}

export async function recordDailyActivity(
  userId: string,
  date: string,
): Promise<{ streak: number; storage: "server" | "device" }> {
  try {
    const result = await request<{ streak: number }>(`/daily/${encodeURIComponent(userId)}/activity`, {
      method: "POST",
      body: JSON.stringify({ date }),
    });
    saveLocalEntry(userId, date, { completedTask: true });
    return { ...result, storage: "server" };
  } catch {
    saveLocalEntry(userId, date, { completedTask: true });
    const entries = readLocalEntries()[userId] || {};
    return { streak: getLocalStreak(entries, date), storage: "device" };
  }
}
