import { SERVICE_CATALOG, type ServiceId } from "../../../shared/business.ts";
import banosPhoto from "../../assets/services/banos.webp";
import cortesPhoto from "../../assets/services/cortes.webp";
import groomingPhoto from "../../assets/services/grooming.webp";

/**
 * Each service's photo. Use a 4:5 portrait WebP (960 × 1200) with the dog's face in the
 * upper third: the card's bottom edge fades into the text.
 */
const PHOTOS: Record<ServiceId, string> = {
  grooming: groomingPhoto,
  banos: banosPhoto,
  cortes: cortesPhoto,
};

/**
 * The services offered by the spa, with their photos. Names and descriptions live in
 * `shared/business.ts`, which the chat assistant also reads.
 */
export const SERVICES = SERVICE_CATALOG.map((service) => ({ ...service, image: PHOTOS[service.id] }));

export type Service = (typeof SERVICES)[number];
