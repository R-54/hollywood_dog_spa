import { SECTION_IDS } from '../../utils/constants.ts';
import ServiceCard from './components/service_card/ServiceCard.tsx';
import { SERVICES } from './services.ts';

export default function Services() {
  return (
    <section
      id={SECTION_IDS.services}
      aria-labelledby="services-title"
      className="border-t border-line bg-cream py-14 md:py-20"
    >
      <div className="container-page">
        <header className="mb-8 md:mb-12">
          <h2 id="services-title" className="font-display text-[clamp(1.875rem,5vw,2.75rem)] tracking-tight text-gold-deep">
            Nuestros Servicios
          </h2>
          <p className="mt-2 text-[clamp(1rem,2.4vw,1.125rem)] text-muted">
            Especialidades diseñadas para su bienestar
          </p>
        </header>

        {/* 1 column on phones, 2 on tablets (an odd last card is centered), 3 on desktop. */}
        <ul className="mx-auto grid max-w-md gap-5 sm:max-w-none sm:grid-cols-2 lg:grid-cols-3 lg:gap-6">
          {SERVICES.map((service) => (
            <li
              key={service.id}
              className="flex sm:max-lg:last:odd:col-span-2 sm:max-lg:last:odd:mx-auto sm:max-lg:last:odd:w-[calc(50%-0.625rem)]"
            >
              <ServiceCard service={service} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
