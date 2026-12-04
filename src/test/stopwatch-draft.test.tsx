import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useStopwatchDraft } from "@/hooks/use-stopwatch-draft";
import { clearStopwatchDraft, readStopwatchDraft, STOPWATCH_TTL_MS, stopwatchKey, stopwatchMilliseconds, writeStopwatchDraft } from "@/lib/stopwatch-draft";

const key = stopwatchKey("actor", "user", "workout", "row", 1);
beforeEach(() => { localStorage.clear(); vi.useFakeTimers(); vi.setSystemTime(1_000_000); });
afterEach(() => vi.useRealTimers());

describe("local stopwatch drafts", () => {
  it("continues after drawer unmount and reload, using wall time", () => {
    const first = renderHook(() => useStopwatchDraft(key));
    act(() => first.result.current.toggle());
    first.unmount();
    vi.advanceTimersByTime(65_300);
    const second = renderHook(() => useStopwatchDraft(key));
    expect(second.result.current.ms).toBe(65_300);
    expect(second.result.current.running).toBe(true);
    act(() => vi.advanceTimersByTime(100));
    expect(second.result.current.ms).toBe(65_400);
    second.unmount();
  });
  it("restores paused accumulation and resumes without counting the pause", () => {
    const first = renderHook(() => useStopwatchDraft(key));
    act(() => first.result.current.toggle());
    act(() => vi.advanceTimersByTime(5_300));
    act(() => first.result.current.toggle());
    first.unmount();
    vi.advanceTimersByTime(10_000);
    const second = renderHook(() => useStopwatchDraft(key));
    expect(second.result.current.ms).toBe(5_300);
    expect(second.result.current.running).toBe(false);
    act(() => second.result.current.toggle());
    act(() => vi.advanceTimersByTime(1_000));
    expect(second.result.current.ms).toBe(6_300);
    second.unmount();
  });
  it("isolates user, workout, row and set drafts", () => {
    writeStopwatchDraft(key, { acc: 5_000, since: null, updatedAt: Date.now() });
    for (const other of [stopwatchKey("actor", "other", "workout", "row", 1), stopwatchKey("actor", "user", "other", "row", 1), stopwatchKey("actor", "user", "workout", "other", 1), stopwatchKey("actor", "user", "workout", "row", 2)]) {
      expect(readStopwatchDraft(other)).toBeNull();
    }
    expect(readStopwatchDraft(key)?.acc).toBe(5_000);
  });
  it("reset removes storage and resets the mounted clock", () => {
    const clock = renderHook(() => useStopwatchDraft(key));
    act(() => clock.result.current.toggle());
    act(() => vi.advanceTimersByTime(1_000));
    act(() => clock.result.current.reset());
    expect(readStopwatchDraft(key)).toBeNull();
    expect(clock.result.current.ms).toBe(0);
    expect(clock.result.current.running).toBe(false);
    clock.unmount();
  });
  it("successful confirmation clears only its own clock without recreating it", () => {
    const other = stopwatchKey("actor", "user", "workout", "row", 2);
    writeStopwatchDraft(other, { acc: 2_000, since: null, updatedAt: Date.now() });
    const clock = renderHook(() => useStopwatchDraft(key));
    act(() => clock.result.current.toggle());
    act(() => clearStopwatchDraft(key));
    act(() => vi.advanceTimersByTime(1_000));
    expect(readStopwatchDraft(key)).toBeNull();
    expect(readStopwatchDraft(other)?.acc).toBe(2_000);
    clock.unmount();
  });
  it("removes drafts at 24 hours while preserving newer drafts and unrelated storage", () => {
    writeStopwatchDraft(key, { acc: 0, since: Date.now(), updatedAt: Date.now() });
    localStorage.setItem("unrelated", "keep");
    vi.advanceTimersByTime(STOPWATCH_TTL_MS - 1);
    expect(readStopwatchDraft(key)).not.toBeNull();
    vi.advanceTimersByTime(1);
    expect(readStopwatchDraft(key)).toBeNull();
    expect(localStorage.getItem(key)).toBeNull();
    expect(localStorage.getItem("unrelated")).toBe("keep");
  });
  it("provides whole seconds at confirmation while keeping tenths in the draft", () => {
    writeStopwatchDraft(key, { acc: 300, since: Date.now(), updatedAt: Date.now() });
    vi.advanceTimersByTime(65_090);
    const draft = readStopwatchDraft(key);
    expect(draft).not.toBeNull();
    if (!draft) throw new Error("Missing draft");
    expect(Math.floor(stopwatchMilliseconds(draft) / 1000)).toBe(65);
  });
});