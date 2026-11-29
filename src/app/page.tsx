import { HeroSection } from "@/components/sections/HeroSection";
import { HistoriaSection } from "@/components/sections/HistoriaSection";

export default function Home() {
  return (
    <main className="flex-1 pt-16">
      <HeroSection />
      <HistoriaSection />
      {/* Las siguientes secciones se irán añadiendo en commits posteriores */}
      <div id="origenes" className="h-screen" />
      <div id="carta" className="h-screen" />
    </main>
  );
}
