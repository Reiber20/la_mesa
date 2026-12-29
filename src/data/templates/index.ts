import type { GameTemplate } from '../../types/templates';
import { sevenWondersTemplate } from './sevenWonders';
import { wingspanTemplate } from './wingspan';
import { cascadiaTemplate } from './cascadia';
import { everdellTemplate } from './everdell';
import { terraformingMarsTemplate } from './terraformingMars';
import { agricolaTemplate } from './agricola';
import { arnakTemplate } from './arnak';
import { skyjoTemplate } from './skyjo';
import { flip7VenganzaTemplate } from './flip7Venganza';
import { catanTemplate } from './catan';

export const BUILTIN_TEMPLATES: GameTemplate[] = [
  sevenWondersTemplate,
  wingspanTemplate,
  cascadiaTemplate,
  everdellTemplate,
  terraformingMarsTemplate,
  agricolaTemplate,
  arnakTemplate,
  skyjoTemplate,
  flip7VenganzaTemplate,
  catanTemplate,
];

export function findTemplateById(
  id: string | undefined,
  customTemplates: GameTemplate[],
): GameTemplate | undefined {
  if (!id) return undefined;
  return (
    BUILTIN_TEMPLATES.find((t) => t.id === id) ??
    customTemplates.find((t) => t.id === id)
  );
}
