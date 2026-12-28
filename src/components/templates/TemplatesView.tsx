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
    <article key={tpl.id} className="tile-card flex flex-col justify-between p-4">
      <div>
        <div
          className="mb-3 h-2 w-full rounded-sm border border-[var(--border-tile)]"
          style={{ backgroundColor: tpl.accentColor }}
        />

        <div className="flex items-start justify-between gap-2">
          <h3 className="font-display truncate text-base font-bold text-[var(--ink)]">
            {tpl.name}
          </h3>
          <span className="shrink-0 rounded-md border border-[var(--border-tile)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink)] tabular-nums">
            {tpl.minPlayers}–{tpl.maxPlayers} jug.
          </span>
        </div>

        <p className="mt-2 text-xs leading-relaxed font-medium text-[var(--ink-muted)]">
          {tpl.description}
        </p>

        <div className="mt-3 flex flex-wrap gap-1.5">
          <span className="rounded-md border border-[var(--border-tile)] bg-[var(--bg-secondary)] px-2 py-0.5 text-[11px] font-bold text-[var(--ink)]">
            {tpl.mode === 'rounds' ? 'Por rondas' : `${tpl.categories.length} categorías`}
          </span>
          <span className="rounded-md border border-[var(--border-tile)] bg-[var(--accent-ochre)]/25 px-2 py-0.5 text-[11px] font-bold text-[var(--ink)]">
            {tpl.winCondition === 'lowest' ? 'Menor gana' : 'Mayor gana'}
          </span>
          {tpl.isCustom && (
            <span className="rounded-md border border-[var(--border-tile)] bg-[var(--accent-primary)]/20 px-2 py-0.5 text-[11px] font-bold text-[var(--ink)]">
              Personalizada
            </span>
          )}
        </div>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t-2 border-dashed border-[var(--border-tile)]/35 pt-3">
        <button
          type="button"
          onClick={() => onPlayTemplate(tpl.id)}
          className="tile-btn-sm inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 bg-[var(--accent-primary)] px-3.5 py-2 text-xs font-extrabold text-[var(--accent-primary-ink)]"
        >
          <Play className="h-3.5 w-3.5 fill-current" strokeWidth={2.25} />
          Jugar ahora
        </button>

        {tpl.isCustom ? (
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setEditingTemplate(tpl);
                setBuilderOpen(true);
              }}
              aria-label={`Editar ${tpl.name}`}
              className="tile-btn-sm flex h-11 w-11 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
            >
              <Edit3 className="h-4 w-4" strokeWidth={2.25} />
            </button>
            <button
              type="button"
              onClick={() => onDeleteCustomTemplate(tpl.id)}
              aria-label={`Eliminar ${tpl.name}`}
              className="tile-btn-sm flex h-11 w-11 items-center justify-center bg-[var(--bg-secondary)] text-[var(--accent-warm)]"
            >
              <Trash2 className="h-4 w-4" strokeWidth={2.25} />
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => openDuplicate(tpl)}
            title="Duplicar como plantilla propia"
            aria-label={`Duplicar ${tpl.name}`}
            className="tile-btn-sm flex h-11 w-11 items-center justify-center bg-[var(--bg-secondary)] text-[var(--ink)]"
          >
            <Copy className="h-4 w-4" strokeWidth={2.25} />
          </button>
        )}
      </div>
    </article>
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[var(--ink)]">
            Hojas de puntuación
          </h2>
          <p className="text-sm font-medium text-[var(--ink-muted)]">
            Losetas impresas con cálculo automático y creador para tus propios juegos.
          </p>
        </div>

        <button
          type="button"
          onClick={openCreate}
          className="tile-btn inline-flex min-h-12 items-center justify-center gap-2 bg-[var(--accent-primary)] px-4 py-2.5 text-sm font-extrabold text-[var(--accent-primary-ink)]"
        >
          <Plus className="h-4 w-4" strokeWidth={2.25} />
          Crear plantilla
        </button>
      </div>

      {/* Buscador */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--ink-muted)]"
          strokeWidth={2.25}
        />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar juego por nombre..."
          className="tile-input w-full bg-[var(--bg-tile)] py-2.5 pr-4 pl-10 text-sm font-semibold"
        />
      </div>

      {/* Plantillas personalizadas */}
      <section className="space-y-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-ochre)]" strokeWidth={2.25} />
          <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--ink-muted)]">
            Tus plantillas personalizadas ({filteredCustom.length})
          </h3>
        </div>

        {filteredCustom.length === 0 ? (
          <div className="tile-panel border-dashed p-6 text-center">
            <p className="font-display text-sm font-bold text-[var(--ink)]">
              Aún no has creado plantillas personalizadas.
            </p>
            <p className="mt-1 text-xs font-medium text-[var(--ink-muted)]">
              Define monedas, cartas, objetivos o penalizaciones para cualquier juego de tu ludoteca.
            </p>
            <button
              type="button"
              onClick={openCreate}
              className="tile-btn-sm mt-3 inline-flex min-h-11 items-center gap-1.5 bg-[var(--accent-primary)] px-4 py-2 text-xs font-extrabold text-[var(--accent-primary-ink)]"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={2.25} />
              Nueva plantilla
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCustom.map(renderCard)}
          </div>
        )}
      </section>

      {/* Plantillas integradas */}
      <section className="space-y-3">
        <h3 className="font-display text-sm font-bold uppercase tracking-wider text-[var(--ink-muted)]">
          Juegos incluidos ({filteredBuiltins.length})
        </h3>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
