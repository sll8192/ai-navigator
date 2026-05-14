import { useEffect, useState, useRef } from 'react';
import { useSearchParams, useNavigate } from 'react-router';
import {
  Newspaper, Github, TrendingUp, Sparkles, ArrowRight,
  ExternalLink, Star, ChevronRight, Send, Loader2, Zap,
  Lightbulb, Workflow, Settings
} from 'lucide-react';
import { useHomeData } from '../hooks/useData';
import ToolGrid from '../components/ToolGrid';
import AIRecommendModal from '../components/AIRecommendModal';
import ModelConfigModal from '../components/ModelConfigModal';
import { Category, Tool, GitHubRepo, AINews, AIRecommendResult, RecommendedTool, LLMConfig } from '../types';
import { aiRecommend, getLLMConfig } from '../services/api';

const SESSION_ID = 'navigator_session';

const featureCards = [
  { label: '每日快讯', icon: <Newspaper size={22} />, bg: 'bg-blue-50 dark:bg-blue-900/20', iconColor: 'text-blue-500', path: '/news' },
  { label: 'GitHub 热门', icon: <Github size={22} />, bg: 'bg-emerald-50 dark:bg-emerald-900/20', iconColor: 'text-emerald-500', path: '/github' },
  { label: '热门工具', icon: <TrendingUp size={22} />, bg: 'bg-purple-50 dark:bg-purple-900/20', iconColor: 'text-purple-500', path: '/tools?filter=hot' },
  { label: '全部工具', icon: <Sparkles size={22} />, bg: 'bg-orange-50 dark:bg-orange-900/20', iconColor: 'text-orange-500', path: '/tools' },
];

const QUICK_QUERIES = [
  '做背古诗 App 用什么工具？',
  '自动生成视频的 AI',
  'AI 写论文工具推荐',
  '小程序商城 AI 方案',
];

export default function HomePage() {
  const { data, loading } = useHomeData();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const categoryParam = searchParams.get('category');

  // AI 推荐状态
  const [aiModalOpen, setAiModalOpen] = useState(false);
  const [configModalOpen, setConfigModalOpen] = useState(false);
  const [hasLlmKey, setHasLlmKey] = useState(false);
  const [llmModel, setLlmModel] = useState('');
  const [bannerQuery, setBannerQuery] = useState('');
  const [bannerLoading, setBannerLoading] = useState(false);
  const [bannerError, setBannerError] = useState('');
  const [bannerResult, setBannerResult] = useState<AIRecommendResult | null>(null);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  // 检查 LLM 配置
  useEffect(() => {
    getLLMConfig(SESSION_ID).then(res => {
      if (res.success && res.data) {
        setHasLlmKey(res.data.has_key || false);
        setLlmModel(res.data.model || '');
      }
    });
    // 监听自定义事件（来自 Sidebar）
    const handler = () => setAiModalOpen(true);
    window.addEventListener('open-ai-recommend', handler);
    return () => window.removeEventListener('open-ai-recommend', handler);
  }, []);

  useEffect(() => {
    if (categoryParam) setSelectedCategory(categoryParam);
  }, [categoryParam]);

  const categories: Category[] = data?.categories || [];
  const hotTools: Tool[] = data?.hot_tools || [];
  const githubTrending: GitHubRepo[] = data?.github_trending || [];
  const aiNews: AINews[] = data?.ai_news || [];
  const stats = data?.stats || { total_tools: 0, total_categories: 0, total_news: 0, total_github: 0 };

  const activeCategory = categories.find(c => c.slug === selectedCategory || c.name === selectedCategory);
  const displayTools = activeCategory ? activeCategory.tools : hotTools;

  const handleCategoryClick = (slug: string) => {
    if (selectedCategory === slug) {
      setSelectedCategory(null);
      navigate('/');
    } else {
      setSelectedCategory(slug);
      navigate(`/?category=${encodeURIComponent(slug)}`);
    }
  };

  const refreshLlmState = () => {
    getLLMConfig(SESSION_ID).then(res => {
      if (res.success && res.data) {
        setHasLlmKey(res.data.has_key || false);
        setLlmModel(res.data.model || '');
      }
    });
  };

  const handleBannerSubmit = async () => {
    if (!bannerQuery.trim() || bannerLoading) return;
    if (!hasLlmKey) {
      setConfigModalOpen(true);
      return;
    }
    setBannerLoading(true);
    setBannerError('');
    setBannerResult(null);
    try {
      const res = await aiRecommend(bannerQuery.trim(), SESSION_ID);
      if (res.success && res.data) {
        setBannerResult(res.data);
      } else {
        if ((res as any).need_config) {
          setBannerError('__NEED_CONFIG__');
          setHasLlmKey(false);
        } else {
          setBannerError(res.message || '推荐失败');
        }
      }
    } catch {
      setBannerError('网络错误，请稍后重试');
    } finally {
      setBannerLoading(false);
    }
  };

  const handleBannerKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') handleBannerSubmit();
  };

  const handleToolClick = (tool: RecommendedTool) => {
    if (tool.tool_id) {
      navigate(`/tool/${tool.tool_id}`);
    } else if (tool.url) {
      window.open(tool.url, '_blank');
    }
  };

  // 配置保存成功后刷新状态
  const handleConfigSaved = () => {
    setConfigModalOpen(false);
    refreshLlmState();
  };

  // 配置弹窗关闭时也刷新状态（用户可能取消了但之前已经保存过）
  const handleConfigClose = () => {
    setConfigModalOpen(false);
    refreshLlmState();
  };

  if (loading) {
    return (
      <div className="animate-pulse space-y-8">
        <div className="h-64 rounded-2xl bg-gray-200 dark:bg-gray-700" />
        <div className="grid grid-cols-4 gap-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="h-24 rounded-xl bg-gray-200 dark:bg-gray-700" />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-fade-in">
      {/* Hero Banner - AI 推荐入口（最显眼位置） */}
      <div
        className="rounded-2xl p-8 text-white relative overflow-hidden"
        style={{ background: 'linear-gradient(135deg, #4f46e5 0%, #7c3aed 40%, #a855f7 100%)' }}
      >
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'radial-gradient(circle at 20% 80%, white 1px, transparent 1px), radial-gradient(circle at 80% 20%, white 1px, transparent 1px)',
            backgroundSize: '30px 30px'
          }}
        />
        <div className="relative">
          {/* 标题 */}
          <div className="text-center mb-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-xs font-medium mb-4">
              <Zap size={12} /> AI 语义推荐
              {hasLlmKey && llmModel && (
                <>
                  <span className="text-white/70">|</span>
                  <span className="text-white/80">{llmModel}</span>
                </>
              )}
            </div>
            <h1 className="text-2xl lg:text-3xl font-bold mb-2">发现最好的 AI 工具</h1>
            <p className="text-base text-white/70">
              已收录 <strong className="text-white">{stats.total_tools}</strong> 款工具，
              覆盖 <strong className="text-white">{stats.total_categories}</strong> 个分类
              &mdash; 说出你的需求，AI 帮你找
            </p>
          </div>

          {/* AI 推荐输入框 */}
          <div className="max-w-xl mx-auto">
            <div className="relative group">
              <input
                ref={bannerInputRef}
                type="text"
                value={bannerQuery}
                onChange={e => setBannerQuery(e.target.value)}
                onKeyDown={handleBannerKeyDown}
                onClick={() => {
                  if (!hasLlmKey) setConfigModalOpen(true);
                }}
                placeholder="描述你的需求，如：我要做一个给初中生背古诗的 App..."
                className="w-full h-12 pl-5 pr-14 rounded-2xl text-base
                  bg-white/95 dark:bg-[#2a2a3e]/95 text-gray-900 dark:text-white
                  placeholder:text-gray-400
                  focus:outline-none focus:ring-4 focus:ring-white/30
                  shadow-lg shadow-purple-900/20
                  transition-all duration-200"
              />
              <button
                onClick={handleBannerSubmit}
                disabled={bannerLoading || !bannerQuery.trim()}
                className="absolute right-2 top-1/2 -translate-y-1/2 w-9 h-9 rounded-xl
                  bg-gradient-to-r from-indigo-500 to-purple-500 text-white
                  flex items-center justify-center
                  hover:from-indigo-600 hover:to-purple-600
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-all duration-200 shadow-sm"
              >
                {bannerLoading ? <Loader2 size={18} className="animate-spin" /> : <Send size={17} />}
              </button>
            </div>

            {/* 快捷提问标签 */}
            <div className="flex flex-wrap gap-2 mt-3 justify-center">
              {QUICK_QUERIES.map((q, i) => (
                <button
                  key={i}
                  onClick={() => {
                    if (!hasLlmKey) {
                      setConfigModalOpen(true);
                      return;
                    }
                    setBannerQuery(q);
                    bannerInputRef.current?.focus();
                  }}
                  className="px-3 py-1 rounded-full text-xs bg-white/10 hover:bg-white/20 text-white/80 hover:text-white
                    backdrop-blur-sm transition-all duration-150"
                >
                  {q}
                </button>
              ))}
            </div>

            {/* 未配置提示 */}
            {!hasLlmKey && (
              <div className="text-center mt-3">
                <button
                  onClick={() => setConfigModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-medium
                    bg-white/15 hover:bg-white/25 backdrop-blur-sm text-white transition-all"
                >
                  <Sparkles size={12} /> 首次使用，点击配置 AI 模型
                </button>
              </div>
            )}
          </div>

          {/* Banner 内推荐结果 */}
          {bannerResult && (
            <div className="max-w-2xl mx-auto mt-6 bg-white/95 dark:bg-[#2a2a3e]/95 rounded-2xl p-5 text-gray-900 dark:text-white shadow-xl">
              {/* 需求分析 */}
              {(bannerResult.analysis || bannerResult.thinking) && (
                <div className="flex items-start gap-2 mb-3 text-sm text-gray-700 dark:text-gray-300">
                  <Lightbulb size={15} className="text-amber-500 mt-0.5 flex-shrink-0" />
                  <span>{bannerResult.analysis || bannerResult.thinking}</span>
                </div>
              )}
              {/* 分阶段方案 - 新格式 */}
              {bannerResult.stages && bannerResult.stages.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    <Workflow size={12} /> 解决方案架构
                  </div>
                  <div className="space-y-2">
                    {bannerResult.stages.map((stage, j) => (
                      <div
                        key={j}
                        onClick={() => {
                          const tool = bannerResult.recommendations?.[j];
                          if (tool) handleToolClick(tool);
                        }}
                        className="relative pl-7 pb-0.5 group cursor-pointer"
                      >
                        <div className="absolute left-[9px] top-1 bottom-0 w-px bg-indigo-200 dark:bg-indigo-700/50" />
                        <span className="absolute left-0 top-1.5 w-[18px] h-[18px] rounded-full bg-indigo-500 text-white text-[10px] flex items-center justify-center font-bold shadow-sm">
                          {j + 1}
                        </span>
                        <div className="bg-gray-50 dark:bg-[#1e1e2e] rounded-xl p-3 hover:bg-indigo-50 dark:hover:bg-indigo-900/20 transition-all border border-transparent hover:border-indigo-200 dark:hover:border-indigo-700/50">
                          <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">{stage.stage_name}</div>
                          <div className="text-sm font-semibold group-hover:text-indigo-500 transition-colors">{stage.tool_recommended}</div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 leading-relaxed">{stage.reason}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* 兼容旧格式 workflow */}
              {!bannerResult.stages && bannerResult.workflow && bannerResult.workflow.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400">
                    <Workflow size={12} /> 推荐方案
                  </div>
                  <div className="space-y-1">
                    {bannerResult.workflow.map((step, j) => (
                      <div key={j} className="flex items-start gap-2">
                        <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs flex items-center justify-center flex-shrink-0 font-medium">
                          {j + 1}
                        </span>
                        <span className="text-sm text-gray-700 dark:text-gray-300">{step}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* 兼容旧格式 recommendations */}
              {!bannerResult.stages && bannerResult.recommendations && bannerResult.recommendations.length > 0 && (
                <div className="space-y-2 mb-3">
                  {bannerResult.recommendations.map((tool, j) => (
                    <div
                      key={j}
                      onClick={() => handleToolClick(tool)}
                      className="flex items-start gap-3 p-3 rounded-xl bg-gray-50 dark:bg-[#1e1e2e]
                        hover:bg-indigo-50 dark:hover:bg-indigo-900/20 cursor-pointer transition-all group border border-transparent hover:border-indigo-200 dark:hover:border-indigo-700/50"
                    >
                      <span className="w-6 h-6 rounded-lg bg-indigo-100 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 text-xs flex items-center justify-center flex-shrink-0 font-bold">
                        {j + 1}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold group-hover:text-indigo-500 transition-colors">
                            {tool.tool_name}
                          </span>
                          {tool.category && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-gray-200 dark:bg-gray-600/50 text-gray-500 dark:text-gray-400">
                              {tool.category}
                            </span>
                          )}
                          <ExternalLink size={11} className="text-gray-300 opacity-0 group-hover:opacity-100 transition-opacity ml-auto" />
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{tool.reason}</p>
                        <p className="text-xs text-indigo-500/70 mt-0.5">{tool.usage}</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {bannerResult.summary && (
                <div className="pt-3 border-t border-gray-200/50 dark:border-gray-600/50">
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{bannerResult.summary}</p>
                </div>
              )}
              <div className="flex justify-end mt-2">
                <button
                  onClick={() => { setBannerResult(null); setBannerQuery(''); }}
                  className="text-xs text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition-colors"
                >
                  清除结果
                </button>
              </div>
            </div>
          )}

          {/* Banner 内错误提示 */}
          {bannerError && (
            <div className="max-w-xl mx-auto mt-4 flex items-center justify-center gap-2">
              <span className="text-sm text-white/80">{bannerError}</span>
              <button
                onClick={() => { setBannerError(''); setConfigModalOpen(true); }}
                className="text-sm text-white underline hover:text-white/80 transition-colors"
              >
                去配置
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Feature Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {featureCards.map(card => (
          <button
            key={card.label}
            onClick={() => navigate(card.path)}
            className={`flex items-center gap-3 p-4 rounded-xl ${card.bg}
              border border-[var(--border-light)]
              hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5
              transition-all duration-200 text-left group`}
          >
            <div className={`${card.iconColor}`}>{card.icon}</div>
            <span className="text-base font-medium text-[var(--text-primary)] group-hover:text-[var(--color-primary)] transition-colors">
              {card.label}
            </span>
            <ArrowRight size={16} className="ml-auto text-[var(--text-tertiary)] opacity-0 group-hover:opacity-100 transition-opacity" />
          </button>
        ))}
      </div>

      {/* Category Tabs */}
      <div>
        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => { setSelectedCategory(null); navigate('/'); }}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-150
              ${!selectedCategory
                ? 'bg-[var(--color-primary)] text-white shadow-sm'
                : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-[var(--border-color)]'
              }`}
          >
            全部推荐
          </button>
          {categories.map(cat => (
            <button
              key={cat.id || cat.name}
              onClick={() => handleCategoryClick(cat.slug || cat.name)}
              className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-150
                ${selectedCategory === (cat.slug || cat.name)
                  ? 'bg-[var(--color-primary)] text-white shadow-sm'
                  : 'bg-[var(--bg-card)] text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] border border-[var(--border-color)]'
                }`}
            >
              {cat.name}
              <span className="ml-1.5 opacity-60">({cat.count || cat.tools?.length || 0})</span>
            </button>
          ))}
        </div>
      </div>

      {/* Tool Grid */}
      <ToolGrid
        tools={displayTools}
        title={activeCategory ? `${activeCategory.name}（${activeCategory.count || displayTools.length}）` : '热门推荐'}
        emptyText="该分类暂无工具"
      />

      {/* Bottom: GitHub + News */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* GitHub Trending */}
        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-light)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Github size={18} className="text-[var(--text-secondary)]" />
              <h3 className="text-base font-bold text-[var(--text-primary)]">GitHub 热门项目</h3>
            </div>
            <button
              onClick={() => navigate('/github')}
              className="text-sm text-[var(--color-primary)] hover:underline flex items-center gap-1"
            >
              查看全部 <ChevronRight size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {githubTrending.slice(0, 5).map((repo, i) => (
              <a
                key={i}
                href={repo.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 group p-3 rounded-xl hover:bg-[var(--bg-hover)] transition-colors"
              >
                <span className="text-sm font-bold text-[var(--text-tertiary)] w-5 text-center mt-0.5">{i + 1}</span>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-1.5">
                    <span className="text-sm font-semibold text-[var(--text-primary)] group-hover:text-[var(--color-primary)] truncate">
                      {repo.name || repo.full_name}
                    </span>
                    <ExternalLink size={11} className="text-[var(--text-tertiary)] opacity-0 group-hover:opacity-100" />
                  </div>
                  {repo.summary && (
                    <p className="text-sm text-[var(--text-secondary)] mt-1.5 line-clamp-2 leading-relaxed">
                      {repo.summary}
                    </p>
                  )}
                  <div className="flex items-center gap-3 mt-1.5">
                    <span className="text-xs text-[var(--text-tertiary)] flex items-center gap-1">
                      <Star size={11} /> {repo.stars}
                    </span>
                    {(repo.today_stars || repo.todayStars) && (
                      <span className="text-xs text-emerald-500 font-medium">
                        +{repo.today_stars || repo.todayStars} today
                      </span>
                    )}
                    {repo.language && (
                      <span className="text-xs text-[var(--text-tertiary)]">{repo.language}
                      </span>
                    )}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>

        {/* AI News */}
        <div className="bg-[var(--bg-card)] rounded-2xl border border-[var(--border-light)] p-5">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2.5">
              <Newspaper size={18} className="text-[var(--text-secondary)]" />
              <h3 className="text-base font-bold text-[var(--text-primary)]">AI 快讯</h3>
            </div>
            <button
              onClick={() => navigate('/news')}
              className="text-sm text-[var(--color-primary)] hover:underline flex items-center gap-1"
            >
              查看全部 <ChevronRight size={14} />
            </button>
          </div>
          <div className="space-y-3">
            {aiNews.slice(0, 8).map((news, i) => (
              <a
                key={i}
                href={news.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-start gap-3 group p-3 rounded-xl hover:bg-[var(--bg-hover)] transition-colors"
              >
                <div className="w-2 h-2 rounded-full bg-[var(--color-primary)] mt-2 flex-shrink-0" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-[var(--text-primary)] group-hover:text-[var(--color-primary)] line-clamp-2 leading-relaxed transition-colors">
                    {news.title}
                  </p>
                  <div className="flex items-center gap-2.5 mt-1.5">
                    {news.source && (
                      <span className="text-xs px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 font-medium">
                        {news.source}
                      </span>
                    )}
                    {news.date && (
                      <span className="text-xs text-[var(--text-tertiary)]">{news.date}</span>
                    )}
                  </div>
                </div>
              </a>
            ))}
          </div>
        </div>
      </div>

      {/* AI 推荐对话框（完整版） */}
      <AIRecommendModal
        open={aiModalOpen}
        onClose={() => setAiModalOpen(false)}
        onOpenConfig={() => setConfigModalOpen(true)}
        onOpenReverseEngineer={() => window.dispatchEvent(new CustomEvent('open-reverse-engineer'))}
        onOpenCostEvaluation={(s) => window.dispatchEvent(new CustomEvent('open-cost-evaluation', { detail: s }))}
        onShowScaffold={(r) => window.dispatchEvent(new CustomEvent('show-scaffold-result', { detail: r }))}
      />

      {/* 模型配置对话框 */}
      <ModelConfigModal
        open={configModalOpen}
        onClose={handleConfigClose}
        onSaved={handleConfigSaved}
      />
    </div>
  );
}
