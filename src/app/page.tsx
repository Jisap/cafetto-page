import { TextReveal } from "@/components/animations/TextReveal";
import { MagneticButton } from "@/components/ui/MagneticButton";

export default function Home() {
  return (
    <main className="flex-1 pt-16">
      <section className="mx-auto flex min-h-[calc(100vh-4rem)] max-w-7xl flex-col justify-between px-6 py-16 md:px-12 md:py-24">
        <div className="flex items-center justify-between font-mono text-xs uppercase tracking-[0.2em] text-roast/70">
          <span>Tostadero de Especialidad</span>
          <span>Madrid · Est. 2026</span>
        </div>

        <div className="my-auto max-w-5xl py-12">
          <TextReveal
            as="h1"
            text="El arte lento de la extracción perfecta."
            delay={2.1}
            className="font-serif text-6xl leading-[0.95] tracking-tight text-espresso md:text-8xl lg:text-9xl"
          />

          <TextReveal
            as="p"
            text="Granos de origen único tostados en pequeños lotes cada semana para despertar cada matiz en tu taza."
            delay={2.45}
            stagger={0.025}
            className="mt-8 max-w-xl text-lg leading-relaxed text-roast/80 md:text-xl"
          />

          <div className="mt-10">
            <MagneticButton href="#carta">Explorar la carta</MagneticButton>
          </div>
        </div>

        <div className="flex items-center justify-between border-t border-espresso/10 pt-6 font-mono text-xs uppercase tracking-widest text-espresso/60">
          <span>Scroll para explorar</span>
          <span>01 / Intro</span>
        </div>
      </section>
    </main>
  );
}
