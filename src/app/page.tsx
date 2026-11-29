import { ImageReveal } from "@/components/animations/ImageReveal";
import { InfiniteMarquee } from "@/components/animations/InfiniteMarquee";
import { SectionThemeTrigger } from "@/components/animations/SectionThemeTrigger";
import { HeroSection } from "@/components/sections/HeroSection";
import { HistoriaSection } from "@/components/sections/HistoriaSection";
import { OrigenesSection } from "@/components/sections/OrigenesSection";

export default function Home() {
  return (
    <main className="flex-1 pt-16">
      <SectionThemeTrigger bg="#f6f1ea" fg="#1c1512">
        <HeroSection />
        <HistoriaSection />
        <InfiniteMarquee />
        <OrigenesSection />
      </SectionThemeTrigger>

      {/* Sección Carta con tema oscuro (espresso / crema) */}
      <SectionThemeTrigger bg="#1c1512" fg="#f6f1ea">
        <section
          id="carta"
          className="mx-auto flex min-h-screen max-w-7xl flex-col justify-center px-6 py-32 md:px-12"
        >
          <span className="font-mono text-xs uppercase tracking-widest text-caramel">
            04 / Carta
          </span>
          <h2 className="mt-4 font-serif text-5xl italic md:text-7xl">
            Nuestra selección de temporada
          </h2>

          <ImageReveal className="mt-12 aspect-[16/9] max-w-4xl rounded-2xl">
            <img
              src="/56c75670-5516-48e6-bd45-afb174683adb.png"
              alt="Extracción de café de especialidad en Cafetto"
              className="h-full w-full object-cover"
            />
          </ImageReveal>
        </section>
      </SectionThemeTrigger>
    </main>
  );
}
