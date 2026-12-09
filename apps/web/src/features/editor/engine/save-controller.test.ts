import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { SaveController } from "./save-controller";

const deferred = <T,>() => {
  let resolve!: (v: T) => void;
  let reject!: (e: unknown) => void;
  const promise = new Promise<T>((res, rej) => ((resolve = res), (reject = rej)));
  return { promise, resolve, reject };
};

function setup(save = vi.fn(async (_p: number, v: number) => ({ version: v + 1 }))) {
  let doc = 0;
  const ctrl = new SaveController<number>({ snapshot: () => doc, save, debounceMs: 1000 }, 1);
  return { ctrl, save, edit: () => { doc += 1; ctrl.markDirty(); } };
}

describe("SaveController (autosave)", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  it("debounces a burst of edits into a single request", async () => {
    const { ctrl, save, edit } = setup();
    edit(); edit(); edit();
    expect(ctrl.status).toBe("unsaved");
    await vi.advanceTimersByTimeAsync(999);
    expect(save).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(2);
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith(3, 1);
    expect(ctrl.status).toBe("saved");
    expect(ctrl.version).toBe(2);
  });

  it("never reports saved while newer edits exist; follows up with another save", async () => {
    const first = deferred<{ version: number }>();
    const save = vi.fn().mockReturnValueOnce(first.promise).mockResolvedValue({ version: 3 });
    const { ctrl, edit } = setup(save);
    edit();
    await vi.advanceTimersByTimeAsync(1000);
    expect(ctrl.status).toBe("saving");
    edit(); // typed while the request is in flight
    first.resolve({ version: 2 });
    await vi.advanceTimersByTimeAsync(0);
    expect(save).toHaveBeenCalledTimes(2);
    expect(save).toHaveBeenLastCalledWith(2, 2); // newest content, newest version: no stale overwrite
    expect(ctrl.status).toBe("saved");
  });

  it("retries network failures with backoff and recovers", async () => {
    const save = vi.fn().mockRejectedValueOnce(new Error("offline")).mockResolvedValue({ version: 2 });
    const { ctrl, edit } = setup(save);
    edit();
    await vi.advanceTimersByTimeAsync(1000);
    expect(ctrl.status).toBe("error");
    await vi.advanceTimersByTimeAsync(2000);
    expect(ctrl.status).toBe("saved");
  });

  it("stops on a version conflict and refuses to auto-save over it", async () => {
    const save = vi.fn().mockRejectedValue({ status: 409 });
    const { ctrl, edit } = setup(save);
    edit();
    await vi.advanceTimersByTimeAsync(1000);
    expect(ctrl.status).toBe("conflict");
    edit();
    await vi.advanceTimersByTimeAsync(60_000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(await ctrl.flush()).toBe(false);
  });

  it("does not auto-retry client errors (e.g. 422) but allows a manual retry", async () => {
    const save = vi.fn().mockRejectedValueOnce({ status: 422 }).mockResolvedValue({ version: 2 });
    const { ctrl, edit } = setup(save);
    edit();
    await vi.advanceTimersByTimeAsync(40_000);
    expect(save).toHaveBeenCalledTimes(1);
    expect(ctrl.status).toBe("error");
    expect(await ctrl.retry()).toBe(true);
    expect(ctrl.status).toBe("saved");
  });

  it("flush() saves immediately and reports unsaved work correctly", async () => {
    const { ctrl, save, edit } = setup();
    edit();
    expect(ctrl.hasUnsavedWork).toBe(true);
    expect(await ctrl.flush()).toBe(true);
    expect(save).toHaveBeenCalledTimes(1);
    expect(ctrl.hasUnsavedWork).toBe(false);
  });
});