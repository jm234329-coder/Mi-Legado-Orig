import { useAppStore, appInitialState } from './useAppStore';
import { useAcademiaStore, academiaInitialState } from './useAcademiaStore';
import { useEvolutionPlanStore } from './useEvolutionPlanStore';
import { useBookReaderStore } from './useBookReaderStore';

export function scopedKey(base: string, userId: string | null | undefined) {
  return `${base}:${userId ?? 'anon'}`;
}

/** Datos guardados antes de separar por cuenta: pasan al primer usuario que entra. */
function claimLegacyData(userId: string) {
  const legacy = Object.keys(localStorage).filter(
    (k) => k === 'ml_app_state' || k === 'ml_acad_v2' || (/^ml_(pdf|bm)_/.test(k) && !k.includes(':'))
  );
  for (const key of legacy) {
    const value = localStorage.getItem(key);
    const target = scopedKey(key, userId);
    if (value === null || localStorage.getItem(target) !== null) continue;
    // Primero se libera la clave vieja: un PDF puede no caber duplicado.
    localStorage.removeItem(key);
    try {
      localStorage.setItem(target, value);
    } catch {
      localStorage.setItem(key, value);
    }
  }
}

type PersistedStore = {
  setState: (state: object) => void;
  persist: { setOptions: (o: { name: string }) => void; rehydrate: () => void | Promise<void> };
};

function pointStoreAt(store: PersistedStore, initial: object, key: string) {
  const saved = localStorage.getItem(key);
  store.persist.setOptions({ name: key });
  store.setState(initial); // borra de memoria los datos de la cuenta anterior
  if (saved !== null) {
    localStorage.setItem(key, saved);
    void store.persist.rehydrate();
  }
}

export function switchUserData(userId: string | null) {
  if (userId) claimLegacyData(userId);
  pointStoreAt(useAppStore, appInitialState, scopedKey('ml_app_state', userId));
  pointStoreAt(useAcademiaStore, academiaInitialState, scopedKey('ml_acad_v2', userId));
  useEvolutionPlanStore.setState({ plan: null, records: [], operations: [], opsUnavailable: false, goal: null, goalUnavailable: false, loading: false, initialized: false, error: null });
  useBookReaderStore.getState().close();
}
