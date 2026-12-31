import { afterEach, describe, expect, it, vi } from "vitest";

import { startWorker } from "./worker";

describe("обробник нагадувань", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("запускається і після зупинки не залишає активних таймерів", async () => {
    vi.useFakeTimers();
    const log = vi.fn();

    const worker = startWorker(log);
    expect(vi.getTimerCount()).toBe(1);

    worker.stop();
    worker.stop();
    await expect(worker.done).resolves.toBeUndefined();

    expect(vi.getTimerCount()).toBe(0);
    expect(log).toHaveBeenCalledTimes(2);
  });
});
