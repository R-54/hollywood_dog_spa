import ArrowIcon from "@/components/arrow_icon/ArrowIcon.tsx";
import ButtonLink from "@/components/button_link/ButtonLink.tsx";
import { BUSINESS } from "@/domain/business.ts";
import { SECTION_IDS } from "@/utils/constants.ts";
import BrandLockup from "./components/brand_lockup/BrandLockup.tsx";
import DogCarousel from "./components/dog_carousel/DogCarousel.tsx";
import { RECENT_DOGS } from "./recentDogs.ts";

export default function Welcome() {
  return (
    <section
      id={SECTION_IDS.welcome}
      aria-labelledby="welcome-title"
      className="overflow-hidden bg-cream bg-[radial-gradient(ellipse_70%_45%_at_50%_0%,var(--color-gold-soft),transparent_70%)] pt-10 pb-14 md:pt-14 lg:flex lg:min-h-[calc(100svh-var(--header-height))] lg:items-center lg:bg-[radial-gradient(ellipse_50%_70%_at_80%_50%,var(--color-gold-soft),transparent_70%)] lg:py-16"
    >
      <div className="container-page grid gap-8 lg:grid-cols-[1fr_1.1fr] lg:gap-x-12 lg:gap-y-10">
        <header className="text-center lg:self-end lg:text-left">
          {/* The lockup is the page title: its alt text is the h1's text for screen readers and search engines. */}
          <h1 id="welcome-title" className="mx-auto max-w-(--welcome-lockup-w) sm:max-w-140 lg:mx-0">
            <BrandLockup
              alt={BUSINESS.name}
              className="animate-fade-in-up motion-reduce:animate-none"
            />
          </h1>
        </header>

        <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:self-center">
          <DogCarousel dogs={RECENT_DOGS} />
        </div>

        {/* Below the carousel on small screens (as in the mobile design), under the title on large ones. */}
        <div className="mx-auto flex w-full max-w-105 flex-col gap-3.5 sm:max-w-none sm:flex-row sm:justify-center lg:col-start-1 lg:row-start-2 lg:mx-0 lg:self-start lg:justify-start">
          <ButtonLink className="sm:min-w-55" href={`#${SECTION_IDS.services}`}>
            Explorar Servicios
            <ArrowIcon />
          </ButtonLink>
          <ButtonLink
            variant="outline"
            className="sm:min-w-55"
            href={`#${SECTION_IDS.appointment}`}
          >
            Agendar Cita
            <ArrowIcon />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
