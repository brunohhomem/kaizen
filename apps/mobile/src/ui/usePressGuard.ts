import { useLayoutEffect, useRef } from "react";

const GUARD_MS = 500;

/** Ignores presses that land right after `view` changed, which were meant for the previous one. */
export function usePressGuard(view: string) {
  const changedAt = useRef(0);
  useLayoutEffect(() => {
    changedAt.current = Date.now();
  }, [view]);

  return <Args extends unknown[]>(press: (...args: Args) => void) =>
    (...args: Args) => {
      if (Date.now() - changedAt.current >= GUARD_MS) press(...args);
    };
}
