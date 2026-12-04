import Link from "next/link";

/**
 * Footer editorial con efecto reveal (cortina inferior).
 *
 * @description
 * Usa `clip-path: polygon(0% 0, 100% 0%, 100% 100%, 0 100%)` sobre un
 * contenedor de altura fija (`h-[440px]`) y un hijo `fixed bottom-0`.
 * A diferencia de `position: sticky`, este truco funciona incluso cuando
 * `body` tiene `overflow-x: hidden`.
 */
export function Footer() {
  return (
    <footer
      className="relative h-[440px] bg-espresso text-crema"
      style={{ clipPath: "polygon(0% 0, 100% 0%, 100% 100%, 0 100%)" }}
    >
      <div className="fixed inset-x-0 bottom-0 h-[440px]">
        <div className="mx-auto flex h-full max-w-7xl flex-col justify-between px-6 py-14 md:px-12">
          <div className="grid gap-10 md:grid-cols-3">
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

            <div className="flex flex-col gap-2 md:items-end">
              <p className="font-mono text-xs uppercase tracking-widest text-caramel">
                Explorar
              </p>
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

          <div className="flex flex-col justify-between gap-4 border-t border-crema/15 pt-8 md:flex-row md:items-end">
            <p className="font-serif text-6xl italic leading-none tracking-tight text-crema md:text-8xl">
              Cafetto
            </p>
            <p className="font-mono text-[11px] uppercase tracking-widest text-crema/50">
              © 2026 Cafetto Specialty Coffee Lab
            </p>
          </div>
        </div>
      </div>
    </footer>
  );
}
