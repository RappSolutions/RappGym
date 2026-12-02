import { useEffect } from "react";

/** Keeps the screen awake while `active`; Screen Wake Lock API, else a muted looping canvas-stream video. */
export function useWakeLock(active: boolean) {
  useEffect(() => {
    if (!active || typeof window === "undefined") return;
    let lock: { release: () => Promise<void> } | null = null;
    let video: HTMLVideoElement | null = null;
    let cancelled = false;
    const nav = navigator as Navigator & { wakeLock?: { request: (t: "screen") => Promise<{ release: () => Promise<void> }> } };
    const fallback = () => {
      if (video) return;
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 1;
      const stream = (canvas as HTMLCanvasElement & { captureStream?: (fps: number) => MediaStream }).captureStream?.(1);
      if (!stream) return;
      video = document.createElement("video");
      video.muted = true;
      video.loop = true;
      video.setAttribute("playsinline", "");
      video.style.cssText = "position:fixed;width:1px;height:1px;opacity:0;pointer-events:none";
      video.srcObject = stream;
      document.body.appendChild(video);
      void video.play().catch(() => undefined);
    };
    const acquire = async () => {
      if (cancelled || document.visibilityState !== "visible") return;
      if (!nav.wakeLock) return fallback();
      try {
        lock = await nav.wakeLock.request("screen");
        if (cancelled) void lock.release();
      } catch { fallback(); }
    };
    void acquire();
    const onVis = () => { if (document.visibilityState === "visible") void acquire(); };
    document.addEventListener("visibilitychange", onVis);
    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVis);
      void lock?.release().catch(() => undefined);
      if (video) { video.pause(); video.srcObject = null; video.remove(); }
    };
  }, [active]);
}
