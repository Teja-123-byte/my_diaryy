import { beforeEach, describe, expect, it } from "vitest";
import { loadTasks, TASKS_STORAGE_KEY } from "@/lib/tasks";

describe("loadTasks", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("removes legacy sample quests while preserving user-created tasks", () => {
    const userTask = { id: "t1735000000000", title: "My task", category: "study" };
    localStorage.setItem(TASKS_STORAGE_KEY, JSON.stringify([
      { id: "t1", title: "Finish DBMS chapter 4 notes", category: "study" },
      userTask,
    ]));

    expect(loadTasks()).toEqual([userTask]);
  });
});
