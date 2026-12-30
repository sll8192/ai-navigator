import { createContext, useContext, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';
import { Columns2, Link2, X } from 'lucide-react';
import type { Category, Tool } from '../types';
import FavoriteButton from './FavoriteButton';

const limit = 3;
const Selection = createContext<{
  tools: Tool[];
  select: (tools: Tool[]) => void;
} | null>(null);

function useSelection() {
  const state = useContext(Selection);
  if (!state) throw new Error('ComparisonProvider missing');
  return state;
}

export function ComparisonProvider({ children }: { children: ReactNode }) {
  const [tools, select] = useState<Tool[]>([]);
  const { pathname } = useLocation();
  const showTray = tools.length > 0 && pathname !== '/compare';
  return (
    <Selection.Provider value={{ tools, select }}>
      {children}
      {showTray && (
        <aside aria-label="待对比工具" className="compare-tray">
          <div className="flex gap-2 overflow-x-auto min-w-0">
            {tools.map(tool => (
              <button key={tool.id} onClick={() => select(tools.filter(t => t.id !== tool.id))}
                aria-label={'移除' + tool.name}
                className="inline-flex items-center gap-1 shrink-0 rounded-lg bg-[var(--bg-active)] px-3 py-2">
                <span className="max-w-32 truncate">{tool.name}</span><X size={14} />
              </button>
            ))}
          </div>
          <button className="shrink-0 text-[var(--text-secondary)]" onClick={() => select([])}>清空</button>
          {tools.length < 2 ? <Link to="/tools" className="shrink-0 underline">再选一款</Link> : (
            <Link className="shrink-0 rounded-lg bg-indigo-600 text-white px-3 py-2"
              to={'/compare?ids=' + tools.map(t => encodeURIComponent(t.id)).join(',')}>
              对比（{tools.length}）
            </Link>
          )}
        </aside>
      )}
    </Selection.Provider>
  );
}

export function CompareButton({ tool }: { tool: Tool }) {
  const { tools, select } = useSelection();
  const selected = tools.some(t => t.id === tool.id);
  const full = tools.length >= limit && !selected;
  const label = full ? '最多对比三款，请先移除一款' : (selected ? '移出对比' : '加入对比') + tool.name;
  return (
    <button type="button" className="tool-action disabled:opacity-35" disabled={full}
      aria-label={label} title={label} aria-pressed={selected}
      onClick={() => select(selected ? tools.filter(t => t.id !== tool.id) : [...tools, tool])}>
      <Columns2 size={17} aria-hidden />
    </button>
  );
}

interface CompareProps {
  categories: Category[];
  loading: boolean;
  error: string | null;
}

export function ComparePage({ categories, loading, error }: CompareProps) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { select } = useSelection();
  const [notice, setNotice] = useState('');
  const ids = [...new Set((params.get('ids') || '').split(',').filter(Boolean))].slice(0, limit);
  const tools = ids.flatMap(id => {
    for (const cat of categories) {
      const tool = cat.tools.find(t => t.id === id);
      if (tool) return [{ ...tool, category_name: cat.name }];
    }
    return [];
  });

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setNotice('已复制对比链接');
    } catch {
      setNotice('请复制浏览器地址栏中的链接');
    }
  }

  if (loading) return <p role="status">正在加载对比…</p>;
  if (error || tools.length < 2) {
    return <p role="alert">{error ? '工具目录加载失败。' : '对比需要至少两款有效工具。'}
      <Link className="underline" to="/tools">返回工具库</Link></p>;
  }

  return (
    <section className="space-y-5">
      <div className="flex items-center gap-4 flex-wrap">
        <h1 className="text-xl font-bold mr-auto">工具对比</h1>
        <button onClick={() => { select(tools); navigate('/tools'); }} className="text-sm underline">
          重新选择
        </button>
        <button onClick={copyLink} className="inline-flex items-center gap-2 rounded-lg bg-indigo-600 px-3 py-2 text-sm text-white">
          <Link2 size={16} />复制链接
        </button>
      </div>
      <p role="status" className="text-sm text-[var(--text-secondary)]">
        {notice || (tools.length < ids.length ? '部分工具已下架，仅展示仍可用的工具。' : '点击名称查看详情，窄屏可左右滑动表格。')}
      </p>
      {/* Each row stays aligned across tools, including on narrow screens. */}
      <div className="overflow-auto rounded-2xl border border-[var(--border-color)]" tabIndex={0}>
        <table className="comparison">
          <caption className="sr-only">所选工具的功能与适用场景</caption>
          <thead><tr><th scope="col">工具</th>{tools.map(t => (
            <th scope="col" key={t.id}>
              <div className="flex items-center justify-between gap-2">
                <Link className="hover:underline" to={'/tool/' + encodeURIComponent(t.id)}>{t.name}</Link>
                <FavoriteButton tool={t} />
              </div>
            </th>
          ))}</tr></thead>
          <tbody>
            <tr><th scope="row">分类</th>{tools.map(t => <td key={t.id}>{t.category_name}</td>)}</tr>
            <tr><th scope="row">标签</th>{tools.map(t => <td key={t.id}>{t.tags?.join(' · ') || '暂无标签'}</td>)}</tr>
            <tr><th scope="row">功能</th>{tools.map(t => <td key={t.id}>{t.full_description || t.description}</td>)}</tr>
            <tr><th scope="row">官网</th>{tools.map(t => (
              <td key={t.id}>{/^https?:\/\//.test(t.url) && !t.url.includes('ai-bot.cn')
                ? <a className="underline" href={t.url} target="_blank" rel="noopener noreferrer">访问官网</a>
                : '暂无直达链接'}</td>
            ))}</tr>
          </tbody>
        </table>
      </div>
    </section>
  );
}
