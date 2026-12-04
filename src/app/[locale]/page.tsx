import { setRequestLocale } from "next-intl/server";

import { Header } from "@/components/layout/Header";
import { EventUniverse } from "@/components/sections/EventUniverse/EventUniverse";
import { Hero } from "@/components/sections/Hero/Hero";

export default async function HomePage({ params }: PageProps<"/[locale]">) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <>
      <Header />
      <main id="content">
        <Hero />
        <EventUniverse />
        {/* Further homepage sections are intentionally not built yet. */}
      </main>
    </>
  );
}
