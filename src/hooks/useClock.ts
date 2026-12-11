import { useEffect, useState } from "react";

export function useClock(serverTime?: number, tickUntil?: number) {
  const [now, setNow] = useState(() => serverTime ?? Date.now());

  useEffect(() => {
    const localNow = Date.now();
    const initial = serverTime ?? localNow;
    const offset = initial - localNow;
    setNow(initial);
    if (tickUntil === undefined || initial >= tickUntil) return;

    const timer = setInterval(() => {
      const next = Date.now() + offset;
      setNow(next);
      if (next >= tickUntil) clearInterval(timer);
    }, 100);
    return () => clearInterval(timer);
  }, [serverTime, tickUntil]);
  return now;
}
