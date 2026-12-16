import type { Subject } from '../types';
import { mapaDeEspana } from './mapa-de-espana';

export const socialScience: Subject = {
  id: 'social-science',
  name: 'Social Science',
  nameEs: 'Ciencias Sociales',
  theme: 'earth',
  icon: '🗺️',
  mascot: {
    art: 'kangaroo',
    name: 'Tula',
    species: 'la canguro',
    reward: { one: 'chincheta', many: 'chinchetas', emoji: '📍' },
    intro: 'Voy saltando de un lado a otro del mapa de España. ¡Dime dónde estoy! Por cada acierto a la primera clavo una chincheta 📍',
  },
  units: [mapaDeEspana],
};
