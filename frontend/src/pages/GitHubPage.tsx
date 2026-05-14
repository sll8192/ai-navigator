import { Github, Star, ExternalLink, GitFork } from 'lucide-react';
import { useGithubTrending } from '../hooks/useData';
import { GitHubRepo } from '../types';

export default function GitHubPage() {
  const { data: repos, loading, error } = useGithubTrending();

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
        <Github size={22} className="text-[var(--text-primary)]" />
        <h1 className="text-xl font-bold text-[var(--text-primary)]">GitHub 热门项目</h1>
        <span className="text-sm text-[var(--text-tertiary)] bg-[var(--border-light)] px-3 py-1 rounded-full">
          {repos.length} 个项目
        </span>
        <span className="text-xs text-emerald-500 bg-emerald-50 dark:bg-emerald-900/20 px-2.5 py-0.5 rounded-full">
          实时数据
        </span>
      </div>

      {loading ? (
        <div className="space-y-4">
          {[...Array(6)].map((_, i) => (
            <div key={i} className="h-32 rounded-xl bg-gray-200 dark:bg-gray-700 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="space-y-4">
          {repos.map((repo: GitHubRepo, i: number) => (
            <a
              key={i}
              href={repo.url}
              target="_blank"
              rel="noopener noreferrer"
              className="block p-5 rounded-xl
                bg-[var(--bg-card)] border border-[var(--border-light)]
                hover:shadow-[var(--shadow-md)] hover:border-[var(--border-color)]
                transition-all duration-200 group"
            >
              <div className="flex items-start justify-between">
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-[var(--text-tertiary)]">#{i + 1}</span>
                    <span className="text-base font-bold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
                      {repo.full_name || repo.name}
                    </span>
                    <ExternalLink size={14} className="text-[var(--text-tertiary)] opacity-0 group-hover:opacity-100" />
                  </div>

                  {/* AI 中文摘要 */}
                  {repo.summary && (
                    <p className="text-sm text-[var(--text-secondary)] mt-2.5 line-clamp-2 leading-relaxed">
                      {repo.summary}
                    </p>
                  )}

                  {/* 原始描述（如有摘要则淡化显示） */}
                  {repo.description && !repo.summary && (
                    <p className="text-sm text-[var(--text-secondary)] mt-2 line-clamp-2">{repo.description}</p>
                  )}
                </div>
                {repo.language && (
                  <span className="ml-4 text-sm px-3 py-1 rounded-full bg-[var(--color-primary-bg)] text-[var(--color-primary)] flex-shrink-0">
                    {repo.language}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-5 mt-3">
                <span className="text-sm text-[var(--text-tertiary)] flex items-center gap-1.5">
                  <Star size={14} className="text-amber-400" /> {repo.stars}
                </span>
                {repo.forks && (
                  <span className="text-sm text-[var(--text-tertiary)] flex items-center gap-1.5">
                    <GitFork size={14} /> {repo.forks}
                  </span>
                )}
                {(repo.today_stars || repo.todayStars) && (
                  <span className="text-sm text-emerald-500 flex items-center gap-1.5 font-medium">
                    +{repo.today_stars || repo.todayStars} today
                  </span>
                )}
              </div>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
