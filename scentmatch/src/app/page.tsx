export const revalidate = 3600;

import { HeroLoader } from "@/components/homepage/hero-loader";
import { SectionDivider } from "@/components/homepage/section-divider";
import { TrendingDupesSection } from "@/components/homepage/trending-dupes-section";
import { BudgetFindsSection } from "@/components/homepage/budget-finds-section";
import { AccordsSection } from "@/components/homepage/accords-section";
import { Footer } from "@/components/layout/footer";
import { HomeNav } from "@/components/layout/home-nav";

export default function HomePage() {
  return (
    <>
      <HomeNav />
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
