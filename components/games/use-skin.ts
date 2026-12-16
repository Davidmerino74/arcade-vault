"use client";
import { useSyncExternalStore } from "react";
import { DEFAULT_SKIN, isSkinId, type SkinId } from "@/lib/games/skins";

const KEY = "av:skin";
const listeners = new Set<() => void>();
let memory: SkinId | null = null; // respaldo si localStorage no está disponible

function read(): SkinId {
  if (memory) return memory;
  try {
    const value = window.localStorage.getItem(KEY);
    return isSkinId(value) ? value : DEFAULT_SKIN;
  } catch {
    return DEFAULT_SKIN;
  }
}

function write(skin: SkinId) {
  try {
    window.localStorage.setItem(KEY, skin);
    memory = null;
  } catch {
    memory = skin;
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  window.addEventListener("storage", notify); // otra pestaña
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", notify);
  };
}

// En el servidor y al hidratar vale DEFAULT_SKIN; luego la elegida.
export function useSkin() {
  const skin = useSyncExternalStore(subscribe, read, () => DEFAULT_SKIN);
  return [skin, write] as const;
}
