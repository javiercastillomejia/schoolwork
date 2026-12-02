import { choiceTask, type MapScene, type Task } from '../../../core/task';
import type { TaskQuestion, TaskOptions } from '../../../core/types';
import { shuffle, type Rng } from '../../../lib/random';
import { capitalsText, cityName, community, COMMUNITIES, PROVINCES, province, provincesOf } from '../../../maps/places';
import { ZONES, zoneProvinces, type Zone } from './zones';

/**
 * Las preguntas de la unidad. Casi todas llevan el mapa: Tula, la canguro,
 * salta junto al sitio que se pregunta, o hasta el que se toca.
 *
 * Los `id` no deben cambiar: el progreso guardado depende de ellos.
 */

const q = (id: string, topic: string, label: string, make: (rng: Rng, o: TaskOptions) => Task): TaskQuestion => ({
  id,
  topic,
  kind: 'task',
  label,
  make,
});

/** Las comunidades de verdad (sin Ceuta ni Melilla). */
const REAL = COMMUNITIES.filter((c) => !c.city);

/** Distractores: primero los de la misma zona; si no llegan, del resto. */
function distractors(near: string[], all: string[], correct: string, need: number, rng: Rng): string[] {
  const close = shuffle(
    near.filter((n) => n !== correct),
    rng,
  );
  if (close.length >= need) return close;
  const rest = shuffle(
    all.filter((n) => n !== correct && !close.includes(n)),
    rng,
  );
  return [...close, ...rest];
}

/** Elegir con distractores cercanos (choiceTask los coge en orden tras barajar: aquí se fija cuáles). */
function pickTask(text: string, correct: string, wrong: string[], why: string, o: TaskOptions, rng: Rng, map?: MapScene): Task {
  const task = choiceTask(text, correct, wrong.slice(0, Math.max(1, o.choices - 1)), why, o.choices, rng);
  return map ? { ...task, map } : task;
}

/** "en Aragón" o, si es a la vez provincia y comunidad, dicho así. */
const inCommunity = (id: string) => {
  const p = province(id);
  const c = community(p.community);
  if (provincesOf(c.id).length > 1) return `una provincia de **${c.name}**`;
  return c.name === p.name ? 'a la vez provincia y comunidad autónoma' : `a la vez provincia y comunidad autónoma (**${c.name}**)`;
};

const capitalLine = (id: string) => {
  const p = province(id);
  return p.capital === p.id ? `Su capital también se llama ${cityName(p.capital)}.` : `Su capital es **${cityName(p.capital)}**.`;
};

// ---------- Provincias, zona a zona ----------

function zoneQuestions(zone: Zone): TaskQuestion[] {
  const ids = zoneProvinces(zone);
  const names = ids.map((id) => province(id).name);
  const allNames = PROVINCES.filter((p) => !community(p.community).city).map((p) => p.name);
  const zoneCommunities = zone.communities.map((c) => community(c).name);
  const out: TaskQuestion[] = [];

  for (const id of ids) {
    const p = province(id);
    // ¿Qué provincia es? En el mapa entero, como en el examen.
    out.push(
      q(`${zone.id}-cual-${id}`, zone.id, `¿Qué provincia es? (${p.name})`, (rng, o) =>
        pickTask(
          '¿Qué provincia señala Tula?',
          p.name,
          distractors(names, allNames, p.name, o.choices - 1, rng),
          `Es **${p.name}**, ${inCommunity(id)}. ${capitalLine(id)}`,
          o,
          rng,
          { area: ids, mark: { kind: 'province', id } },
        ),
      ),
    );
    // Tocarla en el mapa de la zona.
    out.push(
      q(`${zone.id}-toca-${id}`, zone.id, `Toca ${p.name} en el mapa`, () => ({
        text: `Toca **${p.name}** en el mapa.`,
        map: { view: ids, area: ids },
        body: { type: 'map', level: 'province', accept: [id], answer: p.name },
        why: `**${p.name}** es ${inCommunity(id)}. ${capitalLine(id)}`,
      })),
    );
  }

  // ¿De qué comunidad es? (solo en las zonas con varias comunidades y para las provincias que no se llaman como su comunidad).
  if (zone.communities.length > 1) {
    for (const id of ids) {
      const p = province(id);
      const c = community(p.community);
      if (provincesOf(c.id).length < 2) continue;
      out.push(
        q(`${zone.id}-comunidad-${id}`, zone.id, `¿De qué comunidad es ${p.name}?`, (rng, o) =>
          pickTask(
            `¿En qué comunidad autónoma está **${p.name}**?`,
            c.name,
            distractors(zoneCommunities, REAL.map((x) => x.name), c.name, o.choices - 1, rng),
            `**${p.name}** está en **${c.name}**, con ${listNames(provincesOf(c.id).map((x) => x.name).filter((n) => n !== p.name))}.`,
            o,
            rng,
            { area: ids, mark: { kind: 'province', id } },
          ),
        ),
      );
    }
  }
  return out;
}

function listNames(names: string[]): string {
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`;
}

// ---------- España en el mapa ----------

function fixed(id: string, label: string, text: string, correct: string, wrong: string[], why: string, map?: MapScene): TaskQuestion {
  return q(id, 'mapa', label, (rng, o) => {
    const task = choiceTask(text, correct, wrong, why, o.choices, rng);
    return map ? { ...task, map } : task;
  });
}

const MAPA: TaskQuestion[] = [
  fixed(
    'mapa-cantabrico',
    'El mar del norte de España',
    '¿Cómo se llama este mar, al **norte** de España?',
    'Mar Cantábrico',
    ['Mar Mediterráneo', 'Océano Atlántico', 'Mar del Norte'],
    'Es el **Mar Cantábrico**. Baña Galicia, Asturias, Cantabria y el País Vasco.',
    { seas: true, mark: { kind: 'sea', id: 'cantabrico' } },
  ),
  fixed(
    'mapa-mediterraneo',
    'El mar del este y el sur',
    '¿Y este mar, al **este** y al **sur** de España?',
    'Mar Mediterráneo',
    ['Mar Cantábrico', 'Océano Atlántico', 'Mar Negro'],
    'Es el **Mar Mediterráneo**. Ahí están las **Islas Baleares**. Se escribe M-e-d-i-t-e-r-r-á-n-e-o.',
    { seas: true, mark: { kind: 'sea', id: 'mediterraneo' } },
  ),
  fixed(
    'mapa-atlantico',
    'El océano del oeste',
    '¿Qué océano baña el **oeste** de España?',
    'Océano Atlántico',
    ['Océano Antártico', 'Océano Pacífico', 'Mar Cantábrico'],
    'Es el **Océano Atlántico**. ¡Ojo! El Antártico está en el Polo Sur, muy lejos. Las **Islas Canarias** también están en el Atlántico.',
    { seas: true, mark: { kind: 'sea', id: 'atlantico' } },
  ),
  fixed(
    'mapa-portugal',
    'El país del oeste',
    '¿Qué país está al **oeste** de España?',
    'Portugal',
    ['Francia', 'Italia', 'Marruecos'],
    '**Portugal**. España y Portugal comparten la **Península Ibérica**.',
    { mark: { kind: 'country', id: 'portugal' } },
  ),
  fixed(
    'mapa-francia',
    'El país del norte',
    '¿Qué país está al **norte**, al otro lado de los Pirineos?',
    'Francia',
    ['Portugal', 'Italia', 'Marruecos'],
    '**Francia**. Los **Pirineos** son las montañas que separan España y Francia. Entre ellas está también Andorra, un país muy pequeño.',
    { mark: { kind: 'country', id: 'francia' } },
  ),
  fixed(
    'mapa-marruecos',
    'El país de África',
    '¿Qué país de **África** está al sur, al otro lado del mar?',
    'Marruecos',
    ['Portugal', 'Francia', 'Egipto'],
    '**Marruecos**. Entre España y Marruecos está el **estrecho de Gibraltar**.',
    { mark: { kind: 'country', id: 'marruecos' } },
  ),
  fixed(
    'mapa-baleares',
    'Las islas del Mediterráneo',
    '¿Qué islas son estas, en el **Mar Mediterráneo**?',
    'Islas Baleares',
    ['Islas Canarias', 'Islas Azores', 'Islas Británicas'],
    'Las **Islas Baleares**: Mallorca, Menorca, Ibiza y Formentera. Su capital es **Palma**.',
    { seas: true, mark: { kind: 'community', id: 'baleares' } },
  ),
  fixed(
    'mapa-canarias',
    'Las islas del Atlántico',
    '¿Y estas islas, en el **Océano Atlántico**, cerca de África?',
    'Islas Canarias',
    ['Islas Baleares', 'Islas Azores', 'Islas Británicas'],
    'Las **Islas Canarias**. En el mapa salen en un **recuadro** porque están lejos, cerca de África.',
    { seas: true, mark: { kind: 'community', id: 'canarias' } },
  ),
  fixed(
    'mapa-ceuta-melilla',
    'Dónde están Ceuta y Melilla',
    '**Ceuta** y **Melilla** son dos ciudades de España. ¿Dónde están?',
    'En el norte de África',
    ['En las Islas Canarias', 'En el sur de Francia', 'En las Islas Baleares'],
    'Están en el **norte de África**, junto a Marruecos. Son las dos **ciudades autónomas**.',
    { view: ['cadiz', 'malaga', 'granada', 'almeria', 'ceuta', 'melilla'], cities: ['ceuta', 'melilla'], mark: { kind: 'city', id: 'ceuta' } },
  ),
  fixed(
    'mapa-peninsula',
    'La península',
    'La mayor parte de España está en una **península**. ¿Cómo se llama?',
    'Península Ibérica',
    ['Península Itálica', 'Península Escandinava', 'Península Balcánica'],
    'La **Península Ibérica**, que España comparte con **Portugal**. Una península es tierra rodeada de agua por todas partes menos por una.',
    { seas: true },
  ),
  fixed(
    'mapa-provincias',
    'Cuántas provincias hay',
    '¿Cuántas **provincias** tiene España?',
    '50',
    ['17', '52', '40'],
    'España tiene **50 provincias**. Además, **Ceuta** y **Melilla** son ciudades autónomas.',
  ),
];

// ---------- Comunidades autónomas ----------

function communityQuestions(): TaskQuestion[] {
  const out: TaskQuestion[] = [];
  const names = REAL.map((c) => c.name);
  for (const c of REAL) {
    const provs = provincesOf(c.id);
    const provsText = provs.length === 1 ? `Tiene una sola provincia: ${provs[0]!.name}.` : `Sus provincias: ${listNames(provs.map((p) => p.name))}.`;
    out.push(
      q(`comunidades-cual-${c.id}`, 'comunidades', `¿Qué comunidad es? (${c.name})`, (rng, o) =>
        pickTask(
          '¿Qué comunidad autónoma señala Tula?',
          c.name,
          distractors([], names, c.name, o.choices - 1, rng),
          `Es **${c.name}**. ${provsText}`,
          o,
          rng,
          { mark: { kind: 'community', id: c.id } },
        ),
      ),
    );
    out.push(
      q(`comunidades-toca-${c.id}`, 'comunidades', `Toca ${c.name} en el mapa`, () => ({
        text: `Toca **${c.name}** en el mapa.`,
        map: {},
        body: { type: 'map', level: 'community', accept: provs.map((p) => p.id), answer: c.name },
        why: `**${c.name}**. ${provsText}`,
      })),
    );
    if (provs.length > 1) {
      out.push(
        q(`comunidades-cuantas-${c.id}`, 'comunidades', `Provincias de ${c.name}`, (rng, o) => {
          const n = provs.length;
          const wrong = shuffle(
            [1, 2, 3, 4, 5, 6, 8, 9].filter((k) => k !== n && Math.abs(k - n) <= 4),
            rng,
          ).map(String);
          return pickTask(
            `¿Cuántas provincias tiene **${c.name}**?`,
            String(n),
            wrong,
            `**${n}**: ${listNames(provs.map((p) => p.name))}.`,
            o,
            rng,
            { mark: { kind: 'community', id: c.id } },
          );
        }),
      );
    }
  }

  const single = REAL.filter((c) => provincesOf(c.id).length === 1);
  const many = REAL.filter((c) => provincesOf(c.id).length > 1);
  out.push(
    q('comunidades-una', 'comunidades', 'Comunidades de una sola provincia', (rng, o) => {
      const c = single[Math.floor(rng() * single.length)]!;
      return pickTask(
        '¿Cuál de estas comunidades tiene **una sola provincia**?',
        c.name,
        shuffle(many.map((c) => c.name), rng),
        `**${c.name}**. Las comunidades de una sola provincia son: ${listNames(single.map((c) => c.name))}.`,
        o,
        rng,
      );
    }),
    q('comunidades-total', 'comunidades', 'Cuántas comunidades hay', (rng, o) =>
      pickTask(
        '¿Cuántas **comunidades autónomas** hay en España?',
        '17',
        shuffle(['50', '19', '15', '12'], rng),
        'Hay **17 comunidades autónomas**. Además están **Ceuta** y **Melilla**, que son **ciudades autónomas**.',
        o,
        rng,
      ),
    ),
  );

  // Ceuta y Melilla, en el norte de África.
  for (const id of ['ceuta', 'melilla']) {
    out.push(
      q(`comunidades-ciudad-${id}`, 'comunidades', `La ciudad autónoma de ${cityName(id)}`, (rng, o) =>
        pickTask(
          '¿Qué **ciudad autónoma** es esta?',
          cityName(id),
          // La otra ciudad autónoma sale siempre; luego, dos ciudades de enfrente.
          [id === 'ceuta' ? 'Melilla' : 'Ceuta', ...shuffle(['Cádiz', 'Málaga'], rng)],
          `Es **${cityName(id)}**. ${id === 'ceuta' ? 'Ceuta está frente a Cádiz, en el estrecho de Gibraltar.' : 'Melilla está más al este, frente a Almería y Málaga.'}`,
          o,
          rng,
          {
            view: ['cadiz', 'malaga', 'granada', 'almeria', 'ceuta', 'melilla'],
            cities: ['ceuta', 'melilla'],
            mark: { kind: 'city', id },
          },
        ),
      ),
    );
  }
  return out;
}

// ---------- Capitales ----------

/** Las capitales de las comunidades (Canarias tiene dos). */
export const CAPITALS = REAL.flatMap((c) => c.capitals.map((city) => ({ city, community: c })));

function capitalQuestions(): TaskQuestion[] {
  const out: TaskQuestion[] = [];
  const cityNames = CAPITALS.map((x) => cityName(x.city));
  for (const c of REAL) {
    const capital = capitalsText(c);
    const two = c.capitals.length > 1;
    out.push(
      q(`capitales-de-${c.id}`, 'capitales', `La capital de ${c.name}`, (rng, o) =>
        pickTask(
          `¿Cuál es la **capital** de **${c.name}**?`,
          capital,
          distractors([], cityNames, capital, o.choices - 1, rng).filter((n) => !capital.includes(n)),
          two
            ? `Canarias tiene **dos capitales**: **Santa Cruz de Tenerife** y **Las Palmas de Gran Canaria**.`
            : `La capital de ${c.name} es **${capital}**.${c.id === 'pais-vasco' ? ' (Su nombre completo es Vitoria-Gasteiz.)' : ''}`,
          o,
          rng,
          { mark: { kind: 'community', id: c.id } },
        ),
      ),
    );
    out.push(
      q(`capitales-toca-${c.id}`, 'capitales', `¿De dónde es capital ${capital}?`, () => ({
        text: two ? `**${capital}** son las capitales de una comunidad. Tócala en el mapa.` : `**${capital}** es la capital de una comunidad. Tócala en el mapa.`,
        map: {},
        body: { type: 'map', level: 'community', accept: provincesOf(c.id).map((p) => p.id), answer: c.name },
        why: `${two ? 'Son las capitales' : 'Es la capital'} de **${c.name}**.`,
      })),
    );
  }
  for (const { city, community: c } of CAPITALS) {
    out.push(
      q(`capitales-ciudad-${city}`, 'capitales', `¿Qué ciudad es? (${cityName(city)})`, (rng, o) =>
        pickTask(
          'Tula está en una capital. ¿Qué ciudad es?',
          cityName(city),
          distractors([], cityNames, cityName(city), o.choices - 1, rng),
          `Es **${cityName(city)}**, la capital de **${c.name}**.`,
          o,
          rng,
          { cities: CAPITALS.map((x) => x.city), mark: { kind: 'city', id: city } },
        ),
      ),
    );
  }
  return out;
}

export const QUESTIONS: TaskQuestion[] = [...MAPA, ...ZONES.flatMap(zoneQuestions), ...communityQuestions(), ...capitalQuestions()];
