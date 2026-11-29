import { HeroSection } from "@/components/sections/HeroSection";
import { HistoriaSection } from "@/components/sections/HistoriaSection";
import { OrigenesSection } from "@/components/sections/OrigenesSection";

export default function Home() {
  return (
    <main className="flex-1 pt-16">
      <HeroSection />
      <HistoriaSection />
      <OrigenesSection />
      {/* Las siguientes secciones se irán añadiendo en commits posteriores */}
      <div id="carta" className="h-screen" />
    </main>
  );
}
