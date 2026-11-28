import { useEffect, useSyncExternalStore } from "react";
import { asset, cardById, provisionalDeck } from "../cards";

type ImageState = {
  status: "idle" | "loading" | "ready" | "error";
  src: string;
};
const states = new Map<number, ImageState>();
const listeners = new Set<() => void>();
const empty: ImageState = { status: "ready", src: "" };
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};
export function cardImageState(id?: number): ImageState {
  if (!id) return empty;
  if (!states.has(id)) {
    const file = cardById(id)?.file;
    states.set(id, {
      status: file ? "idle" : provisionalDeck ? "ready" : "error",
      src: file ? asset(`assets/cards/${file}`) : "",
    });
  }
  return states.get(id)!;
}
function update(id: number, state: ImageState) {
  states.set(id, state);
  listeners.forEach((listener) => listener());
}
export function failCardImage(id: number, src: string) {
  const state = cardImageState(id);
  if (state.src === src && state.status !== "error")
    update(id, { ...state, status: "error" });
}
export function loadCardImage(id: number, retry = false) {
  const state = cardImageState(id);
  if (!state.src || (!retry && state.status !== "idle")) return;
  const src = retry
    ? `${state.src.split("?")[0]}?imagem=${crypto.randomUUID()}`
    : state.src;
  update(id, { status: "loading", src });
  const img = new Image();
  const timer = window.setTimeout(() => failCardImage(id, src), 15000);
  img.onload = () => {
    clearTimeout(timer);
    if (
      cardImageState(id).src === src &&
      cardImageState(id).status === "loading"
    )
      update(id, { status: "ready", src });
  };
  img.onerror = () => {
    clearTimeout(timer);
    failCardImage(id, src);
  };
  img.src = src;
}
export function useCardImage(id?: number) {
  const state = useSyncExternalStore(subscribe, () => cardImageState(id));
  useEffect(() => {
    if (id) loadCardImage(id);
  }, [id]);
  return state;
}
export function useCardsReady(ids: number[]) {
  const key = ids.join(",");
  const ready = useSyncExternalStore(subscribe, () =>
    ids.every((id) => cardImageState(id).status === "ready"),
  );
  useEffect(() => {
    ids.forEach((id) => loadCardImage(id));
  }, [key]);
  return ready;
}
export const cardsReady = (ids: number[]) =>
  ids.every((id) => cardImageState(id).status === "ready");
