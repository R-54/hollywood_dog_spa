import logoLockup from '../../assets/logo-lockup.png';
import ButtonLink from '../../components/button_link/ButtonLink.tsx';
import { BUSINESS, SECTION_IDS } from '../../utils/constants.ts';
import ArrowIcon from '../../components/arrow_icon/ArrowIcon.tsx';
import GoldWaves from './components/gold_waves/GoldWaves.tsx';

export default function Welcome() {
  return (
    <section
      id={SECTION_IDS.welcome}
      aria-labelledby="welcome-title"
      className="relative isolate flex min-h-[calc(100svh-var(--header-height))] items-center overflow-hidden bg-ink bg-[radial-gradient(ellipse_60%_50%_at_50%_45%,rgb(217_180_67/0.08),transparent_70%),radial-gradient(ellipse_80%_60%_at_100%_0%,rgb(163_124_37/0.12),transparent_60%)] py-16"
    >
      <GoldWaves className="absolute inset-0 -z-10 size-full" />

      <div className="container-page flex flex-col items-center text-center">
        {/* Logo lockup (emblem | SHDS). Its black background blends into the section. */}
        <img
          src={logoLockup}
          alt=""
          width={725}
          height={360}
          fetchPriority="high"
          className="mb-9 h-auto w-[min(100%,26rem)] mix-blend-lighten"
        />

        <h1
          id="welcome-title"
          className="font-display text-[clamp(1.05rem,3.6vw,1.6rem)] font-medium tracking-[0.28em] text-gold-light uppercase"
        >
          {BUSINESS.name}
        </h1>
        <p className="mt-3 font-display text-[clamp(0.8rem,2.4vw,0.95rem)] tracking-[0.22em] text-gold uppercase">
          {BUSINESS.tagline}
        </p>
        <p className="mt-7 max-w-136 text-[clamp(1rem,2.4vw,1.125rem)] leading-relaxed text-muted">
          {BUSINESS.description} Reserva tu cita en minutos.
        </p>

        <div className="mt-11 flex w-full max-w-105 flex-col gap-3.5 sm:max-w-none sm:flex-row sm:justify-center">
          <ButtonLink className="sm:min-w-55" href={`#${SECTION_IDS.services}`}>
            Explorar Servicios
            <ArrowIcon />
          </ButtonLink>
          <ButtonLink variant="outline" className="sm:min-w-55" href={`#${SECTION_IDS.appointment}`}>
            Agendar Cita
            <ArrowIcon />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
