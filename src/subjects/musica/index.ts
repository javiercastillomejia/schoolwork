import type { Subject } from '../types';
import { carillon } from './carillon';

export const musica: Subject = {
  id: 'musica',
  name: 'Música',
  nameEs: 'Carillón y canciones',
  theme: 'sunny',
  icon: '🎵',
  mascot: {
    art: 'canary',
    name: 'Trino',
    species: 'el canario',
    reward: { one: 'nota', many: 'notas', emoji: '🎵' },
    intro: '¡Pío! Soy amarillo como la caja del carillón. Canto las notas mientras tú tocas: ¡cada fila sin fallos es una nota musical!',
  },
  units: [carillon],
};
