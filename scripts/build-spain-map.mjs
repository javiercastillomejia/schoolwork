/**
 * Genera src/maps/spain-geo.ts: el mapa de España por provincias, ya
 * proyectado y simplificado, listo para dibujarlo en SVG sin librerías.
 *
 * Datos: es-atlas (IGN, licencia MIT) y world-atlas (Natural Earth, dominio
 * público) para Portugal, Francia, Andorra y el norte de África.
 * Proyección: geoConicConformalSpain (d3-composite-projections), que acerca
 * las Canarias y les pone su recuadro, como en los mapas del cole.
 *
 * Solo hace falta para volver a generar el mapa:
 *   npm i --no-save es-atlas world-atlas d3-geo d3-composite-projections topojson-client topojson-simplify
 *   node scripts/build-spain-map.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { geoConicConformal, geoContains, geoPath } from 'd3-geo';
// El índice del paquete no se puede importar en Node (le faltan las extensiones).
import geoConicConformalSpain from 'd3-composite-projections/src/conicConformalSpain.js';
import { feature, mesh, merge } from 'topojson-client';
import { presimplify, quantile, simplify } from 'topojson-simplify';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const out = process.argv[2] ?? resolve(here, '../src/maps/spain-geo.ts');

const W = 1000;
const H = 740;

/** Código INE de cada provincia → identificador de la app. */
const PROVINCES = {
  15: 'a-coruna', 27: 'lugo', 32: 'ourense', 36: 'pontevedra',
  33: 'asturias', 39: 'cantabria',
  48: 'bizkaia', 20: 'gipuzkoa', '01': 'alava',
  31: 'navarra', 26: 'la-rioja',
  24: 'leon', 49: 'zamora', 37: 'salamanca', 47: 'valladolid', 34: 'palencia', '09': 'burgos', 42: 'soria', 40: 'segovia', '05': 'avila',
  22: 'huesca', 50: 'zaragoza', 44: 'teruel',
  25: 'lleida', 17: 'girona', '08': 'barcelona', 43: 'tarragona',
  28: 'madrid',
  19: 'guadalajara', 45: 'toledo', 16: 'cuenca', 13: 'ciudad-real', '02': 'albacete',
  10: 'caceres', '06': 'badajoz',
  12: 'castellon', 46: 'valencia', '03': 'alicante',
  30: 'murcia',
  '07': 'baleares',
  21: 'huelva', 41: 'sevilla', 14: 'cordoba', 23: 'jaen', 11: 'cadiz', 29: 'malaga', 18: 'granada', '04': 'almeria',
  35: 'las-palmas', 38: 'santa-cruz',
  51: 'ceuta', 52: 'melilla',
};

/** Ciudades: [longitud, latitud] y la provincia en la que están. */
const CITIES = {
  'a-coruna': [-8.41, 43.36, 'a-coruna'],
  lugo: [-7.56, 43.01, 'lugo'],
  ourense: [-7.86, 42.34, 'ourense'],
  pontevedra: [-8.64, 42.43, 'pontevedra'],
  santiago: [-8.54, 42.88, 'a-coruna'],
  oviedo: [-5.85, 43.36, 'asturias'],
  santander: [-3.81, 43.46, 'cantabria'],
  bilbao: [-2.93, 43.26, 'bizkaia'],
  'san-sebastian': [-1.98, 43.31, 'gipuzkoa'],
  vitoria: [-2.67, 42.85, 'alava'],
  pamplona: [-1.64, 42.81, 'navarra'],
  logrono: [-2.45, 42.47, 'la-rioja'],
  leon: [-5.57, 42.6, 'leon'],
  zamora: [-5.74, 41.5, 'zamora'],
  salamanca: [-5.66, 40.97, 'salamanca'],
  valladolid: [-4.72, 41.65, 'valladolid'],
  palencia: [-4.53, 42.01, 'palencia'],
  burgos: [-3.7, 42.34, 'burgos'],
  soria: [-2.47, 41.76, 'soria'],
  segovia: [-4.12, 40.95, 'segovia'],
  avila: [-4.7, 40.66, 'avila'],
  huesca: [-0.41, 42.14, 'huesca'],
  zaragoza: [-0.88, 41.65, 'zaragoza'],
  teruel: [-1.11, 40.34, 'teruel'],
  lleida: [0.62, 41.62, 'lleida'],
  girona: [2.82, 41.98, 'girona'],
  barcelona: [2.15, 41.4, 'barcelona'],
  tarragona: [1.24, 41.12, 'tarragona'],
  madrid: [-3.7, 40.42, 'madrid'],
  guadalajara: [-3.17, 40.63, 'guadalajara'],
  toledo: [-4.02, 39.86, 'toledo'],
  cuenca: [-2.13, 40.07, 'cuenca'],
  'ciudad-real': [-3.93, 38.99, 'ciudad-real'],
  albacete: [-1.86, 38.99, 'albacete'],
  caceres: [-6.37, 39.47, 'caceres'],
  badajoz: [-6.97, 38.88, 'badajoz'],
  merida: [-6.34, 38.92, 'badajoz'],
  castellon: [-0.05, 39.99, 'castellon'],
  valencia: [-0.39, 39.47, 'valencia'],
  alicante: [-0.49, 38.35, 'alicante'],
  murcia: [-1.13, 37.99, 'murcia'],
  palma: [2.65, 39.58, 'baleares'],
  huelva: [-6.94, 37.26, 'huelva'],
  sevilla: [-5.98, 37.39, 'sevilla'],
  cordoba: [-4.78, 37.89, 'cordoba'],
  jaen: [-3.79, 37.78, 'jaen'],
  cadiz: [-6.21, 36.52, 'cadiz'],
  malaga: [-4.42, 36.73, 'malaga'],
  granada: [-3.6, 37.18, 'granada'],
  almeria: [-2.46, 36.84, 'almeria'],
  'las-palmas': [-15.43, 28.11, 'las-palmas'],
  'santa-cruz': [-16.26, 28.47, 'santa-cruz'],
  ceuta: [-5.32, 35.89, 'ceuta'],
  melilla: [-2.94, 35.29, 'melilla'],
};

/** Dónde se escribe el nombre de cada mar y del océano. */
const SEAS = {
  cantabrico: [-4.9, 43.78],
  atlantico: [-10.5, 42.3],
  mediterraneo: [1.6, 38.1],
};

/** Dónde aterriza la canguro en cada país vecino. */
const COUNTRY_POINTS = {
  portugal: [-8.1, 39.6],
  francia: [0.8, 43.75],
  andorra: [1.55, 42.55],
  marruecos: [-5.2, 34.9],
  argelia: [-0.6, 35.3],
};

/** Puntos de aterrizaje de la canguro retocados a mano (los centroides caen mal). */
const NUDGE = {
  cadiz: [-5.75, 36.6],
  barcelona: [1.95, 41.65],
  'a-coruna': [-8.2, 43.1],
  asturias: [-5.9, 43.3],
  'la-rioja': [-2.5, 42.3],
  valencia: [-0.8, 39.35],
  alicante: [-0.6, 38.55],
  girona: [2.6, 42.05],
  baleares: [2.95, 39.62],
  gipuzkoa: [-2.15, 43.13],
  bizkaia: [-2.88, 43.22],
};

const projection = geoConicConformalSpain();
const es = require('es-atlas/es/provinces.json');
const world = require('world-atlas/countries-50m.json');

// Simplificar: se queda con lo que se ve a este tamaño (≈ 70 KB de trazos).
const topo = simplify(presimplify(es), quantile(presimplify(es), 0.3));

const keep = (g) => g.id !== '54'; // Gibraltar no es una provincia
const provinces = feature(topo, {
  type: 'GeometryCollection',
  geometries: topo.objects.provinces.geometries.filter(keep),
});

projection.fitExtent(
  [
    [16, 16],
    [W - 16, H - 16],
  ],
  provinces,
);
const path = geoPath(projection).digits(1);

const round = (n) => Math.round(n * 10) / 10;
/** Los mares caen fuera del recorte de la proyección: se proyectan sin recortar. */
const open = () =>
  geoConicConformal().rotate([5, -38.6]).parallels([0, 60]).scale(projection.scale()).translate(projection.translate());
const pt = (lonlat) => {
  const p = projection(lonlat) ?? open()(lonlat);
  if (!p) throw new Error(`Fuera del mapa: ${lonlat}`);
  return [round(p[0]), round(p[1])];
};

/** El trozo más grande de una provincia (para no aterrizar en una isla pequeña). */
function largest(f) {
  if (f.geometry.type !== 'MultiPolygon') return f;
  let best = null;
  let bestArea = -1;
  for (const coords of f.geometry.coordinates) {
    const part = { type: 'Feature', geometry: { type: 'Polygon', coordinates: coords } };
    const area = path.area(part);
    if (area > bestArea) {
      bestArea = area;
      best = part;
    }
  }
  return best;
}

const shapes = {};
for (const f of provinces.features) {
  const id = PROVINCES[f.id] ?? PROVINCES[Number(f.id)];
  if (!id) throw new Error(`Provincia sin identificador: ${f.id} ${f.properties.name}`);
  const nudge = NUDGE[id];
  const [x, y] = nudge ? pt(nudge) : path.centroid(largest(f)).map(round);
  const [[x0, y0], [x1, y1]] = path.bounds(f);
  shapes[id] = { d: path(f), x, y, box: [round(x0), round(y0), round(x1 - x0), round(y1 - y0)] };
}
for (const id of Object.values(PROVINCES)) if (!shapes[id]) throw new Error(`Falta ${id}`);

// Las ciudades tienen que caer en su provincia (con los datos sin simplificar).
const full = feature(es, es.objects.provinces);
const cities = {};
for (const [id, [lon, lat, province]] of Object.entries(CITIES)) {
  const f = full.features.find((g) => PROVINCES[g.id] === province || PROVINCES[Number(g.id)] === province);
  if (!geoContains(f, [lon, lat])) console.warn(`Aviso: ${id} no cae dentro de ${province}`);
  const [x, y] = pt([lon, lat]);
  cities[id] = { x, y };
}

const countryPoints = Object.fromEntries(Object.entries(COUNTRY_POINTS).map(([id, lonlat]) => [id, pt(lonlat)]));
const seas = Object.fromEntries(Object.entries(SEAS).map(([id, lonlat]) => [id, pt(lonlat)]));

// Bordes: entre provincias (finos), entre comunidades (gruesos) y la costa.
const regions = topo.objects.autonomous_regions;
const provinceBorders = path(mesh(topo, topo.objects.provinces, (a, b) => a !== b && keep(a) && keep(b)));
const communityBorders = path(mesh(topo, regions, (a, b) => a !== b));
const coast = path(merge(topo, topo.objects.provinces.geometries.filter(keep)));

// Los vecinos, con la misma proyección que la península (así no salen trozos de
// África dentro del recuadro de Canarias, que se tapa con un rectángulo de mar).
const NEIGHBOURS = { portugal: '620', francia: '250', andorra: '020', marruecos: '504', argelia: '012' };
const k = projection.scale();
const [tx, ty] = projection.translate();
const peninsula = geoConicConformal()
  .rotate([5, -38.6])
  .parallels([0, 60])
  .scale(k)
  .translate([tx, ty])
  .clipExtent([
    [-10, -10],
    [W + 10, H + 10],
  ]);
const check = Math.hypot(...[0, 1].map((i) => peninsula([-3.7, 40.4])[i] - projection([-3.7, 40.4])[i]));
if (check > 0.5) throw new Error('La proyección de los vecinos no cuadra con la de España');
const countries = feature(world, world.objects.countries).features;
const neighbourPaths = Object.fromEntries(
  Object.entries(NEIGHBOURS).map(([id, code]) => [id, geoPath(peninsula).digits(1)(countries.find((c) => c.id === code)) ?? '']),
);

// Recuadro de Canarias (el mismo que recorta la proyección).
const canaryBox = [tx - 0.1331 * k, ty + 0.053457 * k, 0.0977 * k, 0.036233 * k].map(round);
const frame = projection.getCompositionBorders();

const json = (v) => JSON.stringify(v);
const lines = [
  '// Generado por scripts/build-spain-map.mjs: no lo edites a mano.',
  '// Datos: es-atlas (IGN, MIT) y world-atlas (Natural Earth, dominio público).',
  '',
  `export const VIEW = { w: ${W}, h: ${H} } as const;`,
  '',
  '/** Cada provincia: trazo, punto donde aterriza la canguro y recuadro [x, y, ancho, alto]. */',
  'export const SHAPES: Record<string, { d: string; x: number; y: number; box: [number, number, number, number] }> = {',
  ...Object.entries(shapes).map(([id, s]) => `  ${json(id)}: { d: ${json(s.d)}, x: ${s.x}, y: ${s.y}, box: ${json(s.box)} },`),
  '};',
  '',
  '/** Ciudades (capitales), en coordenadas del mapa. */',
  'export const CITY_POINTS: Record<string, { x: number; y: number }> = {',
  ...Object.entries(cities).map(([id, c]) => `  ${json(id)}: { x: ${c.x}, y: ${c.y} },`),
  '};',
  '',
  '/** Dónde se escribe el nombre de cada mar. */',
  'export const SEA_POINTS: Record<string, { x: number; y: number }> = {',
  ...Object.entries(seas).map(([id, [x, y]]) => `  ${json(id)}: { x: ${x}, y: ${y} },`),
  '};',
  '',
  '/** Dónde aterriza la canguro en cada país vecino. */',
  'export const COUNTRY_POINTS: Record<string, { x: number; y: number }> = {',
  ...Object.entries(countryPoints).map(([id, [x, y]]) => `  ${json(id)}: { x: ${x}, y: ${y} },`),
  '};',
  '',
  `export const PROVINCE_BORDERS = ${json(provinceBorders)};`,
  `export const COMMUNITY_BORDERS = ${json(communityBorders)};`,
  `export const COAST = ${json(coast)};`,
  '/** Países vecinos (con la proyección de la península). */',
  'export const NEIGHBOURS: Record<string, string> = {',
  ...Object.entries(neighbourPaths).map(([id, d]) => `  ${json(id)}: ${json(d)},`),
  '};',
  `export const CANARY_FRAME = ${json(frame)};`,
  `/** Recuadro de Canarias: [x, y, ancho, alto]. */`,
  `export const CANARY_BOX = ${json(canaryBox)} as const;`,
  '',
];
writeFileSync(out, lines.join('\n'));
console.log(`Escrito ${out} (${Math.round(readFileSync(out).length / 1024)} KB)`);
