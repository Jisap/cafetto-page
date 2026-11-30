"use client";

import { useState } from "react";
import { motion, type Variants } from "motion/react";

interface Option {
  id: string;
  label: string;
  sublabel?: string;
}

interface SpringSelectorProps {
  options: Option[];
  defaultValue?: string;
  onChange?: (value: string) => void;
  label?: string;
  layoutId?: string;
}

/**
 * Selector de opciones con física de resorte (spring) en Framer Motion.
 *
 * @description
 * Demuestra tres técnicas de micro-interacción con Motion:
 *
 * 1. **layoutId en el indicador activo**: El fondo de la opción seleccionada
 *    es un elemento compartido via `layoutId="selector-pill"`. Al cambiar de
 *    opción, Motion calcula automáticamente la diferencia de posición y tamaño
 *    (FLIP) y la anima con física spring sin necesidad de calcular offsets.
 *
 * 2. **whileTap scale**: Un `scale: 0.94` al presionar da feedback táctil
 *    inmediato antes de que el spring termine. Funciona también en móvil.
 *
 * 3. **Variantes con stagger en la entrada**: Los botones aparecen en cascada
 *    con `staggerChildren` la primera vez que el componente se monta.
 */

const CONTAINER_VARIANTS: Variants = {
  hidden: {},
  visible: { transition: { staggerChildren: 0.07 } },
};

const BUTTON_VARIANTS: Variants = {
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.3, ease: "easeOut" } },
};

export function SpringSelector({
  options,
  defaultValue,
  onChange,
  label,
  layoutId = "selector-pill",
}: SpringSelectorProps) {
  const [selected, setSelected] = useState(defaultValue ?? options[0]?.id);

  const handleSelect = (id: string) => {
    setSelected(id);
    onChange?.(id);
  };

  return (
    <div className="space-y-2">
      {label && (
        <p className="font-mono text-[10px] uppercase tracking-widest text-crema/50">
          {label}
        </p>
      )}
      <motion.div
        variants={CONTAINER_VARIANTS}
        initial="hidden"
        animate="visible"
        className="inline-flex gap-1.5 rounded-2xl border border-crema/10 bg-crema/5 p-1.5"
      >
        {options.map((option) => {
          const isSelected = selected === option.id;
          return (
            <motion.button
              key={option.id}
              variants={BUTTON_VARIANTS}
              whileTap={{ scale: 0.93 }}
              type="button"
              onClick={() => handleSelect(option.id)}
              className={`relative flex flex-col items-center rounded-xl px-5 py-3 transition-colors ${
                isSelected ? "text-espresso" : "text-crema/60 hover:text-crema"
              }`}
            >
              {/* Fondo compartido: Motion lo mueve suavemente entre botones */}
              {isSelected && (
                <motion.span
                  layoutId={layoutId}
                  transition={{ type: "spring", stiffness: 400, damping: 30 }}
                  className="absolute inset-0 rounded-xl bg-crema"
                />
              )}
              <span className="relative z-10 font-mono text-xs uppercase tracking-widest">
                {option.label}
              </span>
              {option.sublabel && (
                <span className="relative z-10 mt-0.5 font-mono text-[9px] uppercase tracking-wider opacity-60">
                  {option.sublabel}
                </span>
              )}
            </motion.button>
          );
        })}
      </motion.div>
    </div>
  );
}

// Instancias listas para usar en CartaSection o modales
export const TAMANO_OPTIONS: Option[] = [
  { id: "solo", label: "Solo", sublabel: "25ml" },
  { id: "doppio", label: "Doppio", sublabel: "50ml" },
  { id: "lungo", label: "Lungo", sublabel: "80ml" },
];

export const TUESTE_OPTIONS: Option[] = [
  { id: "light", label: "Claro", sublabel: "floral" },
  { id: "medium", label: "Medio", sublabel: "equilibrado" },
  { id: "dark", label: "Oscuro", sublabel: "intenso" },
];
