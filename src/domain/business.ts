/**
 * Business details used by the website and the chat assistant's server. Plain data with no
 * imports, so it runs in the browser and in Node.
 *
 * TODO: the phone, WhatsApp and hours below are placeholders.
 * Replace them with the client's real information before launch.
 */
const MAP_QUERY = encodeURIComponent('Av. Francisco Sarabia 1512, Tampico, Tamaulipas');

export const BUSINESS = {
  name: 'Salón Hollywood Dog Spa',
  shortName: 'SHDS',
  tagline: 'Calidad, Seguridad, Confianza',
  description:
    'Grooming, baños especializados y cortes de estilo para tu perrito, con el cuidado y el cariño que merece.',
  phone: { display: '+52 55 0000 0000', href: 'tel:+525500000000' },
  whatsapp: { display: 'WhatsApp', href: 'https://wa.me/525500000000' },
  email: 'dogspasalonhollywood@gmail.com',
  address: {
    lines: ['Av. Francisco Sarabia 1512', 'Tampico, Tamaulipas'],
    /** Opens the address in Google Maps. */
    mapUrl: `https://www.google.com/maps/search/?api=1&query=${MAP_QUERY}`,
    /** The embeddable map shown in the footer (no API key needed). */
    mapEmbedUrl: `https://www.google.com/maps?q=${MAP_QUERY}&output=embed`,
  },
  /** Shown on the site and told by the assistant. Keep in step with `SLOTS_BY_WEEKDAY` in `schedule.ts`. */
  hours: [
    { days: 'Lunes a viernes', time: '9:00 – 17:00' },
    { days: 'Sábado y domingo', time: '10:00 – 16:00' },
  ],
  social: {
    instagram: { display: '@shds_dog_spa', href: 'https://www.instagram.com/shds_dog_spa' },
    facebook: { display: 'Facebook', href: 'https://www.facebook.com/share/18d2Xc7QAR/' },
  },
} as const;

/**
 * The services offered by the spa. The website adds a photo to each one by `id`
 * (`src/features/services/services.ts`).
 *
 * TODO: confirm the descriptions with the client.
 */
export const SERVICE_CATALOG = [
  {
    id: 'grooming',
    title: 'Grooming',
    description: 'Baño, cepillado profundo, corte de uñas, limpieza de oídos, perfume y accesorio.',
  },
  {
    id: 'banos',
    title: 'Baños',
    description: 'Hidromasaje, shampoo hipoalergénico, secado profesional y aromaterapia.',
  },
  {
    id: 'cortes',
    title: 'Cortes',
    description: 'Corte según raza, a tijera o máquina, perfilado facial y peinado.',
  },
] as const;

export type ServiceId = (typeof SERVICE_CATALOG)[number]['id'];
