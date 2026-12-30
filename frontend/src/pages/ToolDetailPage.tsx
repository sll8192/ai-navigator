import { CompareButton } from '../components/Comparison';
import FavoriteButton from '../components/FavoriteButton';
import { useParams, useNavigate } from 'react-router';
import {
  ExternalLink, ArrowLeft, Globe, Tag, FolderOpen,
  Share2, Loader2
} from 'lucide-react';
import { useToolDetail } from '../hooks/useData';
import ToolGrid from '../components/ToolGrid';
import { Tool, Category } from '../types';

function getInitial(name: string) {
  return name.charAt(0).toUpperCase();
}

function getToolColor(name: string) {
  const colors = [
    'bg-indigo-100 text-indigo-600 dark:bg-indigo-900/40 dark:text-indigo-300',
    'bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300',
    'bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-300',
    'bg-purple-100 text-purple-600 dark:bg-purple-900/40 dark:text-purple-300',
    'bg-orange-100 text-orange-600 dark:bg-orange-900/40 dark:text-orange-300',
    'bg-pink-100 text-pink-600 dark:bg-pink-900/40 dark:text-pink-300',
    'bg-cyan-100 text-cyan-600 dark:bg-cyan-900/40 dark:text-cyan-300',
    'bg-rose-100 text-rose-600 dark:bg-rose-900/40 dark:text-rose-300',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

export default function ToolDetailPage({ categories }: { categories: Category[] }) {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { data: tool, loading, error } = useToolDetail(id || '');
  const sameCategoryTools = categories
    .find(cat => (cat.slug || cat.name) === tool?.category_slug)
    ?.tools.filter(item => item.id !== tool?.id).slice(0, 8) ?? [];

  if (loading) {
    return (
      <div className="flex items-center justify-center py-32">
        <Loader2 size={32} className="animate-spin text-[var(--color-primary)]" />
      </div>
    );
  }

  if (error || !tool) {
    return (
      <div className="text-center py-32">
        <p className="text-lg text-[var(--text-secondary)] mb-4">{error || '工具不存在'}</p>
        <button
          onClick={() => navigate('/')}
          className="px-4 py-2 rounded-lg bg-[var(--color-primary)] text-white text-sm hover:opacity-90 transition-opacity"
        >
          返回首页
        </button>
      </div>
    );
  }

  const hasRealUrl = tool.url && !tool.url.includes('ai-bot.cn');

  return (
    <div className="animate-fade-in max-w-4xl mx-auto">
      {/* Back button */}
      <button
        onClick={() => navigate(-1)}
        className="flex items-center gap-2 text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors mb-6 text-base"
      >
        <ArrowLeft size={20} />
        <span>返回</span>
      </button>

      {/* Main Card */}
      <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-color)] shadow-[var(--shadow-md)] overflow-hidden">
        {/* Header with gradient */}
        <div className="px-5 py-7 sm:px-8 sm:py-10" style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 100%)' }}>
          <div className="flex items-start gap-6">
            {/* Logo */}
            <div className={`w-20 h-20 rounded-2xl flex items-center justify-center flex-shrink-0
              bg-white/20 backdrop-blur-sm`}
            >
              {tool.image ? (
                <img
                  src={tool.image}
                  alt={tool.name}
                  className="w-full h-full rounded-2xl object-cover"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    if (target.nextElementSibling) (target.nextElementSibling as HTMLElement).style.display = 'flex';
                  }}
                />
              ) : null}
              <span className={`text-3xl font-bold text-white ${tool.image ? 'hidden' : ''}`}>
                {getInitial(tool.name)}
              </span>
            </div>

            <div className="flex-1 min-w-0">
              <h1 className="text-2xl sm:text-3xl break-words font-bold text-white mb-2">{tool.name}</h1>
              {tool.category && (
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white/90 text-sm">
                  <FolderOpen size={14} />
                  {tool.category}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-8">
          <div className="flex items-center gap-1 mb-4">
            <CompareButton tool={tool} />
            <FavoriteButton tool={tool} />
            <button className="text-sm hover:underline" onClick={() => navigate('/tools?filter=saved')}>我的收藏</button>
          </div>
          {/* Description */}
          <div className="mb-8">
            <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-3">简介</h2>
            <p className="text-base leading-relaxed text-[var(--text-secondary)]">
              {tool.full_description || tool.description}
            </p>
          </div>

          {/* Tags */}
          {tool.tags && tool.tags.length > 0 && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-3">标签</h2>
              <div className="flex flex-wrap gap-2">
                {tool.tags.map((tag, i) => (
                  <button
                    onClick={() => navigate(`/tools?search=${encodeURIComponent(tag)}`)}
                    key={i}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--color-primary-bg)] text-[var(--color-primary)] text-sm font-medium"
                  >
                    <Tag size={13} />
                    {tag}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Official Website */}
          {hasRealUrl && (
            <div className="mb-8">
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-3">官方网站</h2>
              <a
                href={tool.url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl
                  bg-[var(--color-primary)] text-white font-medium text-base
                  hover:opacity-90 hover:shadow-lg hover:-translate-y-0.5
                  transition-all duration-200"
              >
                <Globe size={18} />
                访问官网
                <ExternalLink size={15} />
              </a>
            </div>
          )}
        </div>
      </div>

      {/* Related Tools */}
      {sameCategoryTools.length > 0 && (
        <div className="mt-8">
          <ToolGrid tools={sameCategoryTools} title={`${tool.category}中的其他工具`} />
        </div>
      )}
    </div>
  );
}
