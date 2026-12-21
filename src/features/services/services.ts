import type { ComponentProps } from 'react';
import type ServiceIcon from './components/service_icon/ServiceIcon.tsx';

export type Service = {
  id: string;
  title: string;
  description: string;
  /** Starting price in MXN. */
  priceFrom: number;
  /** Shown in place of the photo while `image` is not set. */
  icon: ComponentProps<typeof ServiceIcon>['icon'];
  /**
   * Imported photo URL, e.g. `import grooming from '../../assets/services/grooming.jpg'`.
   * Use a landscape or square photo with the dog on the right half.
   */
  image?: string;
};

/**
 * The services offered by the spa.
 *
 * TODO: confirm prices and descriptions with the client, and add a photo for each service.
 */
export const SERVICES: readonly Service[] = [
  {
    id: 'grooming',
    title: 'Grooming Completo',
    description: 'Baño, cepillado profundo, corte de uñas, limpieza de oídos, perfume y accesorio.',
    priceFrom: 450,
    icon: 'brush',
  },
  {
    id: 'banos',
    title: 'Baños Especializados',
    description: 'Hidromasaje, shampoo hipoalergénico, secado profesional y aromaterapia.',
    priceFrom: 400,
    icon: 'bath',
  },
  {
    id: 'cortes',
    title: 'Cortes de Estilo',
    description: 'Corte según raza, a tijera o máquina, perfilado facial y peinado.',
    priceFrom: 350,
    icon: 'scissors',
  },
];
