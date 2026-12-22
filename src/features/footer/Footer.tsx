import Logo from '@/components/logo/Logo.tsx';
import { BUSINESS } from '@/domain/business.ts';
import { NAV_LINKS } from '@/utils/constants.ts';
import SocialIcon from './components/social_icon/SocialIcon.tsx';

const HEADING = 'mb-4 text-[0.8125rem] font-semibold tracking-[0.16em] text-gold-deep uppercase';
const LINK = 'transition-colors hover:text-gold-deep';
const SOCIAL_LINK =
  'grid size-10 place-items-center rounded-full border border-line bg-surface text-gold-deep transition-colors hover:border-gold hover:bg-gold/10';

export default function Footer() {
  const year = new Date().getFullYear();

  return (
    <footer className="border-t border-line bg-surface text-[0.9375rem] text-muted">
      <div className="container-page grid gap-10 pt-14 pb-10 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_1fr]">
        <div>
          <div className="flex items-center gap-3">
            <Logo size={44} />
            <span className="font-display text-[1.375rem] text-gold-deep">{BUSINESS.shortName}</span>
          </div>
          <p className="mt-4 max-w-88">{BUSINESS.description}</p>
          <ul className="mt-5 flex gap-3">
            <li>
              <a
                className={SOCIAL_LINK}
                href={BUSINESS.social.instagram.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
              >
                <SocialIcon network="instagram" />
              </a>
            </li>
            <li>
              <a
                className={SOCIAL_LINK}
                href={BUSINESS.social.facebook.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
              >
                <SocialIcon network="facebook" />
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className={HEADING}>Contacto</h2>
          <ul className="flex flex-col gap-2.5">
            <li>
              <a className={LINK} href={BUSINESS.phone.href}>
                {BUSINESS.phone.display}
              </a>
            </li>
            <li>
              <a className={LINK} href={BUSINESS.whatsapp.href} target="_blank" rel="noopener noreferrer">
                {BUSINESS.whatsapp.display}
              </a>
            </li>
            <li>
              <a className={LINK} href={BUSINESS.social.instagram.href} target="_blank" rel="noopener noreferrer">
                {BUSINESS.social.instagram.display}
              </a>
            </li>
            <li>
              <a className={LINK} href={`mailto:${BUSINESS.email}`}>
                {BUSINESS.email}
              </a>
            </li>
            <li>
              <a className={LINK} href={BUSINESS.social.facebook.href} target="_blank" rel="noopener noreferrer">
                {BUSINESS.social.facebook.display}
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h2 className={HEADING}>Ubicación</h2>
          <address className="flex flex-col not-italic">
            {BUSINESS.address.lines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </address>
          <a
            className={`${LINK} mt-2.5 inline-block text-gold-deep underline underline-offset-3`}
            href={BUSINESS.address.mapUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Ver en el mapa
          </a>
          <iframe
            className="mt-4 aspect-4/3 w-full max-w-88 rounded-xl border border-line bg-cream"
            src={BUSINESS.address.mapEmbedUrl}
            title={`Mapa: ${BUSINESS.address.lines.join(', ')}`}
            loading="lazy"
            referrerPolicy="no-referrer-when-downgrade"
            allowFullScreen
          />
        </div>

        <div>
          <h2 className={HEADING}>Horario</h2>
          <dl className="flex flex-col gap-2">
            {BUSINESS.hours.map((entry) => (
              <div key={entry.days} className="flex max-w-72 justify-between gap-4">
                <dt>{entry.days}</dt>
                <dd className="text-ink">{entry.time}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>

      <div className="border-t border-line text-[0.8125rem]">
        <div className="container-page flex flex-col gap-3 py-5 md:flex-row md:items-center md:justify-between">
          <p>
            © {year} {BUSINESS.name}. Todos los derechos reservados.
          </p>
          <nav aria-label="Pie de página">
            <ul className="flex gap-5">
              {NAV_LINKS.map((link) => (
                <li key={link.sectionId}>
                  <a className={LINK} href={`#${link.sectionId}`}>
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </footer>
  );
}
