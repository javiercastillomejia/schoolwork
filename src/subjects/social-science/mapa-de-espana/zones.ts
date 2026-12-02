import { provincesOf } from '../../../maps/places';

/**
 * Las zonas en que se estudia el mapa, de comunidad en comunidad (los temas
 * de provincias). Cada provincia está en una sola zona.
 */
export interface Zone {
  id: string;
  emoji: string;
  title: string;
  subtitle: string;
  communities: string[];
}

export const ZONES: Zone[] = [
  {
    id: 'noroeste',
    emoji: '🌧️',
    title: 'Galicia, Asturias y Cantabria',
    subtitle: 'El noroeste, junto al Mar Cantábrico',
    communities: ['galicia', 'asturias', 'cantabria'],
  },
  {
    id: 'vasco-navarra',
    emoji: '🍇',
    title: 'País Vasco, Navarra y La Rioja',
    subtitle: 'El norte, junto a Francia',
    communities: ['pais-vasco', 'navarra', 'la-rioja'],
  },
  {
    id: 'castilla-leon',
    emoji: '🏰',
    title: 'Castilla y León',
    subtitle: 'La comunidad más grande: 9 provincias',
    communities: ['castilla-leon'],
  },
  {
    id: 'noreste',
    emoji: '⛰️',
    title: 'Aragón y Cataluña',
    subtitle: 'Del Pirineo al Mar Mediterráneo',
    communities: ['aragon', 'cataluna'],
  },
  {
    id: 'centro',
    emoji: '🌻',
    title: 'El centro y el oeste',
    subtitle: 'Madrid, Castilla-La Mancha y Extremadura',
    communities: ['madrid', 'castilla-la-mancha', 'extremadura'],
  },
  {
    id: 'este',
    emoji: '🍊',
    title: 'El este y las Baleares',
    subtitle: 'Comunidad Valenciana, Murcia e Islas Baleares',
    communities: ['valenciana', 'murcia', 'baleares'],
  },
  {
    id: 'sur',
    emoji: '☀️',
    title: 'El sur y las Canarias',
    subtitle: 'Andalucía y Canarias',
    communities: ['andalucia', 'canarias'],
  },
];

/** Provincias de una zona, en el orden de la ficha. */
export function zoneProvinces(zone: Zone): string[] {
  return zone.communities.flatMap((c) => provincesOf(c).map((p) => p.id));
}
