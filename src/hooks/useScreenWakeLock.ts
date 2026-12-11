import { useEffect } from "react";
import type { Room } from "../network/room";

export function useScreenWakeLock(room: Room | null) {
  useEffect(() => {
    if (!room || !navigator.wakeLock) return;

    let lock: WakeLockSentinel | undefined;
    let pending = false;
    let retryWhenSettled = false;
    let closed = false;
    const requestWake = async () => {
      if (
        document.visibilityState !== "visible" ||
        pending ||
        (lock && !lock.released)
      )
        return;
      pending = true;
      try {
        const acquired = await navigator.wakeLock.request("screen");
        if (closed || document.visibilityState !== "visible") {
          await acquired.release();
        } else {
          lock = acquired;
        }
      } catch {
        /* Recurso opcional; sem bloquear a partida. */
      } finally {
        pending = false;
        if (retryWhenSettled && !closed) {
          retryWhenSettled = false;
          void requestWake();
        }
      }
    };

    const visibilityChanged = () => {
      if (document.visibilityState !== "visible") return;
      if (pending) retryWhenSettled = true;
      else void requestWake();
    };
    void requestWake();
    document.addEventListener("visibilitychange", visibilityChanged);
    return () => {
      closed = true;
      document.removeEventListener("visibilitychange", visibilityChanged);
      if (lock && !lock.released) void lock.release().catch(() => {});
    };
  }, [room]);
}
