import Link from "next/link";

/**
 * Footer editorial con efecto reveal (cortina inferior).
 *
 * @description
 * Usa `clip-path: polygon(0% 0, 100% 0%, 100% 100%, 0 100%)` sobre un
 * contenedor de altura fija (`h-[440px]`) y un hijo `fixed bottom-0`.
 * A diferencia de `position: sticky`, este truco funciona incluso cuando
 * `body` tiene `overflow-x: hidden`.
 *
 * @technique
 * El truco consiste en:
 * 1. Un contenedor exterior `relative` con altura fija (440px) que actúa como
 *    "espacio reservado" en el flujo del documento.
 * 2. Un contenedor interior `fixed bottom-0` que se posiciona en la parte inferior
 *    del viewport y permanece ahí mientras el usuario hace scroll.
 * 3. El `clip-path` en el contenedor exterior crea una "ventana" que revela el
 *    contenido fijo a medida que el usuario scrollea hacia abajo.
 *
 * Esto simula el efecto de un footer sticky, pero evita los problemas de
 * `position: sticky` con `overflow-x: hidden` en el body (común en apps con
 * animaciones horizontales o layouts complejos).
 *
 * @structure
 * - Grid de 3 columnas en desktop (dirección, horario, enlaces)
 * - Logo grande "Cafetto" + copyright en la parte inferior
 * - Responsive: en móvil las columnas se apilan verticalmente
 */
export function Footer() {
  return (
    // Contenedor exterior: reserva el espacio en el flujo del documento
    // relative + h-[440px] crea un "hueco" por donde se verá el footer fijo
    <footer
      className="relative h-auto bg-espresso text-crema md:h-[440px]"
      // clip-path define una máscara: solo el área dentro del polígono es visible.
      // En este caso, el polígono cubre el 100% del contenedor, pero la magia ocurre
      // cuando el contenido fixed bottom-0 "asoma" por debajo mientras scrolleas.
      style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
    >
      {/* 
        Contenedor interior: posición fija en la parte inferior del viewport.
        - fixed inset-x-0 bottom-0: ocupa todo el ancho y se ancla al bottom
        - h-[440px]: misma altura que el contenedor exterior para que encaje perfectamente
        Este elemento NO afecta al flujo del documento, por eso necesitamos el contenedor
        exterior que sí reserve el espacio.
      */}
      <div className="static md:fixed md:inset-x-0 md:bottom-0 md:h-[440px]">
        <div className="mx-auto flex h-full max-w-7xl flex-col justify-between px-6 py-14 md:px-12">

          {/* === SECCIÓN SUPERIOR: Grid de 3 columnas === */}
          <div className="grid gap-10 md:grid-cols-3">

            {/* Columna 1: Dirección física */}
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-caramel">
                Tostadero & Barra
              </p>
              <p className="mt-3 text-sm leading-relaxed text-crema/75">
                C/ de Santa Engracia, 42
                <br />
                Chamberí, 28010 Madrid
              </p>
            </div>

            {/* Columna 2: Horario de apertura */}
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-caramel">
                Horario
              </p>
              <p className="mt-3 text-sm leading-relaxed text-crema/75">
                Mar – Vie · 08:30 – 19:30
                <br />
                Sáb – Dom · 09:30 – 20:00
              </p>
            </div>

            {/* Columna 3: Enlaces de navegación
                md:items-end alinea los links a la derecha en desktop para crear
                una jerarquía visual asimétrica más interesante */}
            <div className="flex flex-col gap-2 md:items-end">
              <p className="font-mono text-xs uppercase tracking-widest text-caramel">
                Explorar
              </p>
              {/* Link de Next.js: navegación client-side sin recarga de página */}
              <Link
                href="/"
                className="font-mono text-xs uppercase tracking-widest text-crema/75 transition-colors hover:text-crema"
              >
                Inicio
              </Link>
              <Link
                href="/tostadero"
                className="font-mono text-xs uppercase tracking-widest text-crema/75 transition-colors hover:text-crema"
              >
                El Tostadero
              </Link>
            </div>
          </div>

          {/* === SECCIÓN INFERIOR: Logo + Copyright === */}
          {/* 
            border-t crea una línea separadora sutil (crema/15 = 15% opacidad)
            pt-8 añade espacio superior para que el logo respire
            md:flex-row md:items-end: en desktop, logo a la izquierda y copyright
            a la derecha, alineados en la parte inferior
          */}
          <div className="flex flex-col justify-between gap-4 border-t border-crema/15 pt-8 md:flex-row md:items-end">
            {/* Logo tipográfico: font-serif italic para elegancia editorial */}
            <p className="font-serif text-6xl italic leading-none tracking-tight text-crema md:text-8xl">
              Cafetto
            </p>
            {/* Copyright: tamaño mínimo (11px) y opacidad reducida (50%) para
                que no compita visualmente con el logo */}
            <p className="font-mono text-[11px] uppercase tracking-widest text-crema/50">
              © 2026 Cafetto Specialty Coffee Lab
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}