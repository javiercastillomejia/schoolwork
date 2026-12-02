import type { StudyBlock, Topic } from '../../../core/types';
import { capitalsText, community, COMMUNITIES, provincesOf } from '../../../maps/places';
import { CAPITALS } from './questions';
import { ZONES, zoneProvinces } from './zones';

/**
 * Temas y fichas de estudio. Salen de las dos fichas del cole (el mapa de
 * provincias y el de comunidades autónomas): ver CONTENT.md.
 */

export const TOPICS: Topic[] = [
  { id: 'mapa', emoji: '🗺️', title: 'España en el mapa', subtitle: 'Mares, océano, islas y países vecinos' },
  ...ZONES.map(({ id, emoji, title, subtitle }) => ({ id, emoji, title, subtitle })),
  { id: 'comunidades', emoji: '🧩', title: 'Las comunidades autónomas', subtitle: '17 comunidades y 2 ciudades autónomas' },
  { id: 'capitales', emoji: '📍', title: 'Las capitales', subtitle: 'La capital de cada comunidad' },
];

const names = (list: string[]) => (list.length < 2 ? list.join('') : `${list.slice(0, -1).join(', ')} y ${list[list.length - 1]}`);

/** Fila de la tabla de una comunidad: nombre, provincias y capital. */
function communityRow(id: string): string[] {
  const c = community(id);
  return [`**${c.name}**`, names(provincesOf(id).map((p) => p.name)), capitalsText(c)];
}

const TABLE_HEAD = ['Comunidad', 'Provincias', 'Capital'];

/** Lo que cambia en cada zona: introducción, trucos y notas. */
const ZONE_EXTRA: Record<string, { intro: string; tips: string[]; note?: string }> = {
  noroeste: {
    intro:
      'En el noroeste, junto al **Mar Cantábrico** y al **Océano Atlántico**, están **Galicia**, **Asturias** y **Cantabria**. Asturias y Cantabria tienen **una sola provincia**, que se llama igual que la comunidad.',
    tips: [
      '**Galicia** tiene 4 provincias: **A Coruña** y **Lugo** arriba, **Pontevedra** y **Ourense** abajo. Ourense es la única sin mar.',
      'Las capitales que no se llaman como su provincia: **Asturias** → **Oviedo** y **Cantabria** → **Santander**.',
    ],
    note: 'En la ficha de provincias pone «Logo»: es Lugo.',
  },
  'vasco-navarra': {
    intro:
      'Un poco más al este, junto a **Francia**, están el **País Vasco**, **Navarra** y **La Rioja**. Navarra y La Rioja tienen **una sola provincia**.',
    tips: [
      '**País Vasco** tiene 3: **Bizkaia** (capital Bilbao) y **Gipuzkoa** (capital San Sebastián) tocan el mar; **Álava** (capital Vitoria) está debajo.',
      '**Navarra** (capital Pamplona) toca Francia. **La Rioja** (capital Logroño) es la comunidad más pequeña de la península.',
    ],
  },
  'castilla-leon': {
    intro:
      '**Castilla y León** es la comunidad **más grande** de España y la que tiene **más provincias**: **9**. Su capital es **Valladolid**.',
    tips: [
      'Truco: léelas como un libro, de arriba abajo y de izquierda a derecha. Arriba: **León**, **Palencia** y **Burgos**. En medio: **Zamora**, **Valladolid** y **Soria**. Abajo: **Salamanca**, **Ávila** y **Segovia**.',
    ],
    note: 'En la ficha de provincias pone «Zaragoza» donde va Zamora y «Segura» donde va Segovia. Zaragoza está en Aragón.',
  },
  noreste: {
    intro: 'En el noreste, junto a **Francia** y los **Pirineos**, están **Aragón** y **Cataluña**.',
    tips: [
      '**Aragón**, de norte a sur: **Huesca**, **Zaragoza** y **Teruel**. Ninguna tiene mar.',
      '**Cataluña**: **Lleida** (la única sin mar), **Girona** (junto a Francia), **Barcelona** y **Tarragona** (junto al Mediterráneo).',
    ],
  },
  centro: {
    intro:
      'En el centro está la **Comunidad de Madrid**, con **Madrid**, la **capital de España**. Alrededor, **Castilla-La Mancha**, y al oeste, junto a Portugal, **Extremadura**.',
    tips: [
      '**Castilla-La Mancha** tiene 5: **Guadalajara** y **Cuenca** arriba, **Toledo** a la izquierda, **Ciudad Real** y **Albacete** abajo. Su capital es **Toledo**.',
      '**Extremadura** tiene 2: **Cáceres** arriba y **Badajoz** abajo. Su capital es **Mérida**, que está en Badajoz.',
    ],
  },
  este: {
    intro: 'En el este, junto al **Mar Mediterráneo**, están la **Comunidad Valenciana**, la **Región de Murcia** y, en el mar, las **Islas Baleares**.',
    tips: [
      '**Comunidad Valenciana**, de norte a sur: **Castellón**, **Valencia** y **Alicante**.',
      '**Islas Baleares**: Mallorca, Menorca, Ibiza y Formentera. Son una sola provincia; su capital es **Palma**.',
    ],
  },
  sur: {
    intro: 'En el sur está **Andalucía**, la comunidad con **más habitantes**. En el **Océano Atlántico**, cerca de África, están las **Islas Canarias**.',
    tips: [
      '**Andalucía** tiene 8. Por la costa, de oeste a este: **Huelva**, **Cádiz**, **Málaga**, **Granada** y **Almería**. Por dentro: **Sevilla**, **Córdoba** y **Jaén**. Su capital es **Sevilla**.',
      '**Canarias** tiene 2 provincias: **Las Palmas** (Gran Canaria, Lanzarote y Fuerteventura) y **Santa Cruz de Tenerife** (Tenerife, La Palma, La Gomera y El Hierro).',
    ],
    note: 'En la ficha de provincias pone «Huda» (es Huelva), «Granado» (Granada), «Malago» (Málaga) y «Las palma» (Las Palmas).',
  },
};

function zoneStudy(zoneId: string): StudyBlock[] {
  const zone = ZONES.find((z) => z.id === zoneId)!;
  const ids = zoneProvinces(zone);
  const extra = ZONE_EXTRA[zoneId]!;
  return [
    { type: 'p', text: extra.intro },
    {
      type: 'map',
      scene: { view: ids, area: ids },
      explore: 'province',
      caption: 'Toca una provincia y **Tula** saltará hasta ella. Con el **mapa mudo** no hay nombres: ¡adivínalos!',
    },
    { type: 'table', head: TABLE_HEAD, rows: zone.communities.map(communityRow) },
    ...extra.tips.map((text): StudyBlock => ({ type: 'tip', text })),
    ...(extra.note ? [{ type: 'note', text: extra.note } as StudyBlock] : []),
  ];
}

const REAL = COMMUNITIES.filter((c) => !c.city);
const SINGLE = REAL.filter((c) => provincesOf(c.id).length === 1);

export const STUDY: Record<string, StudyBlock[]> = {
  mapa: [
    {
      type: 'p',
      text: 'España está en el suroeste de **Europa**. La mayor parte está en la **Península Ibérica**, que comparte con **Portugal**. También tiene **islas** y dos ciudades en **África**.',
    },
    {
      type: 'map',
      scene: { seas: true },
      explore: [
        { kind: 'sea', id: 'cantabrico' },
        { kind: 'sea', id: 'atlantico' },
        { kind: 'sea', id: 'mediterraneo' },
        { kind: 'country', id: 'portugal' },
        { kind: 'country', id: 'francia' },
        { kind: 'country', id: 'marruecos' },
        { kind: 'community', id: 'baleares' },
        { kind: 'community', id: 'canarias' },
      ],
      caption: 'Toca un nombre y **Tula** saltará hasta allí.',
    },
    { type: 'heading', text: 'Los mares y el océano' },
    {
      type: 'table',
      head: ['Nombre', 'Dónde'],
      rows: [
        ['**Mar Cantábrico**', 'Al **norte**: Galicia, Asturias, Cantabria y País Vasco.'],
        ['**Océano Atlántico**', 'Al **oeste** y al sur (Galicia, Huelva y Cádiz) y alrededor de las **Islas Canarias**.'],
        ['**Mar Mediterráneo**', 'Al **este** y al **sur**, y alrededor de las **Islas Baleares**.'],
      ],
    },
    { type: 'heading', text: 'Las islas' },
    {
      type: 'list',
      items: [
        '**Islas Baleares**, en el Mar Mediterráneo: Mallorca, Menorca, Ibiza y Formentera.',
        '**Islas Canarias**, en el Océano Atlántico, cerca de África: Tenerife, Gran Canaria, Lanzarote, Fuerteventura, La Palma, La Gomera y El Hierro.',
      ],
    },
    { type: 'heading', text: 'Los vecinos' },
    {
      type: 'list',
      items: [
        '**Portugal**, al oeste.',
        '**Francia** y **Andorra**, al norte, al otro lado de los **Pirineos**.',
        '**Marruecos**, al sur, en África, al otro lado del **estrecho de Gibraltar**. Allí están **Ceuta** y **Melilla**, las dos **ciudades autónomas**.',
      ],
    },
    {
      type: 'tip',
      text: 'En los mapas, las **Islas Canarias** salen en un **recuadro**: en realidad están mucho más lejos, al suroeste, cerca de África.',
    },
    {
      type: 'note',
      text: 'En las dos fichas pone «Océano Antártico»: es el Océano Atlántico (el Antártico está en el Polo Sur). Y «Mar meritenrano»: se escribe Mar Mediterráneo.',
    },
  ],
  ...Object.fromEntries(ZONES.map((z) => [z.id, zoneStudy(z.id)])),
  comunidades: [
    {
      type: 'p',
      text: 'España se divide en **17 comunidades autónomas** y **2 ciudades autónomas** (**Ceuta** y **Melilla**). Cada comunidad tiene una o varias **provincias**: en total, **50**.',
    },
    {
      type: 'map',
      scene: {},
      explore: 'community',
      caption: 'Toca una comunidad y **Tula** te dirá sus provincias y su capital.',
    },
    { type: 'table', head: TABLE_HEAD, rows: REAL.map((c) => communityRow(c.id)) },
    {
      type: 'tip',
      text: `Tienen **una sola provincia** (${SINGLE.length}): ${names(SINGLE.map((c) => `**${c.name}**`))}.`,
    },
    { type: 'tip', text: 'La que más provincias tiene es **Castilla y León** (9); después, **Andalucía** (8).' },
  ],
  capitales: [
    {
      type: 'p',
      text: 'Cada comunidad tiene una **capital**: la ciudad donde está su gobierno. **Madrid** es la capital de su comunidad y también la **capital de España**.',
    },
    {
      type: 'map',
      scene: { cities: CAPITALS.map((c) => c.city) },
      explore: 'community',
      caption: 'Los puntos son las capitales. Toca una comunidad y **Tula** saltará hasta ella.',
    },
    {
      type: 'pairs',
      title: 'Comunidad → capital',
      items: REAL.map((c) => [c.name, capitalsText(c)]),
    },
    {
      type: 'tip',
      text: 'Solo **tres** capitales se llaman como su comunidad: **Madrid**, **Valencia** y **Murcia**. ¡Las demás hay que aprenderlas!',
    },
    {
      type: 'tip',
      text: '**Canarias** tiene **dos capitales**: **Santa Cruz de Tenerife** y **Las Palmas de Gran Canaria**.',
    },
    {
      type: 'note',
      text: 'La capital del País Vasco se llama oficialmente Vitoria-Gasteiz; en clase basta con «Vitoria».',
    },
  ],
};
