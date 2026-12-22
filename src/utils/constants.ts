/** DOM ids of the page sections, used as anchor targets by the navigation. */
export const SECTION_IDS = {
  welcome: "inicio",
  services: "servicios",
  appointment: "citas",
} as const;

export const NAV_LINKS = [
  { label: "Inicio", sectionId: SECTION_IDS.welcome },
  { label: "Servicios", sectionId: SECTION_IDS.services },
  { label: "Citas", sectionId: SECTION_IDS.appointment },
] as const;
