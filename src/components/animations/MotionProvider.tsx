"use client";

import { MotionConfig } from "motion/react";
import type { ReactNode } from "react";

/**
 * Envuelve la aplicación con `MotionConfig reducedMotion="user"` para que
 * todas las animaciones de Framer Motion respeten automáticamente la
 * preferencia del sistema operativo `prefers-reduced-motion`.
 */
export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}
