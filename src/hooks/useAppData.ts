import { useCallback, useEffect, useState } from 'react';
import {
  deleteCustomTemplateById,
  deleteMatchById,
  deletePlayerById,
  loadAllData,
  mergeBackupData,
  replaceAllData,
  saveCustomTemplate,
  saveMatch,
  savePlayer,
  saveSettings,
} from '../lib/db';
import { computeWinnerIds, createId } from '../lib/scoring';
import {
  DEFAULT_SETTINGS,
  type AppSettings,
  type BackupPayload,
  type Match,
  type PlayerProfile,
} from '../types/models';
import type { GameTemplate } from '../types/templates';

export function useAppData() {
  const [loading, setLoading] = useState(true);
  const [players, setPlayers] = useState<PlayerProfile[]>([]);
  const [matches, setMatches] = useState<Match[]>([]);
  const [customTemplates, setCustomTemplates] = useState<GameTemplate[]>([]);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeMatchId, setActiveMatchId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    const data = await loadAllData();
    setPlayers(data.players);
    setMatches(data.matches);
    setCustomTemplates(data.customTemplates);
    setSettings(data.settings);

    const running = data.matches.find((m) => m.status === 'in_progress');
    setActiveMatchId((prev) => {
      if (prev && data.matches.some((m) => m.id === prev && m.status !== 'finished')) {
        return prev;
      }
      return running?.id ?? null;
    });
    setLoading(false);
  }, []);

  useEffect(() => {
    reload();
  }, [reload]);

  const upsertPlayer = useCallback(
    async (input: {
      id?: string;
      name: string;
      color: string;
      tokenShape?: PlayerProfile['tokenShape'];
    }): Promise<PlayerProfile> => {
      const now = new Date().toISOString();
      const existing = input.id ? players.find((p) => p.id === input.id) : undefined;
      const profile: PlayerProfile = {
        id: existing?.id ?? createId('ply'),
        name: input.name.trim(),
        color: input.color,
        tokenShape: input.tokenShape ?? existing?.tokenShape ?? 'meeple',
        createdAt: existing?.createdAt ?? now,
        updatedAt: now,
      };
      await savePlayer(profile);
      setPlayers((prev) => {
        const filtered = prev.filter((p) => p.id !== profile.id);
        return [...filtered, profile].sort((a, b) => a.name.localeCompare(b.name, 'es'));
      });
      return profile;
    },
    [players],
  );

  const removePlayer = useCallback(async (id: string) => {
    await deletePlayerById(id);
    setPlayers((prev) => prev.filter((p) => p.id !== id));
  }, []);

  const createAndActivateMatch = useCallback(async (match: Match) => {
    await saveMatch(match);
    setMatches((prev) => [match, ...prev.filter((m) => m.id !== match.id)]);
    setActiveMatchId(match.id);
  }, []);

  const updateMatch = useCallback(async (updated: Match) => {
    const withTimestamp: Match = {
      ...updated,
      updatedAt: new Date().toISOString(),
    };
    await saveMatch(withTimestamp);
    setMatches((prev) =>
      [withTimestamp, ...prev.filter((m) => m.id !== withTimestamp.id)].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    );
  }, []);

  const finishMatch = useCallback(async (match: Match) => {
    const now = new Date().toISOString();
    const finished: Match = {
      ...match,
      status: 'finished',
      winnerIds: computeWinnerIds(match.players, match.winCondition),
      finishedAt: now,
      updatedAt: now,
    };
    await saveMatch(finished);
    setMatches((prev) =>
      [finished, ...prev.filter((m) => m.id !== finished.id)].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    );
    setActiveMatchId((curr) => (curr === finished.id ? null : curr));
    return finished;
  }, []);

  const pauseMatch = useCallback(async (match: Match) => {
    const paused: Match = {
      ...match,
      status: 'paused',
      updatedAt: new Date().toISOString(),
    };
    await saveMatch(paused);
    setMatches((prev) =>
      [paused, ...prev.filter((m) => m.id !== paused.id)].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    );
    setActiveMatchId((curr) => (curr === paused.id ? null : curr));
  }, []);

  const resumeMatch = useCallback(async (match: Match) => {
    const resumed: Match = {
      ...match,
      status: 'in_progress',
      finishedAt: undefined,
      updatedAt: new Date().toISOString(),
    };
    await saveMatch(resumed);
    setMatches((prev) =>
      [resumed, ...prev.filter((m) => m.id !== resumed.id)].sort(
        (a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    );
    setActiveMatchId(resumed.id);
  }, []);

  const removeMatch = useCallback(async (id: string) => {
    await deleteMatchById(id);
    setMatches((prev) => prev.filter((m) => m.id !== id));
    setActiveMatchId((curr) => (curr === id ? null : curr));
  }, []);

  const upsertCustomTemplate = useCallback(async (tpl: GameTemplate) => {
    const now = new Date().toISOString();
    const record: GameTemplate = {
      ...tpl,
      isCustom: true,
      createdAt: tpl.createdAt ?? now,
      updatedAt: now,
    };
    await saveCustomTemplate(record);
    setCustomTemplates((prev) =>
      [...prev.filter((t) => t.id !== record.id), record].sort((a, b) =>
        a.name.localeCompare(b.name, 'es'),
      ),
    );
    return record;
  }, []);

  const removeCustomTemplate = useCallback(async (id: string) => {
    await deleteCustomTemplateById(id);
    setCustomTemplates((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const updateSettings = useCallback(
    async (partial: Partial<AppSettings>) => {
      const next = { ...settings, ...partial };
      setSettings(next);
      await saveSettings(next);
    },
    [settings],
  );

  const importBackup = useCallback(
    async (payload: BackupPayload, mode: 'merge' | 'replace') => {
      if (mode === 'replace') {
        await replaceAllData(payload);
      } else {
        await mergeBackupData(payload);
      }
      await reload();
    },
    [reload],
  );

  const activeMatch = matches.find((m) => m.id === activeMatchId) ?? null;

  return {
    loading,
    players,
    matches,
    customTemplates,
    settings,
    activeMatch,
    activeMatchId,
    setActiveMatchId,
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
  };
}
