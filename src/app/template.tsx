"use client";

import { motion } from "motion/react";
import type { ReactNode } from "react";

const EASE_SMOOTH: [number, number, number, number] = [0.22, 1, 0.36, 1];

/**
 * Transición de página en Next.js App Router.
 * A diferencia de `layout.tsx`, `template.tsx` se vuelve a montar en cada
 * navegación, permitiendo animar la entrada de cada ruta de forma limpia.
 */
export default function Template({ children }: { children: ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_SMOOTH }}
      className="flex flex-1 flex-col"
    >
      {children}
    </motion.div>
  );
}
