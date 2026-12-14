/**
 * Piezas para fusionar el progreso de dos dispositivos sin perder nada:
 * lo que se ha hecho en cualquiera de los dos se queda.
 */

/** Unión de días, ordenada, quedándose con los últimos `max`. */
export function unionDays(a: number[], b: number[], max = 400): number[] {
  return [...new Set([...a, ...b])].sort((x, y) => x - y).slice(-max);
}

/** Unión sin repetir, en el orden en que aparecen. */
export function unionList<T>(a: T[], b: T[]): T[] {
  return [...new Set([...a, ...b])];
}

interface SeenCard {
  lastSeen: number | null;
  seen: number;
}

/** De cada tarjeta, la que se ha repasado más recientemente (y, si empatan, la más vista). */
export function mergeCards<K extends string | number, C extends SeenCard>(
  a: Partial<Record<K, C | undefined>>,
  b: Partial<Record<K, C | undefined>>,
): Partial<Record<K, C>> {
  const out: Partial<Record<K, C>> = {};
  for (const id of unionList(Object.keys(a), Object.keys(b)) as K[]) {
    const x = a[id];
    const y = b[id];
    if (!x || !y) {
      const only = x ?? y;
      if (only) out[id] = only;
      continue;
    }
    const newer = (y.lastSeen ?? -1) > (x.lastSeen ?? -1) || ((y.lastSeen ?? -1) === (x.lastSeen ?? -1) && y.seen > x.seen);
    out[id] = newer ? y : x;
  }
  return out;
}

/** El máximo de cada número por clave. */
export function maxByKey(a: Record<string, number | undefined>, b: Record<string, number | undefined>): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of unionList(Object.keys(a), Object.keys(b))) {
    const values = [a[key], b[key]].filter((v): v is number => typeof v === 'number');
    if (values.length > 0) out[key] = Math.max(...values);
  }
  return out;
}

/**
 * Unión de registros (exámenes) contando repetidos: si un lado tiene el mismo
 * examen dos veces, se quedan dos. Ordenados por día.
 */
export function mergeRecords<T extends { day: number }>(a: T[], b: T[]): T[] {
  const count = (list: T[]) => {
    const map = new Map<string, { item: T; n: number }>();
    for (const item of list) {
      const sign = JSON.stringify(item);
      const entry = map.get(sign);
      if (entry) entry.n += 1;
      else map.set(sign, { item, n: 1 });
    }
    return map;
  };
  const left = count(a);
  const right = count(b);
  const out: T[] = [];
  for (const sign of unionList([...left.keys()], [...right.keys()])) {
    const { item } = (left.get(sign) ?? right.get(sign))!;
    const n = Math.max(left.get(sign)?.n ?? 0, right.get(sign)?.n ?? 0);
    for (let i = 0; i < n; i++) out.push(item);
  }
  return out.map((item, i) => ({ item, i })).sort((x, y) => x.item.day - y.item.day || x.i - y.i).map(({ item }) => item);
}
