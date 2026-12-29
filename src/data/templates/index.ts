import type { GameTemplate } from '../../types/templates';
import { flip7VenganzaTemplate } from './flip7Venganza';
import { catanTemplate } from './catan';
import { friegasTuTemplate } from './friegasTu';

export const BUILTIN_TEMPLATES: GameTemplate[] = [
  flip7VenganzaTemplate,
  catanTemplate,
  friegasTuTemplate,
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
