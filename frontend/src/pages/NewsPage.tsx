import { ExternalLink, Calendar } from 'lucide-react';
import { useAINews } from '../hooks/useData';
import { AINews } from '../types';

export default function NewsPage() {
  const { data: news, loading, error } = useAINews();

  if (error) {
    return (
      <div className="text-center py-20">
        <p className="text-base text-[var(--text-tertiary)]">加载失败: {error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex items-center gap-3 mb-2">
        <span className="text-xl">📰</span>
        <h1 className="text-xl font-bold text-[var(--text-primary)]">每日 AI 快讯</h1>
        <span className="text-sm text-[var(--text-tertiary)] bg-[var(--border-light)] px-3 py-1 rounded-full">
          {news.length} 条
        </span>
        <span className="text-xs text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-0.5 rounded-full">
          实时数据
        </span>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(8)].map((_, i) => (
            <div key={i} className="h-20 rounded-xl bg-gray-200 dark:bg-gray-700 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-3">
          {news.map((item: AINews, i: number) => (
            <a
              key={i}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-start gap-4 p-4 rounded-xl
                bg-[var(--bg-card)] border border-[var(--border-light)]
                hover:shadow-[var(--shadow-md)] hover:border-[var(--border-color)]
                transition-all duration-200 group"
            >
              <div className="w-2 h-2 rounded-full bg-[var(--color-primary)] mt-2.5 flex-shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-base text-[var(--text-primary)] group-hover:text-[var(--color-primary)] line-clamp-2 leading-relaxed transition-colors">
                  {item.title}
                </p>
                <div className="flex items-center gap-3 mt-2">
                  {item.source && (
                    <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium">
                      {item.source}
                    </span>
                  )}
                  {item.date && (
                    <span className="text-sm text-[var(--text-tertiary)] flex items-center gap-1.5">
                      <Calendar size={13} /> {item.date}
                    </span>
                  )}
                  <ExternalLink size={13} className="text-[var(--text-tertiary)] opacity-0 group-hover:opacity-100" />
                </div>
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
