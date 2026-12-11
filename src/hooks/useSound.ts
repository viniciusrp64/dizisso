import { readBrandValue, writeBrandValue } from "../network/compat";
import { useCallback, useRef, useState } from "react";
export function useSound() {
  const [enabled, setEnabled] = useState(
    () => readBrandValue("sound") === "true",
  );
  const context = useRef<AudioContext | null>(null);
  const prime = useCallback(() => {
    try {
      context.current ??= new AudioContext();
      void context.current.resume();
    } catch {
      /* Áudio é opcional. */
    }
  }, []);
  const chime = useCallback(
    (high = false) => {
      if (!enabled) return;
      try {
        prime();
        const ac = context.current!;
        [high ? 659.25 : 440, high ? 987.77 : 659.25].forEach((hz, index) => {
          const osc = ac.createOscillator(),
            gain = ac.createGain();
          osc.type = "sine";
          osc.frequency.value = hz;
          const t = ac.currentTime + index * 0.12;
          gain.gain.setValueAtTime(0, t);
          gain.gain.linearRampToValueAtTime(0.05, t + 0.025);
          gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);
          osc.connect(gain).connect(ac.destination);
          osc.start(t);
          osc.stop(t + 0.65);
        });
      } catch {
        /* Não bloquear uma jogada por política de áudio. */
      }
    },
    [enabled, prime],
  );
  const toggle = () => {
    prime();
    setEnabled((value) => {
      try {
        writeBrandValue("sound", String(!value));
      } catch {
        /* Preference remains available in this tab when storage is blocked. */
      }
      return !value;
    });
  };
  return { enabled, toggle, chime, prime };
}
