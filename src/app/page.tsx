import { InfiniteMarquee } from "@/components/animations/InfiniteMarquee";
import { SectionThemeTrigger } from "@/components/animations/SectionThemeTrigger";
import { CartaSection } from "@/components/sections/CartaSection";
import { FaqSection } from "@/components/sections/FaqSection";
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
        <CartaSection />
      </SectionThemeTrigger>

      {/* Sección FAQs de vuelta a crema */}
      <SectionThemeTrigger bg="#f6f1ea" fg="#1c1512">
        <FaqSection />
      </SectionThemeTrigger>
    </main>
  );
}
