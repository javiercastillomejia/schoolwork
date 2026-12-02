# Social Science · Mapa de España

Fuente: las dos fichas del cole, coloreadas y rotuladas a mano.

1. **Mapa de provincias de España** (Colegio Santa María): las 50 provincias, el Mar Cantábrico, el Océano Atlántico, el Mar Mediterráneo, las Islas Baleares y las Canarias en su recuadro (Santa Cruz de Tenerife y Las Palmas).
2. **Comunidades autónomas de España**: las 17 comunidades con su capital marcada con un punto.

## Lo que hay que saber

| Comunidad | Provincias | Capital |
| --- | --- | --- |
| Galicia | A Coruña, Lugo, Ourense, Pontevedra | Santiago de Compostela |
| Asturias | Asturias | Oviedo |
| Cantabria | Cantabria | Santander |
| País Vasco | Bizkaia, Gipuzkoa, Álava | Vitoria |
| Navarra | Navarra | Pamplona |
| La Rioja | La Rioja | Logroño |
| Castilla y León | León, Zamora, Salamanca, Valladolid, Palencia, Burgos, Soria, Segovia, Ávila | Valladolid |
| Aragón | Huesca, Zaragoza, Teruel | Zaragoza |
| Cataluña | Lleida, Girona, Barcelona, Tarragona | Barcelona |
| Comunidad de Madrid | Madrid | Madrid |
| Castilla-La Mancha | Guadalajara, Toledo, Cuenca, Ciudad Real, Albacete | Toledo |
| Extremadura | Cáceres, Badajoz | Mérida |
| Comunidad Valenciana | Castellón, Valencia, Alicante | Valencia |
| Región de Murcia | Murcia | Murcia |
| Andalucía | Huelva, Sevilla, Córdoba, Jaén, Cádiz, Málaga, Granada, Almería | Sevilla |
| Islas Baleares | Islas Baleares | Palma |
| Canarias | Las Palmas, Santa Cruz de Tenerife | Santa Cruz de Tenerife y Las Palmas de Gran Canaria |

Ciudades autónomas: Ceuta y Melilla (norte de África).

## Erratas de las fichas (corregidas en la app)

- «Océano Antártico» → **Océano Atlántico**; «Mar meritenrano» → **Mar Mediterráneo**.
- Ficha de provincias: «Zaragoza» escrito en Zamora, «Segura» en Segovia, «Logo» (Lugo), «Huda» (Huelva), «Granado» (Granada), «Malago» (Málaga), «Las palma» (Las Palmas).

## Cómo está hecha la unidad

- `zones.ts`: los 7 temas de provincias, de comunidad en comunidad.
- `questions.ts`: preguntas generadas desde `src/maps/places.ts`. Por cada provincia, «¿Qué provincia señala Tula?» (mapa entero) y «Toca X en el mapa» (mapa de la zona); en las zonas con varias comunidades, «¿En qué comunidad está X?». Por cada comunidad: cuál es, tocarla, cuántas provincias tiene y su capital (elegir, tocar la comunidad de una capital y reconocer la ciudad por su punto).
- El mapa (`src/maps/spain-geo.ts`) se genera con `scripts/build-spain-map.mjs` a partir de es-atlas (IGN).
