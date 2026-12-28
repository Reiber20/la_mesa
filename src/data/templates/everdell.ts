import type { GameTemplate } from '../../types/templates';

export const everdellTemplate: GameTemplate = {
  id: 'tpl_everdell',
  name: 'Everdell',
  description: 'Marcador para cartas de ciudad, fichas de puntos, eventos, prosperidad y viaje.',
  mode: 'sheet',
  winCondition: 'highest',
  minPlayers: 1,
  maxPlayers: 4,
  accentColor: '#65a30d',
  isCustom: false,
  categories: [
    {
      id: 'city_cards',
      label: 'Cartas de la ciudad',
      description: 'Valor base de las criaturas y construcciones en tu ciudad',
      group: 'Ciudad',
      allowNegative: true,
      rule: { type: 'direct' },
    },
    {
      id: 'point_tokens',
      label: 'Fichas de puntos',
      description: 'Fichas de victoria conseguidas durante la partida',
      group: 'Bonificaciones',
      min: 0,
      rule: { type: 'direct' },
    },
    {
      id: 'events',
      label: 'Eventos (básicos y especiales)',
      group: 'Bonificaciones',
      min: 0,
      rule: { type: 'direct' },
    },
    {
      id: 'prosperity',
      label: 'Prosperidad (cartas moradas)',
      description: 'Puntos extra otorgados por cartas de prosperidad',
      group: 'Bonificaciones',
      min: 0,
      rule: { type: 'direct' },
    },
    {
      id: 'journey',
      label: 'Viaje',
      description: 'Puntos obtenidos en ubicaciones de Viaje en otoño',
      group: 'Bonificaciones',
      min: 0,
      rule: { type: 'direct' },
    },
  ],
};
