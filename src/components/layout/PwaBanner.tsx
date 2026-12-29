import { Download, RefreshCw, Share, Smartphone, X } from 'lucide-react';

interface PwaBannerProps {
  canInstall: boolean;
  isIos: boolean;
  isBannerDismissed: boolean;
  offlineReady: boolean;
  needRefresh: boolean;
  onInstall: () => void;
  onDismiss: () => void;
  onDismissOffline: () => void;
  onDismissRefresh: () => void;
  onUpdateSw: () => void;
}

export function PwaBanner({
  canInstall,
  isIos,
  isBannerDismissed,
  offlineReady,
  needRefresh,
  onInstall,
  onDismiss,
  onDismissOffline,
  onDismissRefresh,
  onUpdateSw,
}: PwaBannerProps) {
  return (
    <div className="space-y-2">
      {needRefresh && (
        <div className="tavern-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-sm text-[var(--ink)]">
          <div className="flex items-center gap-2 font-bold">
            <RefreshCw className="h-4 w-4 text-[var(--accent-forest)]" strokeWidth={2.1} />
            <span>Hay una nueva versión disponible de La Mesa.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onUpdateSw}
              className="forest-btn px-3 py-1.5 text-xs font-extrabold"
            >
              Actualizar
            </button>
            <button
              type="button"
              onClick={onDismissRefresh}
              aria-label="Cerrar aviso de actualización"
              className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-secondary)]"
            >
              <X className="h-4 w-4" strokeWidth={2.1} />
            </button>
          </div>
        </div>
      )}

      {offlineReady && (
        <div className="tavern-panel flex items-center justify-between gap-2 px-4 py-2 text-xs font-bold text-[var(--ink)]">
          <span>Aplicación lista para usarse 100 % sin conexión.</span>
          <button
            type="button"
            onClick={onDismissOffline}
            aria-label="Cerrar aviso offline"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-tile)]"
          >
            <X className="h-4 w-4" strokeWidth={2.1} />
          </button>
        </div>
      )}

      {!isBannerDismissed && canInstall && (
        <div className="tavern-card flex flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-[var(--border-tile)] bg-[var(--accent-forest)] text-[var(--accent-forest-ink)]">
              <Download className="h-4.5 w-4.5" strokeWidth={2.1} />
            </div>
            <div>
              <p className="font-display text-sm font-bold text-[var(--ink)]">
                Instalar La Mesa
              </p>
              <p className="text-xs font-medium text-[var(--ink-muted)]">
                Úsala en pantalla completa y sin internet en tu móvil o PC.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onInstall}
              className="forest-btn px-3.5 py-2 text-xs font-extrabold"
            >
              Instalar app
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Ocultar aviso de instalación"
              className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--bg-secondary)]"
            >
              <X className="h-4 w-4" strokeWidth={2.1} />
            </button>
          </div>
        </div>
      )}

      {!isBannerDismissed && !canInstall && isIos && (
        <div className="tavern-card flex items-start justify-between gap-3 px-4 py-3">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--border-tile)] bg-[var(--bg-secondary)] text-[var(--ink)]">
              <Smartphone className="h-4 w-4" strokeWidth={2.1} />
            </div>
            <p className="text-xs leading-relaxed font-medium text-[var(--ink-muted)]">
              <strong className="text-[var(--ink)]">Instalar en iOS:</strong> pulsa el icono{' '}
              <Share className="mx-0.5 inline h-3.5 w-3.5" strokeWidth={2.1} />{' '}
              <strong>Compartir</strong> en Safari y elige{' '}
              <strong>«Añadir a pantalla de inicio»</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Ocultar ayuda iOS"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--bg-secondary)]"
          >
            <X className="h-4 w-4" strokeWidth={2.1} />
          </button>
        </div>
      )}
    </div>
  );
}
