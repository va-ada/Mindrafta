import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import api from '../api/api';

export type AITier = 'cloud' | 'local' | 'heuristic' | 'unknown';

export interface AIStatus {
  tier: AITier;
  cloud: { ok: boolean; error: string | null; providers: { gemini: boolean; openai: boolean } };
  local: { ok: boolean; error: string | null; modelsCached?: string[] };
  heuristic: { ok: boolean };
  checkedAt: string;
}

interface AIStatusContextValue {
  status: AIStatus | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

const REFRESH_INTERVAL_MS = 5 * 60 * 1000;

const AIStatusContext = createContext<AIStatusContextValue>({
  status: null,
  loading: false,
  refresh: async () => {},
});

export const AIStatusProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [status, setStatus] = useState<AIStatus | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api.get<{ success: boolean; data: AIStatus }>('/ai/status');
      if (res.data?.success) setStatus(res.data.data);
    } catch {
      setStatus({
        tier: 'unknown',
        cloud: { ok: false, error: 'unreachable', providers: { gemini: false, openai: false } },
        local: { ok: false, error: 'unreachable' },
        heuristic: { ok: true },
        checkedAt: new Date().toISOString(),
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refresh();
    const t = setInterval(refresh, REFRESH_INTERVAL_MS);
    return () => clearInterval(t);
  }, [refresh]);

  return (
    <AIStatusContext.Provider value={{ status, loading, refresh }}>
      {children}
    </AIStatusContext.Provider>
  );
};

export const useAIStatus = () => useContext(AIStatusContext);
