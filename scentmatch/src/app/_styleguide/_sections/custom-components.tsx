import { Droplets } from "lucide-react";

import { Separator } from "@/components/ui/separator";
import { FragranceCard } from "@/components/features/fragrance-card";
import { NoteTag } from "@/components/features/note-tag";
import { AccordBadge } from "@/components/features/accord-badge";
import { SimilarityBar } from "@/components/features/similarity-bar";
import { PriceTag } from "@/components/features/price-tag";
import { EmptyState } from "@/components/features/empty-state";
import { DupePairCard } from "@/components/features/dupe-pair-card";

import { Section, SectionLabel } from "./_shared";

export default function CustomComponentsSection() {
  return (
    <Section title="5 · ScentMatch Custom Components">
      <div className="space-y-12">

        <div className="space-y-4">
          <SectionLabel>FragranceCard</SectionLabel>
          <div className="grid grid-cols-3 gap-4 max-w-3xl">
            <FragranceCard
              name="Santal 33"
              brand="Le Labo"
              concentration="EDP"
              rating={4.2}
              cheapestPrice={185}
              badge="Best Dupe"
              poeticLine="Creamy cedar smoke, strangely familiar."
            />
            <FragranceCard
              name="Baccarat Rouge 540"
              brand="Maison Francis Kurkdjian"
              concentration="EDP"
              rating={4.5}
              cheapestPrice={490}
              badge="Trending"
              poeticLine="Amberwood and jasmine, luminous and sharp."
            />
            <FragranceCard
              name="Oud Wood"
              brand="Tom Ford"
              concentration="EDT"
              rating={4.1}
              cheapestPrice={320}
              badge="Budget Pick"
              poeticLine="Smoky oud with a whisper of vanilla."
            />
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>NoteTag — All Layers</SectionLabel>
          <div className="space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-sans text-xs text-plum-500 w-12">Top</span>
              {["Bergamot", "Pink Pepper", "Lemon"].map((n) => (
                <NoteTag key={n} name={n} layer="top" />
              ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-sans text-xs text-plum-500 w-12">Heart</span>
              {["Cedar", "Violet", "Iris"].map((n) => (
                <NoteTag key={n} name={n} layer="middle" />
              ))}
            </div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-sans text-xs text-plum-500 w-12">Base</span>
              {["Sandalwood", "Musk", "Ambrox", "Vetiver"].map((n) => (
                <NoteTag key={n} name={n} layer="base" />
              ))}
            </div>
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>AccordBadge — Color-Coded by Accord</SectionLabel>
          <div className="flex flex-wrap gap-2">
            <AccordBadge name="Woody" colorHex="#8B6914" />
            <AccordBadge name="Floral" colorHex="#C4607A" />
            <AccordBadge name="Fresh" colorHex="#3A8F8F" />
            <AccordBadge name="Musky" colorHex="#7B6E9A" />
            <AccordBadge name="Amber" colorHex="#C47C35" />
            <AccordBadge name="Citrus" colorHex="#C4A235" />
            <AccordBadge name="Aromatic" colorHex="#3A7B4F" />
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>SimilarityBar</SectionLabel>
          <div className="max-w-sm space-y-4">
            <div className="space-y-1">
              <p className="font-sans text-xs text-plum-400">Dupe match — Initio Atomic Rose</p>
              <SimilarityBar percentage={92} />
            </div>
            <div className="space-y-1">
              <p className="font-sans text-xs text-plum-400">Dupe match — Zara Gourmand Oud</p>
              <SimilarityBar percentage={74} />
            </div>
            <div className="space-y-1">
              <p className="font-sans text-xs text-plum-400">Dupe match — Azzaro Wanted</p>
              <SimilarityBar percentage={45} />
            </div>
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>PriceTag</SectionLabel>
          <div className="flex flex-col gap-2">
            <PriceTag currency="AED" amount={45} size={50} textSize="sm" />
            <PriceTag currency="AED" amount={185} size={100} textSize="md" />
            <PriceTag currency="USD" amount={320} size={250} textSize="lg" />
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>DupePairCard</SectionLabel>
          <div className="flex gap-4 overflow-x-auto pb-4">
            <DupePairCard
              pairId="demo-1"
              originalId="orig-1"
              originalName="Baccarat Rouge 540"
              originalBrand="Maison Francis Kurkdjian"
              originalImage={null}
              dupeId="dupe-1"
              dupeName="Cloud"
              dupeBrand="Ariana Grande"
              dupeImage={null}
              communityScore={9.2}
              voteCount={47}
            />
            <DupePairCard
              pairId="demo-2"
              originalId="orig-2"
              originalName="Santal 33"
              originalBrand="Le Labo"
              originalImage={null}
              dupeId="dupe-2"
              dupeName="Bois Imperial"
              dupeBrand="Essential Parfums"
              dupeImage={null}
              communityScore={7.4}
              voteCount={12}
            />
            <DupePairCard
              pairId="demo-3"
              originalId="orig-3"
              originalName="Aventus"
              originalBrand="Creed"
              originalImage={null}
              dupeId="dupe-3"
              dupeName="Club de Nuit Intense Man"
              dupeBrand="Armaf"
              dupeImage={null}
              communityScore={4.5}
              voteCount={1}
            />
          </div>
        </div>

        <Separator className="bg-white/8" />

        <div className="space-y-4">
          <SectionLabel>EmptyState</SectionLabel>
          <div className="rounded-2xl border border-white/8 bg-plum-900">
            <EmptyState
              icon={Droplets}
              heading="No dupes found yet"
              body="Be the first to submit a dupe for this fragrance. The community will vote on accuracy."
              ctaText="Submit a dupe"
              ctaHref="#"
            />
          </div>
        </div>

      </div>
    </Section>
  );
}
