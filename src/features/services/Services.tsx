import { SECTION_IDS } from '../../utils/constants.ts';
import ServiceCard from './components/service_card/ServiceCard.tsx';
import { SERVICES } from './services.ts';

export default function Services() {
  return (
    <section
      id={SECTION_IDS.services}
      aria-labelledby="services-title"
      className="border-t border-line bg-ink py-14 md:py-20"
    >
      <div className="container-page">
        <header className="mb-8 md:mb-12">
          <h2 id="services-title" className="text-[clamp(1.875rem,5vw,2.75rem)] font-bold text-gold">
            Nuestros Servicios
          </h2>
          <p className="mt-2 text-[clamp(1rem,2.4vw,1.125rem)] text-muted">
            Especialidades diseñadas para su bienestar
          </p>
        </header>

        <ul className="grid gap-5 lg:grid-cols-3">
          {SERVICES.map((service) => (
            <li key={service.id} className="flex">
              <ServiceCard service={service} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
