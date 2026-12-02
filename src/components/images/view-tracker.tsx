"use client";
import { useEffect } from "react";

/** Registra una visualización por sesión de navegador. */
export function ViewTracker({ imageId }: { imageId: string }) {
  useEffect(() => {
    const key = `viewed:${imageId}`;
    try {
      if (sessionStorage.getItem(key)) return;
      sessionStorage.setItem(key, "1");
    } catch { /* storage bloqueado: se registra igualmente */ }
    fetch(`/api/images/${imageId}/view`, { method: "POST", keepalive: true }).catch(() => {});
  }, [imageId]);
  return null;
}
