import { useState } from 'react';
import { HistoryView } from './components/history/HistoryView';
import { AppShell, type NavTab } from './components/layout/AppShell';
import { PwaBanner } from './components/layout/PwaBanner';
import { FlexibleCounterView } from './components/match/FlexibleCounterView';
import { MatchSetup } from './components/match/MatchSetup';
import { ScoreSheetView } from './components/match/ScoreSheetView';
import { SettingsView } from './components/settings/SettingsView';
import { TemplatesView } from './components/templates/TemplatesView';
import { TableToolsView } from './components/tools/TableToolsView';
import { findTemplateById } from './data/templates';
import { useAppData } from './hooks/useAppData';
import { usePwaInstall } from './hooks/usePwaInstall';
import { useTheme } from './hooks/useTheme';
import { useWakeLock } from './hooks/useWakeLock';
import type { Match, ThemePreference } from './types/models';

export function App() {
  const {
    loading,
    players,
    matches,
    customTemplates,
    settings,
    activeMatch,
    upsertPlayer,
    removePlayer,
    createAndActivateMatch,
    updateMatch,
    finishMatch,
    pauseMatch,
    resumeMatch,
    removeMatch,
    upsertCustomTemplate,
    removeCustomTemplate,
    updateSettings,
    importBackup,
  } = useAppData();

  const { isDark } = useTheme(settings.theme);
  const wakeLock = useWakeLock(settings.keepScreenAwake);
  const pwa = usePwaInstall();

  const [activeTab, setActiveTab] = useState<NavTab>('match');
  const [preselectedTemplateId, setPreselectedTemplateId] = useState<string | null>(null);
  const [requestedToolFocus, setRequestedToolFocus] = useState<
    'dice' | 'starter' | 'timer' | null
  >(null);
  const [toast, setToast] = useState<{
    text: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  const cycleTheme = () => {
    const order: ThemePreference[] = ['system', 'light', 'dark'];
    const next = order[(order.indexOf(settings.theme) + 1) % order.length];
    updateSettings({ theme: next });
  };

  const toggleWakeLock = () => {
    updateSettings({ keepScreenAwake: !settings.keepScreenAwake });
  };

  const toggleSound = () => {
    updateSettings({ soundEnabled: !settings.soundEnabled });
  };

  const handlePlayTemplate = async (templateId: string) => {
    if (activeMatch) {
      await pauseMatch(activeMatch);
    }
    setPreselectedTemplateId(templateId);
    setActiveTab('match');
  };

  const handleResumeMatch = async (match: Match) => {
    if (activeMatch && activeMatch.id !== match.id) {
      await pauseMatch(activeMatch);
    }
    await resumeMatch(match);
    setActiveTab('match');
  };

  const handlePauseCurrent = async (match: Match) => {
    await pauseMatch(match);
    setToast({
      text: `Partida «${match.title}» pausada. Puedes reanudarla cuando quieras.`,
    });
  };

  const handleFinishCurrent = async (match: Match) => {
    const finished = await finishMatch(match);
    setToast({
      text: `Partida «${finished.title}» guardada en el historial.`,
      actionLabel: 'Ver historial',
      onAction: () => {
        setToast(null);
        setActiveTab('history');
      },
    });
  };

  const handleQuickTableTool = async (
    tool: 'dice' | 'starter' | 'timer' | 'new_match',
    currentMatch: Match,
  ) => {
    if (tool === 'new_match') {
      await pauseMatch(currentMatch);
      setActiveTab('match');
      setToast({
        text: `Partida «${currentMatch.title}» pausada. Puedes preparar una nueva o reanudarla arriba.`,
      });
      return;
    }
    setRequestedToolFocus(tool);
    setActiveTab('tools');
  };

  const activeTemplate = activeMatch
    ? findTemplateById(activeMatch.templateId, customTemplates)
    : undefined;

  const pausedMatches = matches.filter((m) => m.status === 'paused');

  if (loading) {
    return (
      <div className="wood-table-bg flex min-h-screen items-center justify-center">
        <div className="tavern-card relative z-10 p-6 text-center">
          <img
            src="/logo.png"
            alt="La Mesa"
            className="mx-auto h-16 w-16 animate-pulse object-contain"
          />
          <p className="font-display mt-3 text-sm font-bold text-[var(--ink)]">
            Preparando mesa de juego...
          </p>
        </div>
      </div>
    );
  }

  return (
    <AppShell
      activeTab={activeTab}
      onSelectTab={(tab) => {
        setActiveTab(tab);
      }}
      activeMatch={activeMatch}
      theme={settings.theme}
      isDark={isDark}
      wakeLockActive={wakeLock.active}
      keepScreenAwake={settings.keepScreenAwake}
      soundEnabled={settings.soundEnabled}
      onCycleTheme={cycleTheme}
      onToggleWakeLock={toggleWakeLock}
      onToggleSound={toggleSound}
      bannerSlot={
        <div className="space-y-2">
          <PwaBanner
            canInstall={pwa.canInstall}
            isIos={pwa.isIos}
            isBannerDismissed={pwa.isBannerDismissed}
            offlineReady={pwa.offlineReady}
            needRefresh={pwa.needRefresh}
            onInstall={pwa.promptInstall}
            onDismiss={pwa.dismissBanner}
            onDismissOffline={pwa.dismissOfflineReady}
            onDismissRefresh={pwa.dismissNeedRefresh}
            onUpdateSw={() => pwa.updateServiceWorker(true)}
          />
          {toast && (
            <div className="tavern-card flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 text-xs font-bold text-[var(--ink)]">
              <span>{toast.text}</span>
              <div className="flex items-center gap-2">
                {toast.actionLabel && toast.onAction && (
                  <button
                    type="button"
                    onClick={toast.onAction}
                    className="forest-btn px-3 py-1.5 text-xs font-extrabold"
                  >
                    {toast.actionLabel}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setToast(null)}
                  className="parchment-btn px-3 py-1.5 text-xs font-bold"
                >
                  Cerrar
                </button>
              </div>
            </div>
          )}
        </div>
      }
    >
      {activeTab === 'match' && (
        <>
          {!activeMatch ? (
            <MatchSetup
              key={preselectedTemplateId ?? 'default'}
              players={players}
              customTemplates={customTemplates}
              pausedMatches={pausedMatches}
              preselectedTemplateId={preselectedTemplateId}
              onClearPreselectedTemplate={() => setPreselectedTemplateId(null)}
              onUpsertPlayer={upsertPlayer}
              onStartMatch={createAndActivateMatch}
              onResumeMatch={handleResumeMatch}
              onDeleteMatch={removeMatch}
            />
          ) : activeMatch.mode === 'sheet' && activeTemplate ? (
            <ScoreSheetView
              match={activeMatch}
              template={activeTemplate}
              soundEnabled={settings.soundEnabled}
              savedPlayers={players}
              onUpdateMatch={updateMatch}
              onPauseMatch={handlePauseCurrent}
              onFinishMatch={handleFinishCurrent}
              onQuickTool={(tool) => handleQuickTableTool(tool, activeMatch)}
            />
          ) : (
            <FlexibleCounterView
              match={activeMatch}
              soundEnabled={settings.soundEnabled}
              savedPlayers={players}
              onUpdateMatch={updateMatch}
              onPauseMatch={handlePauseCurrent}
              onFinishMatch={handleFinishCurrent}
              onQuickTool={(tool) => handleQuickTableTool(tool, activeMatch)}
            />
          )}
        </>
      )}

      {activeTab === 'templates' && (
        <TemplatesView
          customTemplates={customTemplates}
          onPlayTemplate={handlePlayTemplate}
          onSaveCustomTemplate={upsertCustomTemplate}
          onDeleteCustomTemplate={removeCustomTemplate}
        />
      )}

      {activeTab === 'tools' && (
        <TableToolsView
          activeMatch={activeMatch}
          players={players}
          soundEnabled={settings.soundEnabled}
          requestedToolFocus={requestedToolFocus}
          onClearToolFocus={() => setRequestedToolFocus(null)}
        />
      )}

      {activeTab === 'history' && (
        <HistoryView
          matches={matches}
          players={players}
          customTemplates={customTemplates}
          onResumeMatch={handleResumeMatch}
          onDeleteMatch={removeMatch}
        />
      )}

      {activeTab === 'settings' && (
        <SettingsView
          settings={settings}
          players={players}
          matches={matches}
          customTemplates={customTemplates}
          wakeLockSupported={wakeLock.supported}
          wakeLockActive={wakeLock.active}
          canInstallPwa={pwa.canInstall}
          isIos={pwa.isIos}
          isInstalledPwa={pwa.isInstalled}
          onUpdateSettings={updateSettings}
          onUpsertPlayer={upsertPlayer}
          onDeletePlayer={removePlayer}
          onImportBackup={importBackup}
          onPromptInstall={pwa.promptInstall}
        />
      )}
    </AppShell>
  );
}

export default App;
