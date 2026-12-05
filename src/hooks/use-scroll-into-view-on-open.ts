import { useEffect, useRef } from "react";
/** Scrolls the returned element into view each time `open` turns true (not on mount). */
export function useScrollIntoViewOnOpen<T extends HTMLElement>(open: boolean) {
  const ref = useRef<T>(null);
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (open) requestAnimationFrame(() => ref.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }, [open]);
  return ref;
}
