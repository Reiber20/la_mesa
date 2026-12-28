import { useMemo, useState } from 'react';
import { Copy, Edit3, Play, Plus, Search, Sparkles, Trash2 } from 'lucide-react';
import { BUILTIN_TEMPLATES } from '../../data/templates';
import type { GameTemplate } from '../../types/templates';
import { TemplateBuilderModal } from './TemplateBuilderModal';

interface TemplatesViewProps {
  customTemplates: GameTemplate[];
  onPlayTemplate: (templateId: string) => void;
  onSaveCustomTemplate: (template: GameTemplate) => Promise<GameTemplate>;
  onDeleteCustomTemplate: (id: string) => Promise<void>;
}

export function TemplatesView({
  customTemplates,
  onPlayTemplate,
  onSaveCustomTemplate,
  onDeleteCustomTemplate,
}: TemplatesViewProps) {
  const [query, setQuery] = useState('');
  const [builderOpen, setBuilderOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<GameTemplate | null>(null);

  const filteredBuiltins = useMemo(
    () =>
      BUILTIN_TEMPLATES.filter((t) =>
        t.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [query],
  );

  const filteredCustom = useMemo(
    () =>
      customTemplates.filter((t) =>
        t.name.toLowerCase().includes(query.trim().toLowerCase()),
      ),
    [customTemplates, query],
  );

  const openCreate = () => {
    setEditingTemplate(null);
    setBuilderOpen(true);
  };

  const openDuplicate = (tpl: GameTemplate) => {
    setEditingTemplate({
      ...tpl,
      name: `${tpl.name} (Copia)`,
      isCustom: false,
    });
    setBuilderOpen(true);
  };

  const renderCard = (tpl: GameTemplate) => (
    <article
      key={tpl.id}
      className="flex flex-col justify-between rounded-3xl border border-slate-200 bg-white p-4 shadow-xs transition hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="h-4 w-4 shrink-0 rounded-full shadow-xs"
              style={{ backgroundColor: tpl.accentColor }}
            />
            <h3 className="truncate text-base font-extrabold text-slate-900 dark:text-white">
              {tpl.name}
            </h3>
          </div>
          <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {tpl.minPlayers}–{tpl.maxPlayers} jug.
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          {tpl.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-lg bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/60 dark:text-indigo-300">
            {tpl.mode === 'rounds' ? 'Por rondas' : `${tpl.categories.length} categorías`}
          </span>
          <span className="rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
            {tpl.winCondition === 'lowest' ? 'Menor gana' : 'Mayor gana'}
          </span>
          {tpl.isCustom && (
            <span className="rounded-lg bg-violet-50 px-2 py-0.5 text-[11px] font-semibold text-violet-700 dark:bg-violet-950/60 dark:text-violet-300">
              Personalizada
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 dark:border-slate-800">
        <button
          type="button"
          onClick={() => onPlayTemplate(tpl.id)}
          className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-2xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white transition hover:bg-indigo-700"
        >
          <Play className="h-3.5 w-3.5 fill-current" />
          Jugar ahora
        </button>

        {tpl.isCustom ? (
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => {
                setEditingTemplate(tpl);
                setBuilderOpen(true);
              }}
              aria-label={`Editar ${tpl.name}`}
              className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <Edit3 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => onDeleteCustomTemplate(tpl.id)}
              aria-label={`Eliminar ${tpl.name}`}
              className="rounded-xl p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600 dark:text-slate-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openDuplicate(tpl)}
            title="Duplicar como plantilla propia"
            aria-label={`Duplicar ${tpl.name}`}
            className="rounded-xl border border-slate-200 p-2 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <Copy className="h-4 w-4" />
          </button>
        )}
      </div>
    </article>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white">
            Hojas de puntuación
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Plantillas con cálculo automático y creador para tus propios juegos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="inline-flex items-center justify-center gap-2 rounded-2xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-indigo-700"
        >
          <Plus className="h-4 w-4" />
          Crear plantilla
        </button>
      </div>

      {/* Buscador */}
      <div className="relative">
        <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar juego por nombre..."
          className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pr-4 pl-10 text-sm text-slate-900 outline-none focus:border-indigo-500 dark:border-slate-800 dark:bg-slate-900 dark:text-white"
        />
      </div>

      {/* Plantillas personalizadas */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-600 dark:text-violet-400" />
          <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
            Tus plantillas personalizadas ({filteredCustom.length})
          </h3>
        </div>

        {filteredCustom.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/60 p-6 text-center dark:border-slate-700 dark:bg-slate-900/40">
            <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
              Aún no has creado plantillas personalizadas.
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Define monedas, cartas, objetivos o penalizaciones para cualquier juego de tu ludoteca.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-bold text-white dark:bg-indigo-600"
            >
              <Plus className="h-3.5 w-3.5" />
              Nueva plantilla
            </button>
          </div>
        ) : (
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCustom.map(renderCard)}
          </div>
        )}
      </section>

      {/* Plantillas integradas */}
      <section className="space-y-3">
        <h3 className="text-sm font-extrabold uppercase tracking-wider text-slate-600 dark:text-slate-300">
          Juegos incluidos ({filteredBuiltins.length})
        </h3>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredBuiltins.map(renderCard)}
        </div>
      </section>

      <TemplateBuilderModal
        open={builderOpen}
        editingTemplate={editingTemplate}
        onClose={() => setBuilderOpen(false)}
        onSave={async (tpl) => {
          await onSaveCustomTemplate(tpl);
        }}
      />
    </div>
  );
}
