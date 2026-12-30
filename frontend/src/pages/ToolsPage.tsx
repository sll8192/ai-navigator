import { useFavorites } from '../hooks/useFavorites';
import { useSearchParams } from 'react-router';
import { Search, X } from 'lucide-react';
import { useToolList } from '../hooks/useData';
import ToolGrid from '../components/ToolGrid';
import { Category } from '../types';

const scopes = [
  { key: '', label: '全部工具' },
  { key: 'hot', label: '热门工具' },
  { key: 'saved', label: '我的收藏' },
];

export default function ToolsPage({ categories }: { categories: Category[] }) {
  const [params, setParams] = useSearchParams();
  const query = params.get('search') ?? params.get('keyword') ?? '';
  const category = params.get('category') ?? '';
  const scope = scopes.find(item => item.key === params.get('filter')) ?? scopes[0];
  const { tools, loading, failed, retry } = useToolList(query.trim(), category, scope.key === 'hot');
  const { ids, temporary } = useFavorites();
  const saved = scope.key === 'saved';
  const visible = saved ? tools.filter(tool => ids.has(tool.id)) : tools;
  const current = categories.find(cat => [cat.name, cat.slug, cat.id].includes(category));

  function update(key: string, value: string) {
    const next = new URLSearchParams(params);
    next.delete('keyword');
    if (query) next.set('search', query);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next, { replace: key === 'search' });
  }

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex flex-wrap items-center gap-2">
        {scopes.map(item => (
          <button key={item.key} aria-pressed={scope.key === item.key}
            onClick={() => update('filter', item.key)}
            className="rounded-full px-4 py-2 text-sm font-medium bg-[var(--bg-card)] aria-pressed:bg-indigo-600 aria-pressed:text-white">
            {item.label}
          </button>
        ))}
      </div>
      <div className="flex flex-wrap gap-3">
        <div className="relative flex-1 min-w-[12rem] max-w-xl">
          <Search size={17} className="absolute left-3 top-3 text-[var(--text-secondary)]" />
          <input aria-label="筛选工具" value={query} onChange={e => update('search', e.target.value)}
            placeholder="搜索名称、描述或标签，可输入多个词"
            className="w-full h-10 pl-10 pr-10 rounded-xl text-sm bg-[var(--bg-card)] border border-[var(--border-color)]" />
          {query && <button aria-label="清除搜索" onClick={() => update('search', '')}
            className="absolute right-0 top-0 p-3"><X size={16} /></button>}
        </div>
        <select aria-label="工具分类" value={current?.id ?? category}
          onChange={e => update('category', e.target.value)}
          className="rounded-xl text-sm px-3 h-10 bg-[var(--bg-card)] border border-[var(--border-color)]">
          <option value="">全部分类</option>
          {category && !current && <option value={category}>未知分类</option>}
          {categories.map(cat => <option key={cat.id} value={cat.id}>{cat.name}</option>)}
        </select>
        {(category || query) && <button className="text-sm underline" onClick={() =>
          setParams(scope.key ? { filter: scope.key } : {})}>重置筛选</button>}
      </div>
      {failed ? (
        <div role="alert">加载失败，请检查网络连接。 <button className="underline" onClick={retry}>重新加载</button></div>
      ) : (
        <>
          <h1 aria-live="polite" className="text-lg font-bold">
            {scope.label} · {loading ? '搜索中…' : `${visible.length} 款`}
          </h1>
          {saved && <p className="text-sm text-[var(--text-secondary)]" role="status">
            {temporary ? '无法写入浏览器存储，本次更改仅在当前页面有效。' : '收藏仅保存在当前浏览器中。'}
          </p>}
          <ToolGrid tools={visible} loading={loading} emptyText={saved && !ids.size
            ? '点击工具旁的书签图标，即可在这里找到它。'
            : '没有匹配的工具，试试更短的关键词或切换分类。'} />
        </>
      )}
    </div>
  );
}
