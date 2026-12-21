import banosPhoto from '../../assets/services/banos.webp';
import cortesPhoto from '../../assets/services/cortes.webp';
import groomingPhoto from '../../assets/services/grooming.webp';

export type Service = {
  id: string;
  title: string;
  description: string;
  /**
   * Imported photo URL. Use a 4:5 portrait WebP (960 × 1200) with the dog's face in the
   * upper third: the card's bottom edge fades into the text.
   */
  image: string;
};

/**
 * The services offered by the spa.
 *
 * TODO: confirm the descriptions with the client.
 */
export const SERVICES: readonly Service[] = [
  {
    id: 'grooming',
    title: 'Grooming Completo',
    description: 'Baño, cepillado profundo, corte de uñas, limpieza de oídos, perfume y accesorio.',
    image: groomingPhoto,
  },
  {
    id: 'banos',
    title: 'Baños Especializados',
    description: 'Hidromasaje, shampoo hipoalergénico, secado profesional y aromaterapia.',
    image: banosPhoto,
  },
  {
    id: 'cortes',
    title: 'Cortes de Estilo',
    description: 'Corte según raza, a tijera o máquina, perfilado facial y peinado.',
    image: cortesPhoto,
  },
];
