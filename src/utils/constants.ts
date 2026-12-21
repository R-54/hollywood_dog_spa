/**
 * Business details shown across the site.
 *
 * TODO: the contact details, address, hours and social links below are
 * placeholders. Replace them with the client's real information before launch.
 */
export const BUSINESS = {
  name: 'Salón Hollywood Dog Spa',
  shortName: 'Hollywood Spa',
  tagline: 'Calidad, Seguridad, Confianza',
  description:
    'Grooming, baños especializados y cortes de estilo para tu perrito, con el cuidado y el cariño que merece.',
  phone: { display: '+52 55 0000 0000', href: 'tel:+525500000000' },
  whatsapp: { display: 'WhatsApp', href: 'https://wa.me/525500000000' },
  email: 'contacto@ejemplo.com',
  address: {
    lines: ['Calle Ejemplo 123, Col. Centro', 'Ciudad de México, CP 00000'],
    mapUrl: 'https://www.google.com/maps',
  },
  hours: [
    { days: 'Lunes a viernes', time: '9:00 – 19:00' },
    { days: 'Sábado', time: '9:00 – 15:00' },
    { days: 'Domingo', time: 'Cerrado' },
  ],
  social: {
    instagram: 'https://www.instagram.com/',
    facebook: 'https://www.facebook.com/',
  },
} as const;

/** DOM ids of the page sections, used as anchor targets by the navigation. */
export const SECTION_IDS = {
  welcome: 'inicio',
  services: 'servicios',
  appointment: 'citas',
} as const;

export const NAV_LINKS = [
  { label: 'Inicio', sectionId: SECTION_IDS.welcome },
  { label: 'Servicios', sectionId: SECTION_IDS.services },
  { label: 'Citas', sectionId: SECTION_IDS.appointment },
] as const;
