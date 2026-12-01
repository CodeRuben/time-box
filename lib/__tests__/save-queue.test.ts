import { describe, expect, it } from "vitest";
import { createSaveQueue } from "../save-queue";

describe("createSaveQueue", () => {
  it("isolates write tails across queues so purging one does not wipe another", async () => {
    const plannerQueue = createSaveQueue();
    const pinnedQueue = createSaveQueue();

    let resolvePlannerWrite!: () => void;
    const gate = new Promise<void>((resolve) => {
      resolvePlannerWrite = resolve;
    });

    const plannerWrite = plannerQueue.enqueueWrite(
      "account:user-1:2026-11-30",
      () => gate
    );

    // Purging pinned notes for another prefix must not erase planner's tail.
    pinnedQueue.purgeWritesExcept("pinned:account:user-1");

    expect(
      plannerQueue.waitForWrites("account:user-1:2026-11-30")
    ).toBeDefined();

    resolvePlannerWrite();
    await plannerWrite;
    // Allow tail cleanup microtask to run.
    await Promise.resolve();

    expect(
      plannerQueue.waitForWrites("account:user-1:2026-11-30")
    ).toBeUndefined();
  });

  it("serializes writes for the same key in submission order", async () => {
    const queue = createSaveQueue();
    const order: string[] = [];

    let releaseFirst!: () => void;
    const firstGate = new Promise<void>((resolve) => {
      releaseFirst = resolve;
    });

    const first = queue.enqueueWrite("key-1", async () => {
      await firstGate;
      order.push("first");
    });

    const second = queue.enqueueWrite("key-1", async () => {
      order.push("second");
    });

    releaseFirst();
    await Promise.all([first, second]);

    expect(order).toEqual(["first", "second"]);
  });
});
