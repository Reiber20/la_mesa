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
  const [accentColor, setAccentColor] = useState(PLAYER_COLORS[0].hex);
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
      setAccentColor(PLAYER_COLORS[0].hex);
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
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-xs sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-slate-900"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h3 className="text-lg font-extrabold text-slate-900 dark:text-white">
              {editingTemplate?.isCustom ? 'Editar plantilla' : 'Nueva plantilla de juego'}
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Define categorías, multiplicadores y penalizaciones para tu juego favorito.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar creador"
            className="rounded-xl p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Nombre del juego
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Sushi Go!, Azul, Scythe..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Color identificativo
              </label>
              <div className="flex flex-wrap items-center gap-1.5 pt-1">
                {PLAYER_COLORS.slice(0, 8).map((c) => (
                  <button
                    key={c.hex}
                    type="button"
                    onClick={() => setAccentColor(c.hex)}
                    className={`h-6 w-6 rounded-full transition ${
                      accentColor === c.hex
                        ? 'scale-110 ring-2 ring-slate-900 ring-offset-2 dark:ring-white dark:ring-offset-slate-900'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                    style={{ backgroundColor: c.hex }}
                    aria-label={c.name}
                  />
                ))}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
              Descripción breve (opcional)
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Hoja con cálculo de monedas, objetivos y penalizaciones"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm dark:border-slate-700 dark:bg-slate-800 dark:text-white"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Tipo de hoja
              </label>
              <select
                value={mode}
                onChange={(e) => setMode(e.target.value as 'sheet' | 'rounds')}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="sheet">Por categorías</option>
                <option value="rounds">Por rondas</option>
              </select>
            </div>

            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Condición de victoria
              </label>
              <select
                value={winCondition}
                onChange={(e) => setWinCondition(e.target.value as WinCondition)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              >
                <option value="highest">Mayor puntuación</option>
                <option value="lowest">Menor puntuación</option>
              </select>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Mín. jug.
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={minPlayers}
                  onChange={(e) => setMinPlayers(Number(e.target.value) || 1)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                  Máx. jug.
                </label>
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={maxPlayers}
                  onChange={(e) => setMaxPlayers(Number(e.target.value) || 6)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
                />
              </div>
            </div>
          </div>

          {mode === 'rounds' ? (
            <div>
              <label className="mb-1 block text-xs font-bold text-slate-600 dark:text-slate-300">
                Meta de puntos para aviso (opcional)
              </label>
              <input
                type="number"
                value={targetScore}
                onChange={(e) => setTargetScore(e.target.value)}
                placeholder="Ej. 100"
                className="w-40 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm tabular-nums dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-sm font-extrabold text-slate-900 dark:text-white">
                  Categorías de puntuación ({categories.length})
                </h4>
                <button
                  type="button"
                  onClick={addCategory}
                  className="inline-flex items-center gap-1 rounded-xl bg-indigo-50 px-3 py-1.5 text-xs font-bold text-indigo-700 hover:bg-indigo-100 dark:bg-indigo-950/60 dark:text-indigo-300"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Añadir categoría
                </button>
              </div>

              <div className="space-y-2.5">
                {categories.map((cat, idx) => (
                  <div
                    key={cat.id}
                    className="rounded-2xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-800 dark:bg-slate-950/40"
                  >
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
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-bold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
                          className="w-full rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                        >
                          <option value="direct">Puntos directos</option>
                          <option value="multiplier">Multiplicador (× N)</option>
                          <option value="per_n">Cada N unidades = X PV</option>
                          <option value="penalty">Penalización (-N × cant.)</option>
                        </select>
                      </div>
                    </div>

                    <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {cat.ruleKind === 'direct' && (
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-slate-600 dark:text-slate-300">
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
                              className="rounded accent-indigo-600"
                            />
                            Admite puntos negativos
                          </label>
                        )}

                        {(cat.ruleKind === 'multiplier' || cat.ruleKind === 'penalty') && (
                          <label className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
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
                              className="w-16 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-bold tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
                            />
                            <span>PV por unidad</span>
                          </label>
                        )}

                        {cat.ruleKind === 'per_n' && (
                          <div className="flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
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
                              className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-bold tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
                              className="w-14 rounded-lg border border-slate-200 bg-white px-2 py-1 text-center font-bold tabular-nums dark:border-slate-700 dark:bg-slate-900 dark:text-white"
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
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1}
                          onClick={() => moveCategory(idx, 1)}
                          aria-label="Bajar categoría"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 disabled:opacity-30 dark:hover:bg-slate-800"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={categories.length <= 1}
                          onClick={() =>
                            setCategories((prev) => prev.filter((item) => item.id !== cat.id))
                          }
                          aria-label="Eliminar categoría"
                          className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30 dark:hover:bg-rose-950/40"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {error && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">
              {error}
            </p>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-slate-200 px-5 py-4 dark:border-slate-800">
          <button
            type="button"
            onClick={onClose}
            className="rounded-2xl border border-slate-200 px-4 py-2 text-sm font-bold text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={handleSave}
            className="inline-flex items-center gap-2 rounded-2xl bg-indigo-600 px-5 py-2 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
          >
            <Save className="h-4 w-4" />
            Guardar plantilla
          </button>
        </div>
      </div>
    </div>
  );
}
