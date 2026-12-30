import { useState } from 'react';
import { useNavigate, useLocation } from 'react-router';
import {
  PenLine, Image, Video, Briefcase, MessageCircle, Bot, Code,
  Layers, Palette, Music, Search, GraduationCap, Brain,
  BarChart3, ShieldCheck, Terminal, Wallet, ChevronDown,
  Sparkles, Github, Newspaper, Home, Star, Bookmark, Radar, Calculator
} from 'lucide-react';
import { Category } from '../types';

const ICON_MAP: Record<string, React.ReactNode> = {
  PenLine: <PenLine size={18} />,
  Image: <Image size={18} />,
  Video: <Video size={18} />,
  Briefcase: <Briefcase size={18} />,
  MessageCircle: <MessageCircle size={18} />,
  Bot: <Bot size={18} />,
  Code: <Code size={18} />,
  Layers: <Layers size={18} />,
  Palette: <Palette size={18} />,
  Music: <Music size={18} />,
  Search: <Search size={18} />,
  GraduationCap: <GraduationCap size={18} />,
  Brain: <Brain size={18} />,
  BarChart3: <BarChart3 size={18} />,
  ShieldCheck: <ShieldCheck size={18} />,
  Terminal: <Terminal size={18} />,
  Wallet: <Wallet size={18} />,
};

interface SidebarProps {
  categories: Category[];
  loading?: boolean;
}

const quickNav = [
  { icon: <Home size={18} />, label: '首页', path: '/' },
  { icon: <Layers size={18} />, label: '全部工具', path: '/tools' },
  { icon: <Bookmark size={18} />, label: '我的收藏', path: '/tools?filter=saved' },
  { icon: <Star size={18} />, label: '热门工具', path: '/tools?filter=hot' },
  { icon: <Github size={18} />, label: 'GitHub 热门', path: '/github' },
  { icon: <Newspaper size={18} />, label: 'AI 快讯', path: '/news' },
];

export default function Sidebar({ categories, loading }: SidebarProps) {
  const [expandedCats, setExpandedCats] = useState<Set<string>>(new Set());
  const navigate = useNavigate();
  const location = useLocation();

  const toggleCat = (name: string) => {
    setExpandedCats(prev => {
      const next = new Set(prev);
      if (next.has(name)) next.delete(name);
      else next.add(name);
      return next;
    });
  };

  const isActive = (slug: string) => {
    const params = new URLSearchParams(location.search);
    const catParam = params.get('category');
    return catParam === slug || (location.pathname === '/' && catParam === slug);
  };

  const isNavActive = (path: string) => {
    if (path === '/') return location.pathname === '/' && !location.search;
    if (path.startsWith('/tools')) {
      const scope = new URLSearchParams(location.search).get('filter');
      return location.pathname === '/tools' && path === (scope ? `/tools?filter=${scope}` : '/tools');
    }
    return location.pathname === path;
  };

  const handleCategoryClick = (slug: string) => {
    navigate(`/?category=${encodeURIComponent(slug)}`);
  };

  if (loading) {
    return (
      <aside className="sidebar">
        <div className="p-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="flex items-center gap-3 px-4 py-3">
              <div className="w-5 h-5 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
              <div className="h-5 w-28 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
            </div>
          ))}
        </div>
      </aside>
    );
  }

  return (
    <aside className="sidebar">
      {/* Quick Nav */}
      <div className="border-b border-[var(--border-color)]">
        {quickNav.map(item => {
          const active = isNavActive(item.path);
          return (
            <button
              key={item.path}
              onClick={() => navigate(item.path)}
              className={`w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors duration-150
                ${active
                  ? 'bg-[var(--bg-active)] text-[var(--color-primary)] border-r-2 border-[var(--color-primary)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                }`}
            >
              <span className="opacity-70">{item.icon}</span>
              <span>{item.label}</span>
            </button>
          );
        })}

        {/* AI 推荐入口 */}
        <button
          onClick={() => {
            window.dispatchEvent(new CustomEvent('open-ai-recommend'));
          }}
          className="w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors duration-150
            text-[var(--color-primary)] hover:bg-indigo-50 dark:hover:bg-indigo-900/10
            border-b-0"
        >
          <span><Sparkles size={18} /></span>
          <span>AI 语义推荐</span>
          <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 font-semibold">
            NEW
          </span>
        </button>

        {/* 反向解析入口 */}
        <button
          onClick={() => {
            window.dispatchEvent(new CustomEvent('open-reverse-engineer'));
          }}
          className="w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors duration-150
            text-[var(--text-secondary)] hover:bg-orange-50 dark:hover:bg-orange-900/10 hover:text-orange-600 dark:hover:text-orange-400
            border-b-0"
        >
          <span><Radar size={18} /></span>
          <span>反向解析</span>
          <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-orange-100 dark:bg-orange-900/30 text-orange-600 dark:text-orange-400 font-semibold">
            NEW
          </span>
        </button>

        {/* 成本评估入口 */}
        <button
          onClick={() => {
            window.dispatchEvent(new CustomEvent('open-cost-evaluation'));
          }}
          className="w-full flex items-center gap-3 px-5 py-3 text-sm font-medium transition-colors duration-150
            text-[var(--text-secondary)] hover:bg-violet-50 dark:hover:bg-violet-900/10 hover:text-violet-600 dark:hover:text-violet-400
            border-b-0"
        >
          <span><Calculator size={18} /></span>
          <span>成本评估</span>
          <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-violet-100 dark:bg-violet-900/30 text-violet-600 dark:text-violet-400 font-semibold">
            NEW
          </span>
        </button>
      </div>

      {/* Category List */}
      <div className="py-3">
        <div className="flex items-center gap-2 px-5 py-2 text-xs font-semibold text-[var(--text-tertiary)] uppercase tracking-wider">
          <Sparkles size={13} />
          <span>工具分类</span>
        </div>

        {categories.map(cat => {
          const active = isActive(cat.slug || cat.name);

          return (
            <div key={cat.id || cat.name}>
              <button
                onClick={() => handleCategoryClick(cat.slug || cat.name)}
                className={`w-full flex items-center justify-between px-5 py-3 text-sm transition-colors duration-150 group
                  ${active
                    ? 'bg-[var(--bg-active)] text-[var(--color-primary)] font-semibold border-r-2 border-[var(--color-primary)]'
                    : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                  }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="opacity-60 flex-shrink-0">{ICON_MAP[cat.icon || ''] || <Sparkles size={18} />}</span>
                  <span className="truncate">{cat.name}</span>
                </div>
                <span className="text-xs text-[var(--text-tertiary)] bg-[var(--border-light)] rounded-full px-2 py-0.5 flex-shrink-0">
                  {cat.count || cat.tools?.length || 0}
                </span>
              </button>
            </div>
          );
        })}
      </div>
    </aside>
  );
}
