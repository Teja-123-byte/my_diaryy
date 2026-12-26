import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDailySummary, recordDailyActivity, saveDailyMood } from "@/lib/daily";

describe("daily data when the server is unavailable", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("offline")));
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("persists mood and completion streak locally and marks them device-only", async () => {
    await expect(saveDailyMood("friend", "2026-12-27", "😊")).resolves.toBe("device");
    await expect(recordDailyActivity("friend", "2026-12-26")).resolves.toEqual({
      streak: 1,
      storage: "device",
    });
    await expect(recordDailyActivity("friend", "2026-12-27")).resolves.toEqual({
      streak: 2,
      storage: "device",
    });
    await expect(getDailySummary("friend", "2026-12-27")).resolves.toEqual({
      mood: "😊",
      streak: 2,
      storage: "device",
    });
  });
});
