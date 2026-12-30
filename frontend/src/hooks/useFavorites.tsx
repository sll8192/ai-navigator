import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

const key = 'ai-navigator:favorites:v1';

function readIds(): Set<string> {
  try {
    const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (Array.isArray(value)) return new Set(value.filter(id => typeof id === 'string'));
  } catch {
    // Damaged storage or a blocked browser profile should not break browsing.
  }
  return new Set();
}

const Favorites = createContext<{
  ids: Set<string>;
  toggle: (id: string) => void;
  temporary: boolean;
} | null>(null);

export function FavoritesProvider({ children }: { children: ReactNode }) {
  const [ids, setIds] = useState(readIds);
  const [temporary, setTemporary] = useState(false);

  useEffect(() => {
    function onStorage(event: StorageEvent) {
      if (event.key === key || event.key === null) setIds(readIds());
    }
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  function toggle(id: string) {
    const next = new Set(ids);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setIds(next);
    try {
      localStorage.setItem(key, JSON.stringify([...next]));
      setTemporary(false);
    } catch {
      setTemporary(true);
    }
  }

  return <Favorites.Provider value={{ ids, toggle, temporary }}>{children}</Favorites.Provider>;
}

export function useFavorites() {
  const favorites = useContext(Favorites);
  if (!favorites) throw new Error('FavoritesProvider missing');
  return favorites;
}
