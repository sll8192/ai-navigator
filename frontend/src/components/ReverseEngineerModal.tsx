import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  X, Search, Radar, Globe, Cpu, Layers, ExternalLink,
  Loader2, AlertCircle, Gauge, Lightbulb, Wrench, Target, Settings
} from 'lucide-react';
import { ReverseEngineerResult } from '../types';

interface ReverseEngineerModalProps {
  open: boolean;
  onClose: () => void;
  onOpenConfig: () => void;
  isConfigured: boolean;
}

const EXAMPLE_URLS = [
  'https://chat.openai.com',
  'https://www.midjourney.com',
  'https://github.com/features/copilot',
  'https://www.notion.so',
];

export default function ReverseEngineerModal({ open, onClose, onOpenConfig, isConfigured }: ReverseEngineerModalProps) {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [additionalInfo, setAdditionalInfo] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<ReverseEngineerResult | null>(null);
  const [error, setError] = useState('');

  if (!open) return null;

  const handleAnalyze = async () => {
    if (!url.trim() || loading) return;
    if (!isConfigured) {
      onOpenConfig();
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { reverseEngineer } = await import('../services/api');
      const res = await reverseEngineer({
        url: url.trim(),
        hint: additionalInfo.trim(),
      });

      if (res.success && res.data) {
        setResult(res.data);
      } else {
        if ((res as any).need_config) {
          setError('__NEED_CONFIG__');
        } else {
          setError(res.message || '分析失败，请重试');
        }
      }
    } catch {
      setError('网络错误，请稍后重试');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleAnalyze();
    }
  };

  const getDifficultyColor = (d: string) => {
    if (!d) return 'text-gray-400 dark:text-gray-500 bg-gray-50 dark:bg-gray-900/20';
    if (d.includes('简单') || d.includes('低')) return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-900/20';
    if (d.includes('中等') || d.includes('中')) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-900/20';
    return 'text-red-600 dark:text-red-400 bg-red-50 dark:bg-red-900/20';
  };

  const getConfidenceColor = (c: string) => {
    if (!c) return 'text-gray-400 dark:text-gray-500';
    const num = parseInt(c);
    if (isNaN(num)) return 'text-gray-400 dark:text-gray-500';
    if (num >= 80) return 'text-emerald-600 dark:text-emerald-400';
    if (num >= 50) return 'text-amber-600 dark:text-amber-400';
    return 'text-gray-400 dark:text-gray-500';
  };

  // 安全访问 result 的各个字段
  const techStack = result?.tech_stack ?? [];
  const features = result?.features ?? [];
  const alternatives = result?.alternatives ?? [];
  const difficulty = result?.difficulty ?? '';
  const confidence = result?.confidence ?? '';
  const analysis = result?.analysis ?? '';

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative w-full max-w-3xl mx-4 bg-white dark:bg-[#1e1e2e] rounded-2xl shadow-2xl
          border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden"
        style={{ height: 'min(88vh, 780px)' }}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-gray-700/50
          bg-gradient-to-r from-orange-50 to-rose-50 dark:from-orange-900/20 dark:to-rose-900/20 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-500 to-rose-500 flex items-center justify-center">
              <Radar size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">反向解析探测器</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">输入网站 URL，分析技术栈并推荐开源平替</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center
              text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 hover:bg-gray-200/50 dark:hover:bg-gray-600/50 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 内容区 */}
        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4" style={{ scrollbarGutter: 'stable' }}>
          {!result && (
            <>
              {/* 未配置提示 */}
              {!isConfigured && (
                <div className="flex items-center gap-3 p-4 rounded-xl bg-amber-50 dark:bg-amber-900/10 border border-amber-200/50 dark:border-amber-800/30">
                  <AlertCircle size={18} className="text-amber-500 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-amber-700 dark:text-amber-400">尚未配置 AI 模型</p>
                    <button onClick={onOpenConfig} className="text-sm text-amber-600 dark:text-amber-500 underline hover:text-amber-700 mt-0.5">
                      点击配置
                    </button>
                  </div>
                </div>
              )}

              <div className="text-center py-3">
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-orange-100 to-rose-100 dark:from-orange-900/30 dark:to-rose-900/30 flex items-center justify-center mx-auto mb-3">
                  <Radar size={28} className="text-orange-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">想知道某个网站用了什么技术？</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                  粘贴目标网站 URL，我将自动抓取并分析其技术栈，然后从工具库中找到对应的开源平替
                </p>
              </div>

              {/* URL 输入 */}
              <div className="space-y-3">
                <div className="relative">
                  <Globe size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
                  <input
                    type="url"
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="https://example.com"
                    className="w-full pl-10 pr-4 py-3 rounded-xl text-sm border border-gray-200 dark:border-gray-600
                      bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400
                      focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all"
                  />
                </div>
                <textarea
                  value={additionalInfo}
                  onChange={e => setAdditionalInfo(e.target.value)}
                  placeholder="补充说明（可选）：如重点关注的前端框架、部署方式等..."
                  rows={2}
                  className="w-full px-4 py-2.5 rounded-xl text-sm border border-gray-200 dark:border-gray-600
                    bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400
                    focus:outline-none focus:ring-2 focus:ring-orange-500/30 focus:border-orange-500 transition-all resize-none"
                />

                {/* 示例 URL */}
                <div className="flex flex-wrap gap-1.5">
                  <span className="text-xs text-gray-400 py-1">试试:</span>
                  {EXAMPLE_URLS.map(u => (
                    <button
                      key={u}
                      onClick={() => setUrl(u)}
                      className="px-2.5 py-1 rounded-full text-xs transition-all cursor-pointer
                        bg-gray-100 dark:bg-gray-700/50 text-gray-500 dark:text-gray-400
                        hover:bg-orange-50 dark:hover:bg-orange-900/20 hover:text-orange-600 dark:hover:text-orange-400"
                    >
                      {u.replace('https://', '')}
                    </button>
                  ))}
                </div>

                <button
                  onClick={handleAnalyze}
                  disabled={!url.trim() || loading}
                  className="w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer
                    bg-gradient-to-r from-orange-500 to-rose-500 text-white
                    hover:from-orange-600 hover:to-rose-600 shadow-md
                    disabled:opacity-50 disabled:cursor-not-allowed
                    flex items-center justify-center gap-2"
                >
                  {loading ? (
                    <><Loader2 size={16} className="animate-spin" /> 正在分析...</>
                  ) : (
                    <><Radar size={16} /> 开始反向解析</>
                  )}
                </button>
              </div>
            </>
          )}

          {/* need_config 错误引导 */}
          {error && error === '__NEED_CONFIG__' && !result && (
            <div className="text-center py-8">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 flex items-center justify-center mx-auto mb-4">
                <Settings size={30} className="text-amber-500" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2">请先配置 AI 模型</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                使用反向解析功能前，需要选择一个大模型并填写 API Key
              </p>
              <button
                onClick={() => { setError(''); onOpenConfig(); }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer
                  bg-gradient-to-r from-orange-500 to-rose-500 text-white
                  hover:from-orange-600 hover:to-rose-600 transition-all shadow-md"
              >
                <Settings size={15} />
                立即配置模型
              </button>
            </div>
          )}

          {/* 普通错误 */}
          {error && error !== '__NEED_CONFIG__' && !result && (
            <div className="flex items-start gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200/50 dark:border-red-800/30">
              <AlertCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
            </div>
          )}

          {/* 分析结果 */}
          {result && (
            <>
              {/* 概要 */}
              <div className="flex items-center gap-3 flex-wrap">
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400">
                  <Gauge size={12} />
                  难度: {difficulty || '未知'}
                </span>
                <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${getDifficultyColor(difficulty)}`}>
                  <Target size={12} />
                  置信度: {confidence || '未知'}
                </span>
              </div>

              {analysis && (
                <div className="flex items-start gap-2 p-3 rounded-xl bg-orange-50/50 dark:bg-orange-900/10 border border-orange-100 dark:border-orange-800/20">
                  <Lightbulb size={14} className="text-orange-500 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-gray-700 dark:text-gray-300">{analysis}</p>
                </div>
              )}

              {/* 技术栈 */}
              <div>
                <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  <Cpu size={12} />
                  <span>推测技术栈</span>
                  {techStack.length > 0 && <span className="text-gray-300 dark:text-gray-600">({techStack.length})</span>}
                </div>
                {techStack.length > 0 ? (
                  <div className="space-y-2">
                    {techStack.map((tech: any, i: number) => (
                      <div key={i} className="flex items-center gap-3 p-2.5 rounded-lg bg-white dark:bg-gray-800/50 border border-gray-100 dark:border-gray-700/40">
                        <div className="w-7 h-7 rounded-lg bg-blue-50 dark:bg-blue-900/20 flex items-center justify-center flex-shrink-0">
                          <Layers size={13} className="text-blue-500" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="text-sm font-medium text-gray-900 dark:text-white">{tech?.name ?? '未知技术'}</div>
                          <div className="text-xs text-gray-500 dark:text-gray-400">{tech?.category ?? ''} {tech?.confidence ? `· 置信度 ${tech.confidence}` : ''}</div>
                        </div>
                        {tech?.evidence && (
                          <span className={`text-xs px-2 py-0.5 rounded-full ${getConfidenceColor(String(tech.confidence ?? ''))}`}>
                            {tech.evidence}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 dark:text-gray-500 italic">未识别到具体技术栈</p>
                )}
              </div>

              {/* 核心功能 */}
              <div>
                <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  <Wrench size={12} />
                  <span>核心功能</span>
                  {features.length > 0 && <span className="text-gray-300 dark:text-gray-600">({features.length})</span>}
                </div>
                {features.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {features.map((f: any, i: number) => (
                      <span
                        key={i}
                        className="px-3 py-1.5 rounded-lg text-xs font-medium bg-gray-100 dark:bg-gray-700/50
                          text-gray-700 dark:text-gray-300 border border-gray-200/60 dark:border-gray-600/40"
                      >
                        {typeof f === 'string' ? f : (f?.name ?? f?.feature ?? '未知功能')}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 dark:text-gray-500 italic">未识别到核心功能</p>
                )}
              </div>

              {/* 开源平替 */}
              <div>
                <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                  <ExternalLink size={12} />
                  <span>开源平替推荐</span>
                  {alternatives.length > 0 && <span className="text-gray-300 dark:text-gray-600">({alternatives.length})</span>}
                </div>
                {alternatives.length > 0 ? (
                  <div className="space-y-2">
                    {alternatives.map((alt: any, i: number) => (
                      <div
                        key={i}
                        className="flex items-center gap-3 p-3 rounded-xl bg-white dark:bg-gray-800/50
                          border border-gray-100 dark:border-gray-700/40
                          hover:border-orange-300 dark:hover:border-orange-600/50
                          hover:shadow-sm transition-all duration-200 group cursor-pointer"
                      >
                        <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-orange-100 to-rose-100 dark:from-orange-900/20 dark:to-rose-900/20 flex items-center justify-center flex-shrink-0 text-sm font-bold text-orange-600 dark:text-orange-400">
                          {i + 1}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-semibold text-gray-900 dark:text-white group-hover:text-orange-500 transition-colors">
                              {alt?.name ?? '未知'}
                            </span>
                            {alt?.category && (
                              <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-gray-100 dark:bg-gray-600/50 text-gray-500 dark:text-gray-400">
                                {alt.category}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">{alt?.description ?? ''}</p>
                          {alt?.similarity && (
                            <span className={`text-xs ${getConfidenceColor(String(alt.similarity))}`}>
                              相似度: {alt.similarity}
                            </span>
                          )}
                        </div>
                        {alt?.url && (
                          <ExternalLink size={14} className="text-gray-300 dark:text-gray-600 group-hover:text-orange-500 transition-colors flex-shrink-0" />
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-gray-400 dark:text-gray-500 italic">暂无平替推荐</p>
                )}
              </div>

              {/* 重新分析 */}
              <div className="pt-2">
                <button
                  onClick={() => { setResult(null); setError(''); setUrl(''); setAdditionalInfo(''); }}
                  className="w-full py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer
                    bg-gray-100 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300
                    hover:bg-gray-200 dark:hover:bg-gray-600/50"
                >
                  分析另一个网站
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
