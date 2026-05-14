import { Tool } from '../types';
import ToolCard from './ToolCard';

interface ToolGridProps {
  tools: Tool[];
  loading?: boolean;
  title?: string;
  emptyText?: string;
}

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
      {[...Array(12)].map((_, i) => (
        <div
          key={i}
          className="flex items-center gap-4 p-4 rounded-xl bg-[var(--bg-card)]"
        >
          <div className="w-12 h-12 rounded-xl bg-gray-200 dark:bg-gray-700 animate-pulse flex-shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-5 w-24 rounded bg-gray-200 dark:bg-gray-700 animate-pulse" />
            <div className="h-4 w-full rounded bg-gray-100 dark:bg-gray-800 animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function ToolGrid({ tools, loading, title, emptyText = '暂无数据' }: ToolGridProps) {
  if (loading) return <SkeletonGrid />;

  if (!tools.length) {
    return (
      <div className="text-center py-20">
        <p className="text-[var(--text-tertiary)] text-base">{emptyText}</p>
      </div>
    );
  }

  return (
    <div>
      {title && (
        <h2 className="text-lg font-bold text-[var(--text-primary)] mb-4">{title}</h2>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-4">
        {tools.map((tool, i) => (
          <div key={tool.id || `${tool.name}-${i}`} style={{ animationDelay: `${i * 30}ms` }}>
            <ToolCard tool={tool} />
          </div>
        ))}
      </div>
    </div>
  );
}
