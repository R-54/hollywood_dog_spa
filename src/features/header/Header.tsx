'use client';

import { useEffect, useState } from 'react';
import ButtonLink from '@/components/button_link/ButtonLink.tsx';
import Logo from '@/components/logo/Logo.tsx';
import { BUSINESS } from '@/domain/business.ts';
import { NAV_LINKS, SECTION_IDS } from '@/utils/constants.ts';
import ThemeToggle from './components/theme_toggle/ThemeToggle.tsx';

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    if (!menuOpen) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [menuOpen]);

  const closeMenu = () => setMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 h-(--header-height) border-b border-line bg-cream/90 backdrop-blur-md">
      <div className="container-page relative flex h-full items-center justify-between">
        <a className="flex items-center gap-3.5" href={`#${SECTION_IDS.welcome}`} onClick={closeMenu}>
          <Logo size={42} />
          <span className="font-display text-2xl font-thin tracking-wide text-gold-deep">
            {BUSINESS.shortName}
          </span>
        </a>

        <div className="flex items-center gap-1 md:order-last md:-mr-2.5">
          <ThemeToggle />
          <button
            type="button"
            className="group -mr-2.5 flex size-11 cursor-pointer flex-col justify-center gap-1.5 p-2.5 md:hidden"
            aria-expanded={menuOpen}
            aria-controls="site-nav"
            aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="block h-0.5 rounded-xs bg-gold-deep transition duration-200 group-aria-expanded:translate-y-2 group-aria-expanded:rotate-45" />
            <span className="block h-0.5 rounded-xs bg-gold-deep transition duration-200 group-aria-expanded:opacity-0" />
            <span className="block h-0.5 rounded-xs bg-gold-deep transition duration-200 group-aria-expanded:-translate-y-2 group-aria-expanded:-rotate-45" />
          </button>
        </div>

        <nav
          id="site-nav"
          aria-label="Principal"
          className={`${menuOpen ? 'flex' : 'hidden'} absolute inset-x-0 top-full flex-col gap-4 border-b border-line bg-surface px-5 pt-4 pb-6 shadow-card md:static md:mr-4 md:ml-auto md:flex md:flex-row md:items-center md:gap-8 md:border-0 md:bg-transparent md:p-0 md:shadow-none`}
        >
          <ul className="flex flex-col md:flex-row md:gap-7">
            {NAV_LINKS.map((link) => (
              <li key={link.sectionId}>
                <a
                  className="relative block border-b border-line px-1 py-3 text-[1.0625rem] transition-colors hover:text-gold-deep md:border-0 md:px-0 md:py-1.5 md:text-[0.9375rem] md:text-muted md:after:absolute md:after:inset-x-0 md:after:bottom-0 md:after:h-0.5 md:after:scale-x-0 md:after:bg-gold md:after:transition-transform md:hover:after:scale-x-100"
                  href={`#${link.sectionId}`}
                  onClick={closeMenu}
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
          <ButtonLink size="sm" href={`#${SECTION_IDS.appointment}`} onClick={closeMenu}>
            Agendar Cita
          </ButtonLink>
        </nav>
      </div>
    </header>
  );
}
