import { useNavigate, useLocation } from 'react-router';
import { useState, useEffect } from 'react';
import { Search, Moon, Sun, Sparkles } from 'lucide-react';
import ModelConfigModal from './ModelConfigModal';
import AIRecommendModal from './AIRecommendModal';
import ReverseEngineerModal from './ReverseEngineerModal';
import CostEvaluationModal from './CostEvaluationModal';
import ScaffoldResultModal from './ScaffoldResultModal';
import { LLMConfig, ScaffoldResult } from '../types';
import { getLLMConfig } from '../services/api';

const SESSION_ID = 'navigator_session';

interface TopBarProps {
  onDarkModeToggle: () => void;
  darkMode: boolean;
}

export default function TopBar({ onDarkModeToggle, darkMode }: TopBarProps) {
  const navigate = useNavigate();
  const location = useLocation();
  const [aiRecommendOpen, setAiRecommendOpen] = useState(false);
  const [modelConfigOpen, setModelConfigOpen] = useState(false);
  const [reverseEngineerOpen, setReverseEngineerOpen] = useState(false);
  const [costEvalOpen, setCostEvalOpen] = useState(false);
  const [costPrefill, setCostPrefill] = useState('');
  const [scaffoldOpen, setScaffoldOpen] = useState(false);
  const [scaffoldResult, setScaffoldResult] = useState<ScaffoldResult | null>(null);

  const [isConfigured, setIsConfigured] = useState(false);

  useEffect(() => {
    checkConfig();
  }, []);

  // 统一监听所有自定义事件
  useEffect(() => {
    const handlers: Record<string, EventListener> = {
      'open-ai-recommend': () => setAiRecommendOpen(true),
      'open-model-config': () => setModelConfigOpen(true),
      'open-reverse-engineer': () => setReverseEngineerOpen(true),
      'open-cost-evaluation': ((e: CustomEvent) => {
        setCostPrefill(e.detail || '');
        setCostEvalOpen(true);
      }) as EventListener,
      'show-scaffold-result': ((e: CustomEvent) => {
        setScaffoldResult(e.detail);
        setScaffoldOpen(true);
      }) as EventListener,
    };

    Object.entries(handlers).forEach(([event, handler]) => {
      window.addEventListener(event, handler);
    });

    return () => {
      Object.entries(handlers).forEach(([event, handler]) => {
        window.removeEventListener(event, handler);
      });
    };
  }, []);

  const checkConfig = () => {
    getLLMConfig(SESSION_ID).then(res => {
      if (res.success && res.data) {
        setIsConfigured(!!res.data.has_key);
      }
    });
  };

  const handleOpenReverseEngineer = () => {
    setReverseEngineerOpen(true);
  };

  const handleOpenCostEvaluation = (scenario: string) => {
    setCostPrefill(scenario);
    setCostEvalOpen(true);
  };

  const handleShowScaffold = (result: ScaffoldResult) => {
    setScaffoldResult(result);
    setScaffoldOpen(true);
  };

  const handleConfigSaved = () => {
    checkConfig();
  };

  return (
    <>
      {/* 顶部导航栏 - 固定高度60px，flex布局 */}
      <header
        className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 gap-4"
        style={{ height: 'var(--topbar-height)', background: 'var(--bg-topbar)', borderBottom: '1px solid var(--border-color)', backdropFilter: 'blur(8px)' }}
      >
        {/* 左侧：Logo + 搜索框 */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Logo */}
          <a
            href="/"
            className="flex items-center gap-2 no-underline flex-shrink-0"
            style={{ textDecoration: 'none' }}
          >
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center flex-shrink-0">
              <Sparkles size={16} className="text-white" />
            </div>
            <span
              className="text-lg font-bold whitespace-nowrap hidden sm:inline"
              style={{ color: 'var(--text-primary)' }}
            >
              AI 导航站
            </span>
          </a>

          {/* 搜索框 */}
          <div
            className="flex items-center gap-2 px-3 py-2 rounded-xl border min-w-0 flex-1 max-w-md"
            style={{
              background: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
            }}
          >
            <Search size={16} style={{ color: 'var(--text-tertiary)', flexShrink: 0 }} />
            <input
              type="search"
              key={location.pathname}
              aria-label="全站搜索"
              placeholder="搜索 AI 工具..."
              className="bg-transparent border-none outline-none text-sm flex-1 min-w-0"
              style={{ color: 'var(--text-primary)' }}
              onKeyDown={e => {
                if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
                  const q = (e.target as HTMLInputElement).value.trim();
                  if (q) {
                    navigate(`/tools?search=${encodeURIComponent(q)}`);
                    e.currentTarget.value = '';
                  }
                }
              }}
            />
          </div>
        </div>

        {/* 右侧：功能按钮 */}
        <div className="flex items-center gap-2 flex-shrink-0">
          {/* AI 推荐按钮 */}
          <button
            onClick={() => setAiRecommendOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-semibold cursor-pointer
              bg-gradient-to-r from-indigo-500 to-purple-500 text-white
              hover:from-indigo-600 hover:to-purple-600 transition-all
              shadow-sm"
          >
            <Sparkles size={14} />
            <span className="hidden md:inline">AI 推荐</span>
          </button>

          {/* 反向解析 */}
          <button
            onClick={handleOpenReverseEngineer}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all
              border"
            style={{
              background: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
            title="反向解析探测器"
          >
            反向解析
          </button>

          {/* 成本评估 */}
          <button
            onClick={() => handleOpenCostEvaluation('')}
            className="hidden lg:flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-all
              border"
            style={{
              background: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
            title="算力成本评估"
          >
            成本评估
          </button>

          {/* 深色模式 */}
          <button
            onClick={onDarkModeToggle}
            className="w-8 h-8 rounded-lg flex items-center justify-center cursor-pointer transition-all border"
            style={{
              background: 'var(--bg-card)',
              borderColor: 'var(--border-color)',
              color: 'var(--text-secondary)',
            }}
            title={darkMode ? '切换亮色模式' : '切换深色模式'}
          >
            {darkMode ? <Sun size={15} /> : <Moon size={15} />}
          </button>
        </div>
      </header>

      {/* 占位元素，防止内容被fixed topbar遮挡 */}
      <div style={{ height: 'var(--topbar-height)' }} />

      {/* AI 推荐对话弹窗 */}
      <AIRecommendModal
        open={aiRecommendOpen}
        onClose={() => setAiRecommendOpen(false)}
        onOpenConfig={() => setModelConfigOpen(true)}
        onOpenReverseEngineer={handleOpenReverseEngineer}
        onOpenCostEvaluation={handleOpenCostEvaluation}
        onShowScaffold={handleShowScaffold}
      />

      {/* 模型配置弹窗 */}
      <ModelConfigModal
        open={modelConfigOpen}
        onClose={() => setModelConfigOpen(false)}
        onSaved={handleConfigSaved}
      />

      {/* 反向解析弹窗 */}
      <ReverseEngineerModal
        open={reverseEngineerOpen}
        onClose={() => setReverseEngineerOpen(false)}
        onOpenConfig={() => setModelConfigOpen(true)}
        isConfigured={isConfigured}
      />

      {/* 成本评估弹窗 */}
      <CostEvaluationModal
        open={costEvalOpen}
        onClose={() => { setCostEvalOpen(false); setCostPrefill(''); }}
        onOpenConfig={() => setModelConfigOpen(true)}
        isConfigured={isConfigured}
        prefillScenario={costPrefill}
      />

      {/* 脚手架结果展示弹窗 */}
      {scaffoldResult && (
        <ScaffoldResultModal
          open={scaffoldOpen}
          onClose={() => { setScaffoldOpen(false); setScaffoldResult(null); }}
          result={scaffoldResult}
        />
      )}
    </>
  );
}
