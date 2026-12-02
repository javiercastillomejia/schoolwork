import { useState } from 'react';
import type { MapScene } from '../core/task';
import { capitalsText, cityName, community, COMMUNITIES, placeName, PROVINCES, province, provincesOf } from '../maps/places';
import { placePoint, SpainMap, type MapLabel, type Place, type ProvinceState } from './SpainMap';

const list = (names: string[]) => (names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} y ${names[names.length - 1]}`);

/** Lo que cuenta Tula de los sitios que no son provincias ni comunidades. */
const ABOUT: Record<string, string> = {
  'sea:cantabrico': 'El Mar Cantábrico baña el norte de España.',
  'sea:atlantico': 'El Océano Atlántico baña el oeste de Galicia, el sur (Huelva y Cádiz) y las Islas Canarias.',
  'sea:mediterraneo': 'El Mar Mediterráneo baña el este y el sur de España, y las Islas Baleares.',
  'country:portugal': 'Portugal está al oeste. Comparte con España la Península Ibérica.',
  'country:francia': 'Francia está al norte, al otro lado de los Pirineos.',
  'country:andorra': 'Andorra es un país muy pequeño, en los Pirineos.',
  'country:marruecos': 'Marruecos está en África, al otro lado del estrecho de Gibraltar.',
};

/**
 * Mapa de una ficha de estudio: se toca una provincia (o una comunidad, o su
 * nombre debajo) y Tula salta hasta allí y lo dice. Con `mute` es un mapa mudo:
 * sin nombres escritos, para descubrirlos tocando.
 */
export function MapExplorer({
  scene,
  explore,
  mute,
}: {
  scene: MapScene;
  explore: 'province' | 'community' | Place[];
  mute: boolean;
}) {
  const [selected, setSelected] = useState<Place | null>(null);
  const inArea = scene.area ?? PROVINCES.map((p) => p.id);
  const byCommunity = explore === 'community';

  const items: { place: Place; name: string }[] = Array.isArray(explore)
    ? explore.map((place) => ({ place, name: place.kind === 'community' ? community(place.id).name : placeName(place.kind, place.id) }))
    : byCommunity
      ? COMMUNITIES.filter((c) => provincesOf(c.id).some((p) => inArea.includes(p.id))).map((c) => ({
          place: { kind: 'community' as const, id: c.id },
          name: c.short ?? c.name,
        }))
      : inArea.map((id) => ({ place: { kind: 'province' as const, id }, name: province(id).name }));

  /** Provincias que pinta (y deja tocar) cada sitio de la lista. */
  const provincesOfPlace = (place: Place) =>
    place.kind === 'community' ? provincesOf(place.id).map((p) => p.id) : place.kind === 'province' ? [place.id] : [];

  // Se escriben los nombres de lo que se explora (los mares ya llevan el suyo). Las
  // capitales no caben todas: las dice Tula al tocar.
  const labels: MapLabel[] = mute
    ? []
    : items.filter(({ place }) => place.kind !== 'sea').map(({ place, name }) => ({ key: place.id, text: name, ...placePoint(place) }));
  const capitals = Boolean(scene.cities?.length);

  const states: Record<string, ProvinceState> = {};
  if (selected) for (const id of provincesOfPlace(selected)) states[id] = 'picked';

  const pickable = Array.isArray(explore) ? explore.flatMap(provincesOfPlace) : inArea;

  function pick(id: string) {
    if (Array.isArray(explore)) {
      const found = explore.find((place) => provincesOfPlace(place).includes(id));
      if (found) setSelected(found);
    } else {
      setSelected(byCommunity ? { kind: 'community', id: province(id).community } : { kind: 'province', id });
    }
  }

  let info = '';
  let bubble: string | undefined;
  if (selected?.kind === 'province') {
    const p = province(selected.id);
    const c = community(p.community);
    bubble = p.name;
    info = c.city
      ? `${p.name} es una ciudad autónoma, en el norte de África.`
      : `${p.name} es una provincia de ${c.name}. Su capital es ${cityName(p.capital)}.`;
  } else if (selected?.kind === 'community') {
    const c = community(selected.id);
    const provs = provincesOf(c.id).map((p) => p.name);
    bubble = capitals ? capitalsText(c).replace(' de Tenerife', '').replace(' de Gran Canaria', '') : (c.short ?? c.name);
    info = c.city
      ? `${c.name} es una ciudad autónoma.`
      : provs.length === 1
        ? `${c.name} tiene una sola provincia. Su capital es ${capitalsText(c)}.`
        : `${c.name}: ${list(provs)}. Capital: ${capitalsText(c)}.`;
  } else if (selected) {
    bubble = placeName(selected.kind, selected.id);
    info = ABOUT[`${selected.kind}:${selected.id}`] ?? bubble;
  }

  const isSelected = (place: Place) => selected?.id === place.id && selected.kind === place.kind;

  return (
    <div className="map-explorer">
      <div className="map-box">
        <SpainMap
          scene={scene}
          paint="crayon"
          labels={labels}
          states={states}
          hop={selected}
          bubble={bubble}
          onPick={pick}
          pickable={pickable}
          label={byCommunity ? 'Mapa de las comunidades autónomas' : 'Mapa de España'}
        />
      </div>
      <p className={`map-info ${info ? 'is-on' : ''}`} aria-live="polite">
        {info || (mute ? 'Mapa mudo: toca un sitio y Tula te dice cuál es.' : '')}
      </p>
      <div className="map-chips" role="group" aria-label="Sitios del mapa">
        {items.map(({ place, name }) => (
          <button
            key={`${place.kind}-${place.id}`}
            type="button"
            className={`filter-chip ${isSelected(place) ? 'is-selected' : ''}`}
            aria-pressed={isSelected(place)}
            onClick={() => setSelected(place)}
          >
            {name}
          </button>
        ))}
      </div>
    </div>
  );
}
