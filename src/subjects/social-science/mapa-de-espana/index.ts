import type { UnitContent } from '../../../core/types';
import { GLOSSARY } from './glossary';
import { QUESTIONS } from './questions';
import { STUDY, TOPICS } from './study';

export { GLOSSARY, QUESTIONS, STUDY, TOPICS };

export const mapaDeEspana: UnitContent = {
  id: 'mapa-de-espana',
  label: 'Mapa de España',
  title: 'Provincias y comunidades',
  subtitle: 'Las 50 provincias, las 17 comunidades autónomas y sus capitales',
  book: 'Fichas del cole: mapa de provincias de España y «Comunidades autónomas de España»',
  lang: 'es-ES',
  topics: TOPICS,
  study: STUDY,
  questions: QUESTIONS,
  glossary: GLOSSARY,
  exams: [
    {
      id: 'comunidades-y-capitales',
      emoji: '📝',
      title: 'Comunidades y capitales',
      subtitle: 'Las comunidades autónomas y sus capitales',
      topics: ['comunidades', 'capitales'],
    },
  ],
};
