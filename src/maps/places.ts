import type { MapPlaceKind } from '../core/task';

/**
 * Las provincias, comunidades autónomas y ciudades de España, con los nombres
 * que se usan en clase. Los dibujos están en spain-geo.ts (mismos identificadores).
 */

export interface Province {
  id: string;
  name: string;
  /** Comunidad autónoma a la que pertenece. */
  community: string;
  /** Su capital (identificador de ciudad). */
  capital: string;
}

export interface Community {
  id: string;
  /** Nombre como se dice en clase ("Asturias", "Comunidad de Madrid"). */
  name: string;
  /** Nombre oficial, si es más largo ("Principado de Asturias"). */
  official?: string;
  /** Nombre corto para escribirlo en el mapa ("Madrid"). */
  short?: string;
  /** Capital (o capitales, en Canarias). */
  capitals: string[];
  /** Ceuta y Melilla son ciudades autónomas. */
  city?: boolean;
  /** Color de lápiz con el que se pinta en el mapa (como en la ficha). */
  color: number;
}

export const COMMUNITIES: Community[] = [
  { id: 'galicia', name: 'Galicia', capitals: ['santiago'], color: 0 },
  { id: 'asturias', name: 'Asturias', official: 'Principado de Asturias', capitals: ['oviedo'], color: 1 },
  { id: 'cantabria', name: 'Cantabria', capitals: ['santander'], color: 2 },
  { id: 'pais-vasco', name: 'País Vasco', capitals: ['vitoria'], color: 3 },
  { id: 'navarra', name: 'Navarra', official: 'Comunidad Foral de Navarra', capitals: ['pamplona'], color: 4 },
  { id: 'la-rioja', name: 'La Rioja', capitals: ['logrono'], color: 5 },
  { id: 'castilla-leon', name: 'Castilla y León', capitals: ['valladolid'], color: 6 },
  { id: 'aragon', name: 'Aragón', capitals: ['zaragoza'], color: 1 },
  { id: 'cataluna', name: 'Cataluña', capitals: ['barcelona'], color: 2 },
  { id: 'madrid', name: 'Comunidad de Madrid', short: 'Madrid', capitals: ['madrid'], color: 3 },
  { id: 'castilla-la-mancha', name: 'Castilla-La Mancha', capitals: ['toledo'], color: 0 },
  { id: 'extremadura', name: 'Extremadura', capitals: ['merida'], color: 4 },
  { id: 'valenciana', name: 'Comunidad Valenciana', short: 'C. Valenciana', capitals: ['valencia'], color: 5 },
  { id: 'murcia', name: 'Región de Murcia', short: 'Murcia', capitals: ['murcia'], color: 3 },
  { id: 'andalucia', name: 'Andalucía', capitals: ['sevilla'], color: 2 },
  { id: 'baleares', name: 'Islas Baleares', short: 'Baleares', capitals: ['palma'], color: 6 },
  { id: 'canarias', name: 'Canarias', capitals: ['santa-cruz', 'las-palmas'], color: 1 },
  { id: 'ceuta', name: 'Ceuta', capitals: ['ceuta'], city: true, color: 5 },
  { id: 'melilla', name: 'Melilla', capitals: ['melilla'], city: true, color: 5 },
];

const p = (id: string, name: string, community: string, capital = id): Province => ({ id, name, community, capital });

/** Las 50 provincias y las dos ciudades autónomas, comunidad a comunidad. */
export const PROVINCES: Province[] = [
  p('a-coruna', 'A Coruña', 'galicia'),
  p('lugo', 'Lugo', 'galicia'),
  p('ourense', 'Ourense', 'galicia'),
  p('pontevedra', 'Pontevedra', 'galicia'),
  p('asturias', 'Asturias', 'asturias', 'oviedo'),
  p('cantabria', 'Cantabria', 'cantabria', 'santander'),
  p('bizkaia', 'Bizkaia', 'pais-vasco', 'bilbao'),
  p('gipuzkoa', 'Gipuzkoa', 'pais-vasco', 'san-sebastian'),
  p('alava', 'Álava', 'pais-vasco', 'vitoria'),
  p('navarra', 'Navarra', 'navarra', 'pamplona'),
  p('la-rioja', 'La Rioja', 'la-rioja', 'logrono'),
  p('leon', 'León', 'castilla-leon'),
  p('zamora', 'Zamora', 'castilla-leon'),
  p('salamanca', 'Salamanca', 'castilla-leon'),
  p('valladolid', 'Valladolid', 'castilla-leon'),
  p('palencia', 'Palencia', 'castilla-leon'),
  p('burgos', 'Burgos', 'castilla-leon'),
  p('soria', 'Soria', 'castilla-leon'),
  p('segovia', 'Segovia', 'castilla-leon'),
  p('avila', 'Ávila', 'castilla-leon'),
  p('huesca', 'Huesca', 'aragon'),
  p('zaragoza', 'Zaragoza', 'aragon'),
  p('teruel', 'Teruel', 'aragon'),
  p('lleida', 'Lleida', 'cataluna'),
  p('girona', 'Girona', 'cataluna'),
  p('barcelona', 'Barcelona', 'cataluna'),
  p('tarragona', 'Tarragona', 'cataluna'),
  p('madrid', 'Madrid', 'madrid'),
  p('guadalajara', 'Guadalajara', 'castilla-la-mancha'),
  p('toledo', 'Toledo', 'castilla-la-mancha'),
  p('cuenca', 'Cuenca', 'castilla-la-mancha'),
  p('ciudad-real', 'Ciudad Real', 'castilla-la-mancha'),
  p('albacete', 'Albacete', 'castilla-la-mancha'),
  p('caceres', 'Cáceres', 'extremadura'),
  p('badajoz', 'Badajoz', 'extremadura'),
  p('castellon', 'Castellón', 'valenciana'),
  p('valencia', 'Valencia', 'valenciana'),
  p('alicante', 'Alicante', 'valenciana'),
  p('murcia', 'Murcia', 'murcia'),
  p('baleares', 'Islas Baleares', 'baleares', 'palma'),
  p('huelva', 'Huelva', 'andalucia'),
  p('sevilla', 'Sevilla', 'andalucia'),
  p('cordoba', 'Córdoba', 'andalucia'),
  p('jaen', 'Jaén', 'andalucia'),
  p('cadiz', 'Cádiz', 'andalucia'),
  p('malaga', 'Málaga', 'andalucia'),
  p('granada', 'Granada', 'andalucia'),
  p('almeria', 'Almería', 'andalucia'),
  p('las-palmas', 'Las Palmas', 'canarias'),
  p('santa-cruz', 'Santa Cruz de Tenerife', 'canarias'),
  p('ceuta', 'Ceuta', 'ceuta'),
  p('melilla', 'Melilla', 'melilla'),
];

/** Nombres de las ciudades que salen en el mapa. */
export const CITIES: Record<string, string> = {
  'a-coruna': 'A Coruña',
  lugo: 'Lugo',
  ourense: 'Ourense',
  pontevedra: 'Pontevedra',
  santiago: 'Santiago de Compostela',
  oviedo: 'Oviedo',
  santander: 'Santander',
  bilbao: 'Bilbao',
  'san-sebastian': 'San Sebastián',
  vitoria: 'Vitoria',
  pamplona: 'Pamplona',
  logrono: 'Logroño',
  leon: 'León',
  zamora: 'Zamora',
  salamanca: 'Salamanca',
  valladolid: 'Valladolid',
  palencia: 'Palencia',
  burgos: 'Burgos',
  soria: 'Soria',
  segovia: 'Segovia',
  avila: 'Ávila',
  huesca: 'Huesca',
  zaragoza: 'Zaragoza',
  teruel: 'Teruel',
  lleida: 'Lleida',
  girona: 'Girona',
  barcelona: 'Barcelona',
  tarragona: 'Tarragona',
  madrid: 'Madrid',
  guadalajara: 'Guadalajara',
  toledo: 'Toledo',
  cuenca: 'Cuenca',
  'ciudad-real': 'Ciudad Real',
  albacete: 'Albacete',
  caceres: 'Cáceres',
  badajoz: 'Badajoz',
  merida: 'Mérida',
  castellon: 'Castellón',
  valencia: 'Valencia',
  alicante: 'Alicante',
  murcia: 'Murcia',
  palma: 'Palma',
  huelva: 'Huelva',
  sevilla: 'Sevilla',
  cordoba: 'Córdoba',
  jaen: 'Jaén',
  cadiz: 'Cádiz',
  malaga: 'Málaga',
  granada: 'Granada',
  almeria: 'Almería',
  'las-palmas': 'Las Palmas de Gran Canaria',
  'santa-cruz': 'Santa Cruz de Tenerife',
  ceuta: 'Ceuta',
  melilla: 'Melilla',
};

export const SEAS: Record<string, string> = {
  cantabrico: 'Mar Cantábrico',
  atlantico: 'Océano Atlántico',
  mediterraneo: 'Mar Mediterráneo',
};

export const COUNTRIES: Record<string, string> = {
  portugal: 'Portugal',
  francia: 'Francia',
  andorra: 'Andorra',
  marruecos: 'Marruecos',
  argelia: 'Argelia',
};

export function province(id: string): Province {
  const found = PROVINCES.find((x) => x.id === id);
  if (!found) throw new Error(`Provincia desconocida: ${id}`);
  return found;
}

export function community(id: string): Community {
  const found = COMMUNITIES.find((c) => c.id === id);
  if (!found) throw new Error(`Comunidad desconocida: ${id}`);
  return found;
}

export function provincesOf(communityId: string): Province[] {
  return PROVINCES.filter((x) => x.community === communityId);
}

export function cityName(id: string): string {
  const name = CITIES[id];
  if (!name) throw new Error(`Ciudad desconocida: ${id}`);
  return name;
}

/** "Santa Cruz de Tenerife y Las Palmas de Gran Canaria". */
export function capitalsText(c: Community): string {
  return c.capitals.map(cityName).join(' y ');
}

/** Nombre de un sitio del mapa, sea lo que sea (provincia, comunidad, ciudad, mar o país). */
export function placeName(kind: PlaceKind, id: string): string {
  switch (kind) {
    case 'province':
      return province(id).name;
    case 'community':
      return community(id).name;
    case 'city':
      return cityName(id);
    case 'sea':
      return SEAS[id] ?? id;
    case 'country':
      return COUNTRIES[id] ?? id;
  }
}

export type PlaceKind = MapPlaceKind;
