import { useEffect, useState } from 'react';
import { ArrowDown, ArrowUp, Plus, Save, Trash2, X } from 'lucide-react';
import { createId } from '../../lib/scoring';
import { PLAYER_COLORS } from '../../types/models';
import type { CategoryRule, GameTemplate, ScoringCategory, WinCondition } from '../../types/templates';

interface TemplateBuilderModalProps {
  open: boolean;
  editingTemplate: GameTemplate | null;
  onClose: () => void;
  onSave: (template: GameTemplate) => Promise<void>;
}

interface DraftCategory {
  id: string;
  label: string;
  description: string;
  group: string;
  ruleKind: 'direct' | 'multiplier' | 'penalty' | 'per_n';
  factor: number;
  step: number;
  pointsPerStep: number;
  allowNegative: boolean;
}

function toDraftCategories(categories: ScoringCategory[]): DraftCategory[] {
  return categories.map((cat) => {
    if (cat.rule.type === 'multiplier') {
      const isNeg = cat.rule.factor < 0;
      return {
        id: cat.id,
        label: cat.label,
        description: cat.description ?? '',
        group: cat.group ?? '',
        ruleKind: isNeg ? 'penalty' : 'multiplier',
        factor: Math.abs(cat.rule.factor),
        step: 3,
        pointsPerStep: 1,
        allowNegative: Boolean(cat.allowNegative),
      };
    }
    if (cat.rule.type === 'per_n') {
      return {
        id: cat.id,
        label: cat.label,
        description: cat.description ?? '',
        group: cat.group ?? '',
        ruleKind: 'per_n',
        factor: 1,
        step: cat.rule.step,
        pointsPerStep: cat.rule.points,
        allowNegative: false,
      };
    }
    return {
      id: cat.id,
      label: cat.label,
      description: cat.description ?? '',
      group: cat.group ?? '',
      ruleKind: 'direct',
      factor: 1,
      step: 3,
      pointsPerStep: 1,
      allowNegative: Boolean(cat.allowNegative),
    };
  });
}

export function TemplateBuilderModal({
  open,
  editingTemplate,
  onClose,
  onSave,
}: TemplateBuilderModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [mode, setMode] = useState<'sheet' | 'rounds'>('sheet');
  const [winCondition, setWinCondition] = useState<WinCondition>('highest');
  const [minPlayers, setMinPlayers] = useState(2);
  const [maxPlayers, setMaxPlayers] = useState(6);
  const [targetScore, setTargetScore] = useState('');
  const [accentColor, setAccentColor] = useState(PLAYER_COLORS[2].hex);
  const [categories, setCategories] = useState<DraftCategory[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    if (editingTemplate) {
      setName(editingTemplate.name);
      setDescription(editingTemplate.description);
      setMode(editingTemplate.mode);
      setWinCondition(editingTemplate.winCondition);
      setMinPlayers(editingTemplate.minPlayers);
      setMaxPlayers(editingTemplate.maxPlayers);
      setTargetScore(editingTemplate.targetScore ? String(editingTemplate.targetScore) : '');
      setAccentColor(editingTemplate.accentColor);
      setCategories(
        editingTemplate.categories.length > 0
          ? toDraftCategories(editingTemplate.categories)
          : [
              {
                id: createId('cat'),
                label: 'Cartas',
                description: '',
                group: 'General',
                ruleKind: 'direct',
                factor: 1,
                step: 3,
                pointsPerStep: 1,
                allowNegative: false,
              },
            ],
      );
    } else {
      setName('');
      setDescription('');
      setMode('sheet');
      setWinCondition('highest');
      setMinPlayers(2);
      setMaxPlayers(6);
      setTargetScore('');
      setAccentColor(PLAYER_COLORS[2].hex);
      setCategories([
        {
          id: createId('cat'),
          label: 'Monedas',
          description: '1 PV por cada 3 monedas',
          group: 'Recursos',
          ruleKind: 'per_n',
          factor: 1,
          step: 3,
          pointsPerStep: 1,
          allowNegative: false,
        },
        {
          id: createId('cat'),
          label: 'Cartas',
          description: '',
          group: 'Puntuación',
          ruleKind: 'direct',
          factor: 1,
          step: 3,
          pointsPerStep: 1,
          allowNegative: false,
        },
        {
          id: createId('cat'),
          label: 'Penalizaciones',
          description: '-2 PV por cada ficha',
          group: 'Puntuación',
          ruleKind: 'penalty',
          factor: 2,
          step: 3,
          pointsPerStep: 1,
          allowNegative: false,
        },
      ]);
    }
  }, [open, editingTemplate]);

  if (!open) return null;

  const addCategory = () => {
    setCategories((prev) => [
      ...prev,
      {
        id: createId('cat'),
        label: '',
        description: '',
        group: 'General',
        ruleKind: 'direct',
        factor: 1,
        step: 3,
        pointsPerStep: 1,
        allowNegative: false,
      },
    ]);
  };

  const moveCategory = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= categories.length) return;
    setCategories((prev) => {
      const next = [...prev];
      const [item] = next.splice(idx, 1);
      next.splice(target, 0, item);
      return next;
    });
  };

  const handleSave = async () => {
    if (!name.trim()) {
      setError('El juego debe tener un nombre.');
      return;
    }

    if (mode === 'sheet') {
      const validCats = categories.filter((c) => c.label.trim() !== '');
      if (validCats.length === 0) {
        setError('Añade al menos una categoría con nombre.');
        return;
      }
    }

    const builtCategories: ScoringCategory[] =
      mode === 'rounds'
        ? []
        : categories
            .filter((c) => c.label.trim() !== '')
            .map((c) => {
              let rule: CategoryRule;
              if (c.ruleKind === 'multiplier') {
                rule = { type: 'multiplier', factor: Math.max(1, c.factor || 1) };
              } else if (c.ruleKind === 'penalty') {
                rule = { type: 'multiplier', factor: -Math.max(1, c.factor || 1) };
              } else if (c.ruleKind === 'per_n') {
                rule = {
                  type: 'per_n',
                  step: Math.max(1, c.step || 1),
                  points: c.pointsPerStep || 1,
                };
              } else {
                rule = { type: 'direct' };
              }

              return {
                id: c.id,
                label: c.label.trim(),
                description: c.description.trim() || undefined,
                group: c.group.trim() || 'Categorías',
                allowNegative: c.ruleKind === 'direct' ? c.allowNegative : false,
                min: c.ruleKind === 'direct' && c.allowNegative ? undefined : 0,
                rule,
              };
            });

    const parsedTarget =
      mode === 'rounds' && targetScore.trim() !== '' && !Number.isNaN(Number(targetScore))
        ? Number(targetScore)
        : undefined;

    const template: GameTemplate = {
      id: editingTemplate?.isCustom ? editingTemplate.id : createId('tpl_custom'),
      name: name.trim(),
      description:
        description.trim() ||
        (mode === 'rounds'
          ? 'Plantilla personalizada por rondas'
          : `Plantilla personalizada con ${builtCategories.length} categorías`),
      mode,
      winCondition,
      minPlayers: Math.max(1, Math.min(minPlayers, maxPlayers)),
      maxPlayers: Math.min(12, Math.max(minPlayers, maxPlayers)),
      initialScore: 0,
      targetScore: parsedTarget,
      accentColor,
      categories: builtCategories,
      isCustom: true,
      createdAt: editingTemplate?.isCustom ? editingTemplate.createdAt : new Date().toISOString(),
    };

    await onSave(template);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#24211E]/60 p-3 sm:p-5 dark:bg-[#0E1114]/75"
      onClick={onClose}
    >
      <div
        className="tile-card flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b-2 border-[var(--border-tile)] bg-[var(--bg-secondary)] px-5 py-4">
          <div>
            <h3 className="font-display text-lg font-bold text-[var(--ink)]">
              {editingTemplate?.isCustom ? 'Editar plantilla' : 'Nueva plantilla de juego'}
            </h3>
            <p className="text-xs font-medium text-[var(--ink-muted)]">
              Define categorías, multiplicadores y penalizaciones para tu juego favorito.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar creador"
            className="tile-btn-sm flex h-10 w-10 items-center justify-center bg-[var(--bg-tile)] text-[var(--ink)]"
          >
            <X className="h-5 w-5" strokeWidth={2.25} />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
                Nombre del juego
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Sushi Go!, Azul, Scout..."
                className="tile-input w-full px-3 py-2 text-sm font-bold"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
                Color identificativo
              </label>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {PLAYER_COLORS.slice(0, 8).map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setAccentColor(c.hex)}
                    className={`h-7 w-7 rounded-md border-2 border-[var(--border-tile)] transition ${
                      accentColor === c.hex
                        ? 'scale-110 shadow-[0_2px_0_var(--shadow-tile)] ring-2 ring-[var(--accent-ochre)]'
                        : 'opacity-85 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={c.name}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
              Descripción breve (opcional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Hoja con cálculo de monedas, objetivos y penalizaciones"
              className="tile-input w-full px-3 py-2 text-sm font-medium"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
                Tipo de hoja
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'sheet' | 'rounds')}
                className="tile-input w-full px-3 py-2 text-sm font-bold"
              >
                <option value="sheet">Por categorías</option>
                <option value="rounds">Por rondas</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
                Condición de victoria
              </label>
              <select
                value={winCondition}
                onChange={(e) => setWinCondition(e.target.value as WinCondition)}
                className="tile-input w-full px-3 py-2 text-sm font-bold"
              >
                <option value="highest">Mayor puntuación</option>
                <option value="lowest">Menor puntuación</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
                  Mín. jug.
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={minPlayers}
                  onChange={(e) => setMinPlayers(Number(e.target.value) || 1)}
                  className="tile-input w-full px-3 py-2 text-sm font-bold tabular-nums"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
                  Máx. jug.
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value) || 6)}
                  className="tile-input w-full px-3 py-2 text-sm font-bold tabular-nums"
                />
              </div>
            </div>
          </div>

          {mode === 'rounds' ? (
            <div>
              <label className="mb-1 block text-xs font-extrabold text-[var(--ink-muted)]">
                Meta de puntos para aviso (opcional)
              </label>
              <input
                type="number"
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                placeholder="Ej. 100"
                className="tile-input w-40 px-3 py-2 text-sm font-bold tabular-nums"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="font-display text-sm font-bold text-[var(--ink)]">
                  Categorías de puntuación ({categories.length})
                </h4>
                <button
                  type="button"
                  onClick={addCategory}
                  className="tile-btn-sm inline-flex items-center gap-1 bg-[var(--accent-primary)] px-3 py-1.5 text-xs font-extrabold text-[var(--accent-primary-ink)]"
                >
                  <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
                  Añadir categoría
                </button>
              </div>

              <div className="space-y-2.5">
                {categories.map((cat, idx) => (
                  <div key={cat.id} className="tile-panel p-3">
                    <div className="grid gap-2 sm:grid-cols-12">
                      <div className="sm:col-span-5">
                        <input
                          type="text"
                          value={cat.label}
                          onChange={(e) =>
                            setCategories((prev) =>
                              prev.map((item) =>
                                item.id === cat.id ? { ...item, label: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="Nombre (ej. Monedas, Objetivos...)"
                          className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-xs font-bold"
                        />
                      </div>

                      <div className="sm:col-span-3">
                        <input
                          type="text"
                          value={cat.group}
                          onChange={(e) =>
                            setCategories((prev) =>
                              prev.map((item) =>
                                item.id === cat.id ? { ...item, group: e.target.value } : item,
                              ),
                            )
                          }
                          placeholder="Grupo (ej. Cartas)"
                          className="tile-input w-full bg-[var(--bg-tile)] px-3 py-2 text-xs font-medium"
                        />
                      </div>

                      <div className="sm:col-span-4">
                        <select
                          value={cat.ruleKind}
                          onChange={(e) =>
                            setCategories((prev) =>
                              prev.map((item) =>
                                item.id === cat.id
                                  ? {
                                      ...item,
                                      ruleKind: e.target.value as DraftCategory['ruleKind'],
                                    }
                                  : item,
                              ),
                            )
                          }
                          className="tile-input w-full bg-[var(--bg-tile)] px-2.5 py-2 text-xs font-bold"
                        >
                          <option value="direct">Puntos directos</option>
                          <option value="multiplier">Multiplicador (× N)</option>
                          <option value="per_n">Cada N unidades = X PV</option>
                          <option value="penalty">Penalización (-N × cant.)</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold text-[var(--ink)]">
                        {cat.ruleKind === 'direct' && (
                          <label className="inline-flex cursor-pointer items-center gap-1.5">
                            <input
                              type="checkbox"
                              checked={cat.allowNegative}
                              onChange={(e) =>
                                setCategories((prev) =>
                                  prev.map((item) =>
                                    item.id === cat.id
                                      ? { ...item, allowNegative: e.target.checked }
                                      : item,
                                  ),
                                )
                              }
                              className="rounded accent-[var(--accent-primary)]"
                            />
                            Admite puntos negativos
                          </label>
                        )}

                        {(cat.ruleKind === 'multiplier' || cat.ruleKind === 'penalty') && (
                          <label className="inline-flex items-center gap-1.5">
                            <span>{cat.ruleKind === 'penalty' ? 'Restar' : 'Multiplicar por'}</span>
                            <input
                              type="number"
                              min={1}
                              value={cat.factor}
                              onChange={(e) =>
                                setCategories((prev) =>
                                  prev.map((item) =>
                                    item.id === cat.id
                                      ? { ...item, factor: Math.max(1, Number(e.target.value) || 1) }
                                      : item,
                                  ),
                                )
                              }
                              className="tile-input w-16 bg-[var(--bg-tile)] px-2 py-1 text-center font-bold tabular-nums"
                            />
                            <span>PV por unidad</span>
                          </label>
                        )}

                        {cat.ruleKind === 'per_n' && (
                          <div className="flex items-center gap-1.5">
                            <span>Cada</span>
                            <input
                              type="number"
                              min={1}
                              value={cat.step}
                              onChange={(e) =>
                                setCategories((prev) =>
                                  prev.map((item) =>
                                    item.id === cat.id
                                      ? { ...item, step: Math.max(1, Number(e.target.value) || 1) }
                                      : item,
                                  ),
                                )
                              }
                              className="tile-input w-14 bg-[var(--bg-tile)] px-2 py-1 text-center font-bold tabular-nums"
                            />
                            <span>unidades =</span>
                            <input
                              type="number"
                              value={cat.pointsPerStep}
                              onChange={(e) =>
                                setCategories((prev) =>
                                  prev.map((item) =>
                                    item.id === cat.id
                                      ? { ...item, pointsPerStep: Number(e.target.value) || 1 }
                                      : item,
                                  ),
                                )
                              }
                              className="tile-input w-14 bg-[var(--bg-tile)] px-2 py-1 text-center font-bold tabular-nums"
                            />
                            <span>PV</span>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveCategory(idx, -1)}
                          aria-label="Subir categoría"
                          className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-tile)] disabled:opacity-30"
                        >
                          <ArrowUp className="h-3.5 w-3.5" strokeWidth={2.25} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={() => moveCategory(idx, 1)}
                          aria-label="Bajar categoría"
                          className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-tile)] disabled:opacity-30"
                        >
                          <ArrowDown className="h-3.5 w-3.5" strokeWidth={2.25} />
                        </button>
                        <button
                          type="button"
                          disabled={categories.length <= 1}
                          onClick={() =>
                            setCategories((prev) => prev.filter((item) => item.id !== cat.id))
                          }
                          aria-label="Eliminar categoría"
                          className="rounded-lg p-1.5 text-[var(--accent-warm)] hover:bg-[var(--bg-tile)] disabled:opacity-30"
                        >
                          <Trash2 className="h-3.5 w-3.5" strokeWidth={2.25} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-lg border-2 border-[var(--border-tile)] bg-[var(--accent-warm)]/20 px-3 py-2 text-xs font-bold text-[var(--ink)]">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2.5 border-t-2 border-[var(--border-tile)] bg-[var(--bg-secondary)] px-5 py-4">
          <button
            type="button"
            onClick={onClose}
            className="tile-btn min-h-11 bg-[var(--bg-tile)] px-4 py-2 text-sm font-bold text-[var(--ink)]"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="tile-btn inline-flex min-h-11 items-center gap-2 bg-[var(--accent-primary)] px-5 py-2 text-sm font-extrabold text-[var(--accent-primary-ink)]"
          >
            <Save className="h-4 w-4" strokeWidth={2.25} />
            Guardar plantilla
          </button>
        </div>
      </div>
    </div>
  );
}
