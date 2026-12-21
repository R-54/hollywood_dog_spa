import bichonPhoto from '../../assets/recent_dogs/bichon.webp';
import cavalierPhoto from '../../assets/recent_dogs/cavalier.webp';
import corgiPhoto from '../../assets/recent_dogs/corgi.webp';
import goldenPhoto from '../../assets/recent_dogs/golden.webp';
import pomeraniaPhoto from '../../assets/recent_dogs/pomerania.webp';

export type RecentDog = {
  id: string;
  /**
   * Imported photo URL. Use a 4:5 portrait WebP, 800 × 1000, about 100–130 KB,
   * saved in `src/assets/recent_dogs/`.
   */
  image: string;
  /** Describes the photo for screen readers. */
  alt: string;
};

/**
 * Dogs recently groomed at the spa, shown in the welcome carousel in this order.
 * To add one, put its photo in `src/assets/recent_dogs/`, import it above and add an entry.
 */
export const RECENT_DOGS: readonly RecentDog[] = [
  { id: 'golden', image: goldenPhoto, alt: 'Golden retriever sonriente recién bañado y cepillado' },
  { id: 'pomerania', image: pomeraniaPhoto, alt: 'Pomerania de pie sobre sus patas traseras, recién arreglado' },
  { id: 'cavalier', image: cavalierPhoto, alt: 'Cavalier King Charles recostado y feliz después de su grooming' },
  { id: 'bichon', image: bichonPhoto, alt: 'Bichón frisé con su corte redondo recién hecho' },
  { id: 'corgi', image: corgiPhoto, alt: 'Corgi sonriente sobre la mesa de grooming' },
];
