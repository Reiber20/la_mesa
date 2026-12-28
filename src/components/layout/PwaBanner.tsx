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
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-indigo-200 bg-indigo-50 px-4 py-2.5 text-sm text-indigo-900 dark:border-indigo-900/60 dark:bg-indigo-950/50 dark:text-indigo-100">
          <div className="flex items-center gap-2">
            <RefreshCw className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <span>Hay una nueva versión disponible de MiContador.</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onUpdateSw}
              className="rounded-xl bg-indigo-600 px-3 py-1 text-xs font-bold text-white hover:bg-indigo-700"
            >
              Actualizar
            </button>
            <button
              type="button"
              onClick={onDismissRefresh}
              aria-label="Cerrar aviso de actualización"
              className="rounded-lg p-1 text-indigo-500 hover:bg-indigo-100 dark:hover:bg-indigo-900"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {offlineReady && (
        <div className="flex items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-2 text-xs font-medium text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/50 dark:text-emerald-200">
          <span>Aplicación lista para usarse 100 % sin conexión.</span>
          <button
            type="button"
            onClick={onDismissOffline}
            aria-label="Cerrar aviso offline"
            className="rounded-lg p-1 hover:bg-emerald-100 dark:hover:bg-emerald-900"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {!isBannerDismissed && canInstall && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-indigo-200 bg-gradient-to-r from-indigo-50 to-slate-50 px-4 py-3 shadow-xs dark:border-indigo-900/50 dark:from-indigo-950/40 dark:to-slate-900">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white">
              <Download className="h-4 w-4" />
            </div>
            <div>
              <p className="text-sm font-bold text-slate-900 dark:text-white">
                Instalar MiContador
              </p>
              <p className="text-xs text-slate-600 dark:text-slate-300">
                Úsala en pantalla completa y sin internet en tu móvil o PC.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onInstall}
              className="rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-indigo-700"
            >
              Instalar app
            </button>
            <button
              type="button"
              onClick={onDismiss}
              aria-label="Ocultar aviso de instalación"
              className="rounded-xl p-1.5 text-slate-500 hover:bg-slate-200/70 dark:text-slate-400 dark:hover:bg-slate-800"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {!isBannerDismissed && !canInstall && isIos && (
        <div className="flex items-start justify-between gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-start gap-3">
            <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-indigo-600 dark:bg-slate-800 dark:text-indigo-400">
              <Smartphone className="h-4 w-4" />
            </div>
            <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
              <strong className="text-slate-900 dark:text-white">Instalar en iOS:</strong> pulsa el icono{' '}
              <Share className="mx-0.5 inline h-3.5 w-3.5" /> <strong>Compartir</strong> en Safari y elige{' '}
              <strong>«Añadir a pantalla de inicio»</strong>.
            </p>
          </div>
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Ocultar ayuda iOS"
            className="rounded-xl p-1 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
    </div>
  );
}
