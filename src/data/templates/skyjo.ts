import type { GameTemplate } from '../../types/templates';

export const skyjoTemplate: GameTemplate = {
  id: 'tpl_skyjo',
  name: 'Skyjo',
  description: 'Marcador por rondas hasta 100 puntos. ¡Gana quien termine con la puntuación más baja!',
  mode: 'rounds',
  winCondition: 'lowest',
  minPlayers: 2,
  maxPlayers: 8,
  initialScore: 0,
  targetScore: 100,
  accentColor: '#0ea5e9',
  isCustom: false,
  categories: [],
};
