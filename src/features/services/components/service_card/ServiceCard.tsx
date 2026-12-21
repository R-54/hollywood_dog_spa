import type { Service } from '../../services.ts';
import ServiceIcon from '../service_icon/ServiceIcon.tsx';

type Props = {
  service: Service;
};

const priceFormat = new Intl.NumberFormat('es-MX', {
  style: 'currency',
  currency: 'MXN',
  maximumFractionDigits: 0,
});

export default function ServiceCard({ service }: Props) {
  return (
    <article className="group relative isolate flex min-h-48 w-full overflow-hidden rounded-2xl border border-line bg-surface shadow-[0_12px_32px_-16px_rgb(0_0_0/0.8)] transition-colors duration-300 hover:border-gold/50 sm:min-h-52">
      {/* Photo (or icon placeholder) fills the right side and fades into the card behind the text. */}
      <div className="absolute inset-y-0 right-0 -z-10 w-[55%]">
        {service.image ? (
          <img
            src={service.image}
            alt=""
            loading="lazy"
            decoding="async"
            className="size-full object-cover transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div className="grid size-full place-items-center bg-[radial-gradient(circle_at_65%_50%,rgb(217_180_67/0.16),transparent_65%)] pl-[30%]">
            <ServiceIcon icon={service.icon} className="size-16 text-gold/70 sm:size-20" />
          </div>
        )}
        <div className="absolute inset-0 bg-linear-to-r from-surface via-surface/60 to-transparent" />
      </div>

      <div className="flex w-[62%] flex-col items-start p-5 sm:p-6">
        <h3 className="text-xl font-semibold text-cream">{service.title}</h3>
        <p className="mt-2 mb-5 text-[0.9375rem] leading-snug text-muted">{service.description}</p>
        <p className="mt-auto rounded-full bg-gold px-3.5 py-1 text-[0.9375rem] font-semibold text-[#17130a]">
          Desde {priceFormat.format(service.priceFrom)} MXN
        </p>
      </div>
    </article>
  );
}
