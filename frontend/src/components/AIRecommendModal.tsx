import { useState, useEffect, useRef, useCallback } from 'react';
import { useNavigate } from 'react-router';
import {
  X, Send, Sparkles, Settings, AlertCircle,
  Loader2, ExternalLink, Lightbulb, Workflow, Zap,
  FileCode2, Radar, Calculator
} from 'lucide-react';
import { AIRecommendResult, RecommendedTool, LLMProvider, LLMConfig, ScaffoldResult } from '../types';
import { aiRecommend, fetchLLMProviders, getLLMConfig } from '../services/api';

const SESSION_ID = 'navigator_session';

interface AIRecommendModalProps {
  open: boolean;
  onClose: () => void;
  onOpenConfig: () => void;
  onOpenReverseEngineer: () => void;
  onOpenCostEvaluation: (scenario: string) => void;
  onShowScaffold: (result: ScaffoldResult) => void;
}

const EXAMPLE_QUERIES = [
  '我要做一个给初中生背古诗的 App，该用什么工具？',
  '帮我找一些能自动生成视频的 AI 工具',
  '我想用 AI 来帮我写论文，有什么推荐的？',
  '做一个小程序商城，需要哪些 AI 工具配合？',
  '推荐一些能生成 Logo 和 UI 设计图的工具',
  '我想搭建一个 AI 客服系统，该用什么？',
];

export default function AIRecommendModal({
  open, onClose, onOpenConfig, onOpenReverseEngineer, onOpenCostEvaluation, onShowScaffold
}: AIRecommendModalProps) {
  const navigate = useNavigate();
  const [config, setConfig] = useState<LLMConfig | null>(null);
  const [currentProviderName, setCurrentProviderName] = useState('');

  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [history, setHistory] = useState<{ q: string; a: AIRecommendResult | null }[]>([]);
  const [error, setError] = useState('');

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // 加载当前配置（只读）
  useEffect(() => {
    if (open) {
      getLLMConfig(SESSION_ID).then(res => {
        if (res.success && res.data) {
          setConfig(res.data);
        }
      });
      fetchLLMProviders().then(res => {
        if (res.success && res.data) {
          const prov = res.data.find(p => p.id === config?.provider);
          setCurrentProviderName(prov?.name || config?.provider || '');
        }
      });
      // 不清空 history/error/message，保留搜索结果
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [open]);

  // 更新提供商名
  useEffect(() => {
    if (config?.provider) {
      fetchLLMProviders().then(res => {
        if (res.success && res.data) {
          const prov = res.data.find(p => p.id === config.provider);
          setCurrentProviderName(prov?.name || config.provider || '');
        }
      });
    }
  }, [config?.provider]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [history, loading]);

  const handleRecommend = useCallback(async () => {
    if (!message.trim() || loading) return;
    if (!config?.has_key) {
      onOpenConfig();
      return;
    }

    setLoading(true);
    setError('');

    const currentMessage = message.trim();
    setHistory(prev => [...prev, { q: currentMessage, a: null }]);
    setMessage('');

    try {
      const res = await aiRecommend(currentMessage, SESSION_ID);
      if (res.success && res.data) {
        setHistory(prev => {
          const updated = [...prev];
          updated[updated.length - 1].a = res.data!;
          return updated;
        });
      } else {
        if ((res as any).need_config) {
          setError('__NEED_CONFIG__');
        } else {
          setError(res.message || '推荐失败，请重试');
        }
      }
    } catch {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  }, [message, loading, config?.has_key, onOpenConfig]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleRecommend();
    }
  };

  const handleExampleClick = (query: string) => {
    if (!config?.has_key) {
      onOpenConfig();
      return;
    }
    setMessage(query);
    inputRef.current?.focus();
  };

  const handleToolClick = (tool: RecommendedTool) => {
    if (tool.tool_id) {
      navigate(`/tool/${tool.tool_id}`);
      onClose();
    } else if (tool.url) {
      window.open(tool.url, '_blank');
    }
  };

  // 从推荐结果生成场景描述
  const buildScenarioFromResult = (result: AIRecommendResult): string => {
    const parts: string[] = [];
    if (result.analysis) parts.push(result.analysis);
    if (result.stages) {
      result.stages.forEach(s => {
        parts.push(`阶段"${s.stage_name}"使用${s.tool_recommended}`);
      });
    }
    if (result.summary) parts.push(result.summary);
    return parts.join('；');
  };

  // 一键生成脚手架
  const handleScaffold = async (result: AIRecommendResult) => {
    if (!config?.has_key) {
      onOpenConfig();
      return;
    }

    const scenario = buildScenarioFromResult(result);
    const reqStr = `请根据以下推荐方案生成完整的脚手架代码：${scenario}`;

    try {
      const { generateScaffold } = await import('../services/api');
      const res = await generateScaffold({
        requirement: reqStr,
        context: scenario,
      });
      if (res.success && res.data) {
        onShowScaffold(res.data);
      } else {
        if ((res as any).need_config) {
          setError('__NEED_CONFIG__');
        } else {
          setError(res.message || '脚手架生成失败');
        }
      }
    } catch {
      setError('网络错误，请稍后重试');
    }
  };

  if (!open) return null;

  const isConfigured = config?.has_key;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative w-full max-w-2xl mx-4 bg-white dark:bg-[#1e1e2e] rounded-2xl shadow-2xl
          border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden"
        style={{ height: 'min(88vh, 760px)' }}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-gray-700/50 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-900/20 dark:to-purple-900/20 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
              <Sparkles size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">AI 语义推荐助手</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {isConfigured
                  ? `${currentProviderName} / ${config.model}`
                  : '描述需求，智能匹配工具'
                }
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={onOpenConfig}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer border
                ${isConfigured
                  ? 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-600 text-gray-600 dark:text-gray-300 hover:border-indigo-300 dark:hover:border-indigo-500/50'
                  : 'bg-amber-50 dark:bg-amber-900/20 border-amber-200 dark:border-amber-700/50 text-amber-600 dark:text-amber-400 hover:bg-amber-100 dark:hover:bg-amber-900/30'
                }`}
            >
              {isConfigured ? (
                <>
                  <Zap size={12} className="text-emerald-500" />
                  <span>{currentProviderName}</span>
                  <span className="text-gray-400 dark:text-gray-500">/</span>
                  <span className="text-indigo-500">{config.model}</span>
                  <Settings size={11} className="text-gray-400 ml-0.5" />
                </>
              ) : (
                <>
                  <Settings size={12} />
                  <span>配置模型</span>
                </>
              )}
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full flex items-center justify-center
                text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-600/50 transition-colors"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* 对话区域 */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4" style={{ scrollbarGutter: 'stable' }}>
          {history.length === 0 && !loading && (
            <div className="space-y-4">
              {!isConfigured && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200/50 dark:border-amber-800/30">
                  <Settings size={18} className="text-amber-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-700 dark:text-amber-400">尚未配置 AI 模型</p>
                    <button
                      onClick={onOpenConfig}
                      className="text-sm text-amber-600 dark:text-amber-500 underline hover:text-amber-700 dark:hover:text-amber-300 mt-0.5 transition-colors"
                    >
                      点击此处配置模型和 API Key
                    </button>
                  </div>
                </div>
              )}

              <div className="text-center py-4">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-100 to-purple-100 dark:from-indigo-900/30 dark:to-purple-900/30 flex items-center justify-center mx-auto mb-3">
                  <Sparkles size={28} className="text-indigo-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">告诉我你想做什么</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                  不用逐个翻分类，直接描述你的需求，我会从工具库中帮你找到最合适的组合
                </p>
              </div>

              {/* 高级功能快捷入口 */}
              <div className="grid grid-cols-3 gap-2">
                <button
                  onClick={onOpenReverseEngineer}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs
                    bg-orange-50 dark:bg-orange-900/10 border border-orange-200/50 dark:border-orange-800/30
                    text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/20
                    transition-all cursor-pointer"
                >
                  <Radar size={18} />
                  <span className="font-semibold">反向解析</span>
                  <span className="text-[10px] opacity-60">分析网站技术栈</span>
                </button>
                <button
                  onClick={() => onOpenCostEvaluation('')}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs
                    bg-violet-50 dark:bg-violet-900/10 border border-violet-200/50 dark:border-violet-800/30
                    text-violet-600 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/20
                    transition-all cursor-pointer"
                >
                  <Calculator size={18} />
                  <span className="font-semibold">成本评估</span>
                  <span className="text-[10px] opacity-60">核算方案费用</span>
                </button>
                <button
                  onClick={() => {
                    if (!isConfigured) { onOpenConfig(); return; }
                    setMessage('帮我生成一个完整的开发环境脚手架，包含 Docker 配置和部署脚本');
                    inputRef.current?.focus();
                  }}
                  className="flex flex-col items-center gap-1.5 p-3 rounded-xl text-xs
                    bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200/50 dark:border-emerald-800/30
                    text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/20
                    transition-all cursor-pointer"
                >
                  <FileCode2 size={18} />
                  <span className="font-semibold">脚手架生成</span>
                  <span className="text-[10px] opacity-60">一键生成代码</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {EXAMPLE_QUERIES.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => handleExampleClick(q)}
                    className="text-left p-3 rounded-xl text-sm text-gray-600 dark:text-gray-300
                      bg-gray-50 dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/50
                      hover:border-indigo-300 dark:hover:border-indigo-600/50 hover:bg-indigo-50/50 dark:hover:bg-indigo-900/10
                      hover:text-indigo-600 dark:hover:text-indigo-400 transition-all duration-200"
                  >
                    <span className="text-base mr-1.5 opacity-40">{i + 1}.</span>
                    {q}
                  </button>
                ))}
              </div>
            </div>
          )}

          {history.map((item, i) => (
            <div key={i} className="space-y-3">
              <div className="flex justify-end">
                <div className="max-w-[80%] px-4 py-2.5 rounded-2xl rounded-tr-md bg-indigo-500 text-white text-sm">
                  {item.q}
                </div>
              </div>
              {item.a && (
                <div className="max-w-[92%] px-4 py-3 rounded-2xl rounded-tl-md bg-gray-100 dark:bg-gray-800 text-sm">
                  {/* 需求分析 */}
                  {(item.a.analysis || item.a.thinking) && (
                    <div className="flex items-start gap-2 mb-3 text-sm text-gray-700 dark:text-gray-300">
                      <Lightbulb size={14} className="text-amber-500 mt-0.5 flex-shrink-0" />
                      <span>{item.a.analysis || item.a.thinking}</span>
                    </div>
                  )}
                  {/* 分阶段方案 */}
                  {item.a.stages && item.a.stages.length > 0 && (
                    <div className="mb-3">
                      <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                        <Workflow size={12} /> 解决方案架构
                      </div>
                      <div className="space-y-2.5">
                        {item.a.stages.map((stage, j) => (
                          <div
                            key={j}
                            onClick={() => {
                              const tool = item.a!.recommendations?.[j];
                              if (tool) handleToolClick(tool);
                            }}
                            className="relative pl-7 pb-0.5 group"
                          >
                            <div className="absolute left-[9px] top-1 bottom-0 w-px bg-indigo-200 dark:bg-indigo-700/50" />
                            <span className="absolute left-0 top-1.5 w-[18px] h-[18px] rounded-full bg-indigo-500 text-white text-[10px] flex items-center justify-center font-bold shadow-sm">
                              {j + 1}
                            </span>
                            <div className="bg-white dark:bg-[#2a2a3a] rounded-xl p-3 border border-gray-200/80 dark:border-gray-600/40 hover:border-indigo-300 dark:hover:border-indigo-500/50 hover:shadow-sm transition-all duration-200">
                              <div className="text-xs font-semibold text-indigo-600 dark:text-indigo-400 mb-1">{stage.stage_name}</div>
                              <div className="flex items-center gap-1.5 mb-1.5">
                                <span className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-indigo-500 transition-colors">
                                  {stage.tool_recommended}
                                </span>
                                {stage.category && (
                                  <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-600/50 text-gray-500 dark:text-gray-400">
                                    {stage.category}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-600 dark:text-gray-400 leading-relaxed">{stage.reason}</p>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* 兼容旧格式 workflow */}
                  {!item.a.stages && item.a.workflow && item.a.workflow.length > 0 && (
                    <div className="mb-3">
                      <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase">
                        <Workflow size={12} /> 推荐方案
                      </div>
                      <div className="space-y-1.5">
                        {item.a.workflow.map((step, j) => (
                          <div key={j} className="flex items-start gap-2">
                            <span className="w-5 h-5 rounded-full bg-indigo-100 dark:bg-indigo-900/30 text-indigo-500 text-xs flex items-center justify-center flex-shrink-0 mt-0.5 font-medium">
                              {j + 1}
                            </span>
                            <span className="text-gray-700 dark:text-gray-300 text-sm">{step}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                  {/* 兼容旧格式 recommendations 卡片 */}
                  {!item.a.stages && item.a.recommendations && item.a.recommendations.length > 0 && (
                    <div className="space-y-2 mb-3">
                      {item.a.recommendations.map((tool, j) => (
                        <div
                          key={j}
                          onClick={() => handleToolClick(tool)}
                          className="flex items-start gap-3 p-3 rounded-xl bg-white dark:bg-[#2a2a3a]
                            border border-gray-200 dark:border-gray-600/50
                            hover:border-indigo-300 dark:hover:border-indigo-500/50
                            hover:shadow-sm cursor-pointer transition-all duration-200 group"
                        >
                          <span className="w-6 h-6 rounded-lg bg-indigo-50 dark:bg-indigo-900/30 text-indigo-500 text-xs flex items-center justify-center flex-shrink-0 font-bold">
                            {j + 1}
                          </span>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-indigo-500 transition-colors">
                                {tool.tool_name}
                              </span>
                              {tool.category && (
                                <span className="text-xs px-2 py-0.5 rounded-full bg-gray-100 dark:bg-gray-600/50 text-gray-500 dark:text-gray-400">
                                  {tool.category}
                                </span>
                              )}
                              <ExternalLink size={12} className="text-gray-300 dark:text-gray-600 opacity-0 group-hover:opacity-100 transition-opacity ml-auto flex-shrink-0" />
                            </div>
                            <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{tool.reason}</p>
                            <p className="text-xs text-indigo-500/70 dark:text-indigo-400/70 mt-0.5">{tool.usage}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {item.a.summary && (
                    <div className="pt-2 border-t border-gray-200/50 dark:border-gray-600/50">
                      <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{item.a.summary}</p>
                    </div>
                  )}
                  {(item.a.raw || item.a._raw) && !item.a.stages && !item.a.recommendations && (
                    <p className="text-sm text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{item.a.summary || item.a.thinking || ''}</p>
                  )}

                  {/* ===== 高级功能操作按钮 ===== */}
                  {(item.a.stages || item.a.recommendations || item.a.summary) && (
                    <div className="mt-3 pt-3 border-t border-gray-200/50 dark:border-gray-600/50">
                      <div className="flex flex-wrap gap-2">
                        <button
                          onClick={() => handleScaffold(item.a!)}
                          disabled={!isConfigured}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer
                            bg-emerald-50 dark:bg-emerald-900/15 border border-emerald-200/60 dark:border-emerald-700/40
                            text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/25
                            disabled:opacity-40 disabled:cursor-not-allowed"
                        >
                          <FileCode2 size={12} />
                          一键生成脚手架
                        </button>
                        <button
                          onClick={onOpenReverseEngineer}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer
                            bg-orange-50 dark:bg-orange-900/15 border border-orange-200/60 dark:border-orange-700/40
                            text-orange-600 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/25"
                        >
                          <Radar size={12} />
                          反向解析技术栈
                        </button>
                        <button
                          onClick={() => onOpenCostEvaluation(buildScenarioFromResult(item.a!))}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all cursor-pointer
                            bg-violet-50 dark:bg-violet-900/15 border border-violet-200/60 dark:border-violet-700/40
                            text-violet-600 dark:text-violet-400 hover:bg-violet-100 dark:hover:bg-violet-900/25"
                        >
                          <Calculator size={12} />
                          评估成本
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-3 px-4 py-3">
              <div className="w-8 h-8 rounded-full bg-indigo-100 dark:bg-indigo-900/30 flex items-center justify-center">
                <Loader2 size={16} className="text-indigo-500 animate-spin" />
              </div>
              <div className="space-y-1.5">
                <div className="h-3 w-32 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse" />
                <div className="h-3 w-48 rounded-full bg-gray-200 dark:bg-gray-700 animate-pulse" />
              </div>
            </div>
          )}

          {error && error === '__NEED_CONFIG__' && (
            <div className="mx-auto max-w-sm text-center py-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 flex items-center justify-center mx-auto mb-4">
                <Settings size={30} className="text-amber-500" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2">请先配置 AI 模型</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                使用 AI 推荐功能前，需要选择一个大模型并填写 API Key
              </p>
              <button
                onClick={() => { setError(''); onOpenConfig(); }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer
                  bg-gradient-to-r from-indigo-500 to-purple-500 text-white
                  hover:from-indigo-600 hover:to-purple-600 transition-all shadow-md"
              >
                <Settings size={15} />
                立即配置模型
              </button>
            </div>
          )}
          {error && error !== '__NEED_CONFIG__' && (
            <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200/50 dark:border-red-800/30">
              <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
              <div>
                <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* 输入区 */}
        <div className="border-t border-gray-100 dark:border-gray-700/50 p-4 bg-gray-50/50 dark:bg-gray-800/30 flex-shrink-0">
          <div className="flex items-end gap-3">
            <textarea
              ref={inputRef}
              value={message}
              onChange={e => setMessage(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={isConfigured ? '描述你的需求，例如：我要做一个英语口语练习 App...' : '请先配置 AI 模型'}
              disabled={loading}
              rows={1}
              className="flex-1 resize-none rounded-xl text-sm px-4 py-2.5
                bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600
                text-gray-900 dark:text-white placeholder:text-gray-400
                focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500
                disabled:opacity-50 disabled:cursor-not-allowed transition-all"
              style={{ minHeight: '40px', maxHeight: '100px' }}
              onInput={e => {
                const t = e.target as HTMLTextAreaElement;
                t.style.height = '40px';
                t.style.height = Math.min(t.scrollHeight, 100) + 'px';
              }}
            />
            <button
              onClick={handleRecommend}
              disabled={!isConfigured || !message.trim() || loading}
              className="w-10 h-10 rounded-xl bg-indigo-500 hover:bg-indigo-600 text-white
                disabled:opacity-40 disabled:cursor-not-allowed
                flex items-center justify-center transition-colors flex-shrink-0"
            >
              {loading ? <Loader2 size={18} className="animate-spin" /> : <Send size={18} />}
            </button>
          </div>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-2 text-center">
            Enter 发送，Shift+Enter 换行 &middot; {isConfigured ? `由 ${currentProviderName} / ${config?.model} 驱动` : '未配置模型'}
          </p>
        </div>
      </div>
    </div>
  );
}
