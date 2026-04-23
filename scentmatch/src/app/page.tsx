import { HeroLoader } from "@/components/homepage/hero-loader";
import { SectionDivider } from "@/components/homepage/section-divider";
import { TrendingDupesSection } from "@/components/homepage/trending-dupes-section";
import { BudgetFindsSection } from "@/components/homepage/budget-finds-section";
import { AccordsSection } from "@/components/homepage/accords-section";
import { Footer } from "@/components/layout/footer";

export default function HomePage() {
  return (
    <>
      <HeroLoader />
      <SectionDivider />
      <TrendingDupesSection />
      <SectionDivider />
      <BudgetFindsSection />
      <SectionDivider />
      <AccordsSection />
      <Footer />
    </>
  );
}
