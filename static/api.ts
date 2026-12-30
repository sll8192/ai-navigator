import raw from '../snapshot';
import type { Category, Tool, HomeData, ApiResponse } from '../types';

export const categories: Category[] = raw.categories;
const tools: Tool[] = categories.flatMap(cat => cat.tools.map(t => ({
  ...t, category: cat.name, category_name: cat.name, category_slug: cat.slug || cat.name
})));
const byId = new Map(tools.map(t => [t.id, t]));
const aliases: Record<string, string> = raw.aliases;
const hot = raw.hotIds.map(id => byId.get(id)!);
const fold = (s: string) => s.normalize('NFKC').toLowerCase().trim();
const index = new Map(tools.map(t => [t.id, fold([t.name, t.category, t.description,
  t.full_description, ...(t.tags ?? [])].join(' '))]));
const ok = async <T>(data: T): Promise<ApiResponse<T>> => ({success:true, data});
export const fetchHotTools = () => ok(hot);
export const fetchGithubTrending = () => ok(raw.github);
export const fetchAINews = () => ok(raw.news);
export const fetchHomeData = () => ok<HomeData>({
  categories, hot_tools:hot, ai_news:raw.news, github_trending:raw.github,
  stats:{total_tools:tools.length,total_categories:categories.length,total_news:raw.news.length,total_github:raw.github.length}
});
export async function fetchToolDetail(id: string) {
  const tool = byId.get(id) ?? byId.get(aliases[id]);
  if (!tool) throw new Error('工具不存在');
  return ok(tool);
}
export function fetchTools(query: string, category: string, trending: boolean, signal: AbortSignal) {
  const match = categories.find(cat => [cat.id,cat.slug,cat.name].includes(category));
  const words = fold(query).split(/\s+/);
  return ok((trending ? hot : tools).filter(t => !signal.aborted &&
    (!category || match?.name === t.category) && words.every(w => index.get(t.id)!.includes(w))));
}
