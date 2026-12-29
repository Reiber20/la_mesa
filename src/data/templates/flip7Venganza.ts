import type { GameTemplate } from '../../types/templates';

export const flip7VenganzaTemplate: GameTemplate = {
  id: 'tpl_flip7_venganza',
  name: 'Flip 7: Venganza',
  description:
    'Por rondas con meta configurable (200 pts por defecto, 2–12 jug.). Orden oficial: suma de números (0–13) → ÷2 redondeando abajo → modificadores (+/−) → +15 Flip 7 (o −15 a un rival en Modo Brutal).',
  mode: 'rounds',
  winCondition: 'highest',
  minPlayers: 2,
  maxPlayers: 12,
  initialScore: 0,
  targetScore: 200,
  accentColor: '#C84B31',
  isCustom: false,
  categories: [],
};
