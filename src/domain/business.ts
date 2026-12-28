/**
 * Business details used by the website and the chat assistant's server. Plain data with no
 * imports, so it runs in the browser and in Node.
 *
 * TODO: the hours below are placeholders.
 * Replace them with the client's real hours before launch.
 */

export const BUSINESS = {
  name: 'Salón Hollywood Dog Spa',
  shortName: 'SHDS',
  tagline: 'Calidad, Seguridad, Confianza',
  description:
    'Grooming, baños especializados y cortes de estilo para tu perrito, con el cuidado y el cariño que merece.',
  phone: { display: '+52 833 292 3057', href: 'tel:+528332923057' },
  whatsapp: { display: 'WhatsApp', href: 'https://wa.me/528332923057' },
  email: 'dogspasalonhollywood@gmail.com',
  address: {
    lines: ['Av. Francisco Sarabia 1512b, Ricardo Flores Magon, 89460', 'Tampico, Tamaulipas'],
    /** Opens the salon's Google Maps listing (`cid` is the listing's id). */
    mapUrl: 'https://www.google.com/maps?cid=2639691060935190917',
    /** The map shown in the footer: the `src` of the iframe from Google Maps, Share > Embed a map. */
    mapEmbedUrl:
      'https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d3692.6767854234145!2d-97.8489788!3d22.252338899999998!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x85d7f9005d34e3fd%3A0x24a21108c3d0e985!2sEstetica%20canina%20Sal%C3%B3n%20Hollywood%20dog%20spa!5e0!3m2!1ses!2smx!4v1798492171980!5m2!1ses!2smx',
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
