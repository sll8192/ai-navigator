import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { Search } from 'lucide-react';
import { useAllTools, useToolSearch } from '../hooks/useData';
import ToolGrid from '../components/ToolGrid';
import { Category, Tool } from '../types';
import { fetchHomeData } from '../services/api';

interface ToolsPageProps {
  categories?: Category[];
}

export default function ToolsPage({ categories: propCategories }: ToolsPageProps) {
  const [searchParams, setSearchParams] = useSearchParams();
  const { tools: allTools, loading: loadingAll } = useAllTools();
  const { results, searching, search } = useToolSearch();
  const [categories, setCategories] = useState<Category[]>(propCategories || []);

  const searchQuery = searchParams.get('search') || '';
  const categoryFilter = searchParams.get('filter');

  useEffect(() => {
    if (propCategories?.length) return;
    fetchHomeData().then((res: any) => {
      if (res.success) setCategories(res.data.categories || []);
    });
  }, [propCategories]);

  useEffect(() => {
    if (searchQuery) {
      search(searchQuery);
    }
  }, [searchQuery, search]);

  let displayTools: Tool[] = [];
  let title = '全部工具';
  let loading = loadingAll;

  if (searchQuery) {
    displayTools = results;
    title = `搜索"${searchQuery}"的结果（${results.length}）`;
    loading = searching;
  } else if (categoryFilter === 'hot') {
    displayTools = allTools.filter((t: Tool) => t.tags?.includes('hot') || t.tags?.includes('热门'));
    title = '热门工具';
  } else {
    displayTools = allTools;
    title = `全部工具（${allTools.length}）`;
  }

  const handleSearch = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const q = formData.get('q') as string;
    if (q?.trim()) {
      setSearchParams({ search: q.trim() });
    } else {
      setSearchParams({});
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <form onSubmit={handleSearch} className="flex items-center gap-3">
        <div className="relative flex-1 max-w-md">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--text-tertiary)]" />
          <input
            name="q"
            type="text"
            defaultValue={searchQuery}
            placeholder="搜索工具名称或描述..."
            className="w-full h-9 pl-9 pr-4 rounded-full text-sm
              bg-[var(--bg-card)] border border-[var(--border-color)]
              text-[var(--text-primary)] placeholder:text-[var(--text-tertiary)]
              focus:outline-none focus:ring-2 focus:ring-[var(--color-primary)]/30 focus:border-[var(--color-primary)]
              transition-all"
          />
        </div>
        {searchQuery && (
          <button
            onClick={() => setSearchParams({})}
            className="text-xs text-[var(--color-primary)] hover:underline"
          >
            清除搜索
          </button>
        )}
      </form>

      <ToolGrid tools={displayTools} loading={loading} title={title} />
    </div>
  );
}
