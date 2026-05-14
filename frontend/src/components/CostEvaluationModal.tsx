import { useState, useEffect } from 'react';
import {
  X, Calculator, Loader2, AlertCircle, DollarSign,
  TrendingDown, Lightbulb, BarChart3, Building, Users, Globe, Settings
} from 'lucide-react';
import { CostEvaluationResult } from '../types';

interface CostEvaluationModalProps {
  open: boolean;
  onClose: () => void;
  onOpenConfig: () => void;
  isConfigured: boolean;
  prefillScenario?: string;
}

export default function CostEvaluationModal({ open, onClose, onOpenConfig, isConfigured, prefillScenario }: CostEvaluationModalProps) {
  const [scenario, setScenario] = useState(prefillScenario || '');
  const [traffic, setTraffic] = useState('');
  const [teamSize, setTeamSize] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<CostEvaluationResult | null>(null);
  const [error, setError] = useState('');

  // prefillScenario 变化时同步到输入框
  useEffect(() => {
    if (prefillScenario) {
      setScenario(prefillScenario);
    }
  }, [prefillScenario]);

  if (!open) return null;

  const handleEvaluate = async () => {
    if (!scenario.trim() || loading) return;
    if (!isConfigured) {
      onOpenConfig();
      return;
    }

    setLoading(true);
    setError('');
    setResult(null);

    try {
      const { evaluateCost } = await import('../services/api');
      const res = await evaluateCost({
        scenario: scenario.trim(),
        expected_traffic: traffic.trim(),
        team_size: teamSize.trim(),
      });

      if (res.success && res.data) {
        setResult(res.data);
      } else {
        if ((res as any).need_config) {
          setError('__NEED_CONFIG__');
        } else {
          setError(res.message || '评估失败，请重试');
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
      handleEvaluate();
    }
  };

  const formatRMB = (amount: number) => {
    if (typeof amount !== 'number' || isNaN(amount)) return '0.00';
    return amount.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  // 安全解构 result
  const costItems = result?.cost_breakdown?.items ?? [];
  const subtotalRMB = result?.cost_breakdown?.subtotal_rmb ?? 0;
  const totalMonthlyRMB = result?.total_monthly_rmb ?? 0;
  const totalYearlyRMB = result?.total_yearly_rmb ?? 0;
  const optimizationList = result?.optimization ?? [];
  const tierComparison = result?.tier_comparison ?? [];
  const roiAnalysis = result?.roi_analysis ?? [];
  const scenarioSummary = result?.scenario_summary ?? '';
  const archAdvice = result?.architectural_advice ?? '';
  const totalSaving = optimizationList.reduce((s: number, o: any) => {
    const saving = typeof o?.saving_rmb === 'number' ? o.saving_rmb : 0;
    return s + saving;
  }, 0);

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
          bg-gradient-to-r from-violet-50 to-fuchsia-50 dark:from-violet-900/20 dark:to-fuchsia-900/20 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center">
              <Calculator size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">算力成本评估引擎</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">输入你的方案，评估 API 调用与订阅成本</p>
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
          {!result && !loading && (
            <>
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
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-100 to-fuchsia-100 dark:from-violet-900/30 dark:to-fuchsia-900/30 flex items-center justify-center mx-auto mb-3">
                  <Calculator size={28} className="text-violet-500" />
                </div>
                <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-2">这套方案要花多少钱？</h3>
                <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                  描述你的技术方案和使用场景，我将帮你核算详细的成本并提供优化建议
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">你的技术方案</label>
                  <textarea
                    value={scenario}
                    onChange={e => setScenario(e.target.value)}
                    onKeyDown={handleKeyDown}
                    placeholder="例如：我要用 GPT-4o 做 AI 客服，配合 DALL-E 3 生成营销图片，日活 5000 人，团队 3 人"
                    disabled={loading}
                    rows={3}
                    className="w-full px-4 py-3 rounded-xl text-sm resize-none
                      bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600
                      text-gray-900 dark:text-white placeholder:text-gray-400
                      focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500
                      disabled:opacity-50 transition-all"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                      <Users size={12} /> 预估日活/月活
                    </label>
                    <input
                      type="text"
                      value={traffic}
                      onChange={e => setTraffic(e.target.value)}
                      placeholder="例如：日活 5000"
                      disabled={loading}
                      className="w-full px-4 py-2.5 rounded-xl text-sm
                        bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600
                        text-gray-900 dark:text-white placeholder:text-gray-400
                        focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500
                        disabled:opacity-50 transition-all"
                    />
                  </div>
                  <div>
                    <label className="flex items-center gap-1.5 text-xs font-medium text-gray-600 dark:text-gray-400 mb-1.5">
                      <Building size={12} /> 团队规模
                    </label>
                    <input
                      type="text"
                      value={teamSize}
                      onChange={e => setTeamSize(e.target.value)}
                      placeholder="例如：3 人小团队"
                      disabled={loading}
                      className="w-full px-4 py-2.5 rounded-xl text-sm
                        bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-600
                        text-gray-900 dark:text-white placeholder:text-gray-400
                        focus:outline-none focus:ring-2 focus:ring-violet-500/30 focus:border-violet-500
                        disabled:opacity-50 transition-all"
                    />
                  </div>
                </div>
                <button
                  onClick={handleEvaluate}
                  disabled={!isConfigured || !scenario.trim() || loading}
                  className="w-full py-3 rounded-xl text-sm font-semibold transition-all cursor-pointer
                    bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white
                    hover:from-violet-600 hover:to-fuchsia-600
                    disabled:opacity-40 disabled:cursor-not-allowed
                    flex items-center justify-center gap-2"
                >
                  <Calculator size={16} /> 开始成本评估
                </button>
              </div>
            </>
          )}

          {/* 加载中 */}
          {loading && (
            <div className="flex flex-col items-center justify-center py-12 space-y-4">
              <div className="relative">
                <Calculator size={48} className="text-violet-400 animate-pulse" />
                <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-amber-400 flex items-center justify-center">
                  <DollarSign size={12} className="text-white" />
                </div>
              </div>
              <div className="text-center space-y-1">
                <p className="text-sm font-medium text-gray-700 dark:text-gray-300">正在核算成本方案...</p>
                <p className="text-xs text-gray-400">分析 API 定价、订阅费用、优化空间</p>
              </div>
            </div>
          )}

          {/* 评估结果 */}
          {result && !loading && (
            <div className="space-y-4">
              {/* 总览 */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-4 rounded-xl bg-gradient-to-br from-violet-50 to-fuchsia-50 dark:from-violet-900/20 dark:to-fuchsia-900/20 border border-violet-200/50 dark:border-violet-800/30 text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">月度总成本</p>
                  <p className="text-xl font-bold text-violet-600 dark:text-violet-400">
                    ¥{formatRMB(totalMonthlyRMB)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-blue-50 to-cyan-50 dark:from-blue-900/20 dark:to-cyan-900/20 border border-blue-200/50 dark:border-blue-800/30 text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">年度总成本</p>
                  <p className="text-xl font-bold text-blue-600 dark:text-blue-400">
                    ¥{formatRMB(totalYearlyRMB)}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-gradient-to-br from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 border border-emerald-200/50 dark:border-emerald-800/30 text-center">
                  <p className="text-xs text-gray-500 dark:text-gray-400 mb-1">可优化空间</p>
                  <p className="text-xl font-bold text-emerald-600 dark:text-emerald-400">
                    ¥{formatRMB(totalSaving)}
                  </p>
                </div>
              </div>

              {/* 场景摘要 */}
              {scenarioSummary && (
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700/50">
                  <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{scenarioSummary}</p>
                </div>
              )}

              {/* 成本明细 */}
              {costItems.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <BarChart3 size={12} /> 成本明细
                  </div>
                  <div className="rounded-xl border border-gray-200 dark:border-gray-700/50 overflow-hidden">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-gray-800/60">
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">服务</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">方案</th>
                          <th className="text-right px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400">月费用</th>
                          <th className="text-left px-4 py-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 hidden sm:table-cell">备注</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-gray-700/30">
                        {costItems.map((item: any, i: number) => (
                          <tr key={i} className="hover:bg-gray-50/50 dark:hover:bg-gray-800/30">
                            <td className="px-4 py-2.5 text-gray-800 dark:text-gray-200 font-medium">{item?.service ?? '-'}</td>
                            <td className="px-4 py-2.5 text-gray-500 dark:text-gray-400">{item?.plan ?? '-'}</td>
                            <td className="px-4 py-2.5 text-right text-gray-800 dark:text-gray-200 font-semibold">¥{formatRMB(item?.monthly_cost_rmb ?? 0)}</td>
                            <td className="px-4 py-2.5 text-gray-400 text-xs hidden sm:table-cell">{item?.notes ?? ''}</td>
                          </tr>
                        ))}
                      </tbody>
                      <tfoot>
                        <tr className="bg-gray-50 dark:bg-gray-800/60 font-bold">
                          <td colSpan={2} className="px-4 py-2.5 text-gray-700 dark:text-gray-300">合计</td>
                          <td className="px-4 py-2.5 text-right text-violet-600 dark:text-violet-400">¥{formatRMB(subtotalRMB)}</td>
                          <td className="hidden sm:table-cell" />
                        </tr>
                      </tfoot>
                    </table>
                  </div>
                </div>
              )}

              {/* 优化建议 */}
              {optimizationList.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <TrendingDown size={12} /> 优化建议
                  </div>
                  <div className="space-y-2">
                    {optimizationList.map((opt: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/10 border border-emerald-200/50 dark:border-emerald-800/30">
                        <div className="flex items-center justify-between mb-1.5">
                          <span className="text-sm font-semibold text-gray-800 dark:text-gray-200">{opt?.area ?? '优化项'}</span>
                          <span className="text-sm font-bold text-emerald-600 dark:text-emerald-400">省 ¥{formatRMB(opt?.saving_rmb ?? 0)}/月</span>
                        </div>
                        <div className="flex items-center gap-2 text-xs mb-1">
                          <span className="px-2 py-0.5 rounded bg-red-100 dark:bg-red-900/20 text-red-600 dark:text-red-400">{opt?.current ?? ''}</span>
                          <span className="text-gray-400">→</span>
                          <span className="px-2 py-0.5 rounded bg-emerald-100 dark:bg-emerald-900/20 text-emerald-600 dark:text-emerald-400">{opt?.suggested ?? ''}</span>
                        </div>
                        <p className="text-xs text-gray-500 dark:text-gray-400">{opt?.description ?? ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 阶梯对比 */}
              {tierComparison.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <Globe size={12} /> 阶梯方案对比
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {tierComparison.map((tier: any, i: number) => (
                      <div key={i} className={`p-3 rounded-xl border transition-all ${
                        i === 1
                          ? 'bg-violet-50 dark:bg-violet-900/10 border-violet-300 dark:border-violet-700 ring-1 ring-violet-300 dark:ring-violet-700'
                          : 'bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700'
                      }`}>
                        {i === 1 && (
                          <span className="inline-block px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-500 text-white mb-1.5">推荐</span>
                        )}
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200">{tier?.tier_name ?? ''}</p>
                        <p className="text-lg font-bold text-gray-900 dark:text-white mt-1">¥{formatRMB(tier?.monthly_cost_rmb ?? 0)}<span className="text-xs font-normal text-gray-400">/月</span></p>
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1">{tier?.description ?? ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ROI 分析 */}
              {roiAnalysis.length > 0 && (
                <div>
                  <div className="flex items-center gap-1.5 mb-2.5 text-xs font-semibold text-gray-500 dark:text-gray-400 uppercase tracking-wide">
                    <Lightbulb size={12} /> ROI 分析
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {roiAnalysis.map((m: any, i: number) => (
                      <div key={i} className="p-3 rounded-xl bg-gray-50 dark:bg-gray-800/50 border border-gray-200 dark:border-gray-700/50">
                        <p className="text-xs text-gray-500 dark:text-gray-400">{m?.metric ?? ''}</p>
                        <p className="text-sm font-semibold text-gray-800 dark:text-gray-200 mt-0.5">{m?.value ?? ''}</p>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* 架构建议 */}
              {archAdvice && (
                <div className="p-4 rounded-xl bg-violet-50/50 dark:bg-violet-900/10 border border-violet-200/50 dark:border-violet-800/30">
                  <div className="flex items-center gap-1.5 mb-2 text-xs font-semibold text-violet-600 dark:text-violet-400">
                    <Lightbulb size={12} /> 架构建议
                  </div>
                  <p className="text-sm text-gray-700 dark:text-gray-300 leading-relaxed">{archAdvice}</p>
                </div>
              )}

              {/* 重新评估 */}
              <button
                onClick={() => { setResult(null); setScenario(''); setTraffic(''); setTeamSize(''); }}
                className="w-full py-2.5 rounded-xl text-sm font-medium transition-all cursor-pointer
                  bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-300
                  hover:bg-gray-200 dark:hover:bg-gray-700 border border-gray-200 dark:border-gray-700"
              >
                评估另一个方案
              </button>
            </div>
          )}

          {/* need_config 错误引导 */}
          {error && error === '__NEED_CONFIG__' && !result && (
            <div className="mx-auto max-w-sm text-center py-4">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-amber-100 to-orange-100 dark:from-amber-900/30 dark:to-orange-900/30 flex items-center justify-center mx-auto mb-4">
                <Settings size={30} className="text-amber-500" />
              </div>
              <h3 className="text-base font-bold text-gray-900 dark:text-white mb-2">请先配置 AI 模型</h3>
              <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                使用成本评估功能前，需要选择一个大模型并填写 API Key
              </p>
              <button
                onClick={() => { setError(''); onOpenConfig(); }}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-semibold cursor-pointer
                  bg-gradient-to-r from-violet-500 to-fuchsia-500 text-white
                  hover:from-violet-600 hover:to-fuchsia-600 transition-all shadow-md"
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
        </div>
      </div>
    </div>
  );
}
