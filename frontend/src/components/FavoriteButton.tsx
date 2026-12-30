import { Bookmark } from 'lucide-react';
import { useFavorites } from '../hooks/useFavorites';
import { Tool } from '../types';

export default function FavoriteButton({ tool }: { tool: Tool }) {
  const { ids, toggle } = useFavorites();
  const saved = ids.has(tool.id);
  const label = saved ? '取消收藏' : '收藏';
  return (
    <button type="button" aria-pressed={saved} aria-label={label + tool.name} title={label}
      onClick={() => toggle(tool.id)}
      className="tool-action">
      <Bookmark size={17} fill={saved ? 'currentColor' : 'none'} aria-hidden />
    </button>
  );
}
