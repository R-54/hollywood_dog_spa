import type { Service } from '../../services.ts';

type Props = {
  service: Service;
};

/**
 * A tall photo card. Its description sits over the photo's faded lower edge, with the
 * service name in a gold pill at the bottom.
 */
export default function ServiceCard({ service }: Props) {
  return (
    <article className="group relative isolate flex w-full flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-card transition-[border-color,box-shadow] duration-300 hover:border-gold/60 hover:shadow-card-hover">
      {/* overflow-hidden keeps the hover zoom inside the frame, under the fade. */}
      <div className="relative -z-10 aspect-[5/6] w-full shrink-0 overflow-hidden">
        <img
          src={service.image}
          alt=""
          width={960}
          height={1200}
          loading="lazy"
          decoding="async"
          className="size-full object-cover object-[50%_28%] transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
        />
        <div className="absolute inset-0 bg-linear-to-t from-surface via-surface/50 via-25% to-transparent to-55%" />
      </div>

      <div className="relative -mt-14 flex flex-1 flex-col items-start px-6 pb-6 lg:px-7 lg:pb-7">
        {/* First in the markup so it heads the card for screen readers; shown last. */}
        <h3 className="order-last mt-auto rounded-full bg-gold-deep px-4 py-1.5 text-base font-semibold text-on-gold">
          {service.title}
        </h3>
        <p className="mb-5 text-[0.9375rem] leading-relaxed text-muted">{service.description}</p>
      </div>
    </article>
  );
}
