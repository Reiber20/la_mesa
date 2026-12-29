import type { GameTemplate } from '../../types/templates';

export const friegasTuTemplate: GameTemplate = {
  id: 'tpl_friegas_tu',
  name: 'Friegas Tú',
  description:
    'Por rondas (estándar 3 rondas, 2–8 jug.). Cada carta de cacharro en tu pila al fregar vale 1 punto (sin importar el número impreso). Gana quien menos puntos acumule.',
  mode: 'rounds',
  winCondition: 'lowest',
  minPlayers: 2,
  maxPlayers: 8,
  initialScore: 0,
  accentColor: '#2E7873',
  isCustom: false,
  categories: [],
};
