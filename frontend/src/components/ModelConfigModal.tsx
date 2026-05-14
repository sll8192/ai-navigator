import { useState, useEffect } from 'react';
import {
  X, Settings, CheckCircle, AlertCircle, Loader2,
  ExternalLink, Globe, Save, ChevronDown
} from 'lucide-react';
import { LLMProvider, LLMConfig } from '../types';
import { fetchLLMProviders, getLLMConfig, saveLLMConfig } from '../services/api';

const SESSION_ID = 'navigator_session';

interface ModelConfigModalProps {
  open: boolean;
  onClose: () => void;
  onSaved?: () => void; // 配置保存成功后的回调
}

export default function ModelConfigModal({ open, onClose, onSaved }: ModelConfigModalProps) {
  const [providers, setProviders] = useState<LLMProvider[]>([]);
  const [config, setConfig] = useState<LLMConfig | null>(null);
  const [selectedProvider, setSelectedProvider] = useState('mimo');
  const [selectedModel, setSelectedModel] = useState('');
  const [customModelInput, setCustomModelInput] = useState(''); // 手动输入模型名
  const [useCustomModel, setUseCustomModel] = useState(false); // 是否使用手动输入
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [customBaseUrl, setCustomBaseUrl] = useState('');
  const [customModelName, setCustomModelName] = useState('');
  const [saving, setSaving] = useState(false);
  const [configError, setConfigError] = useState('');
  const [configSuccess, setConfigSuccess] = useState(false);

  useEffect(() => {
    if (open) {
      fetchLLMProviders().then(res => {
        if (res.success) setProviders(res.data || []);
      });
      getLLMConfig(SESSION_ID).then(res => {
        if (res.success && res.data) {
          setConfig(res.data);
          setSelectedProvider(res.data.provider || 'mimo');
          setSelectedModel(res.data.model || '');
          if (res.data.custom_base_url) setCustomBaseUrl(res.data.custom_base_url);
          if (res.data.custom_model) {
            setCustomModelName(res.data.custom_model);
            setCustomModelInput(res.data.custom_model);
          }
        }
      });
      setConfigError('');
      setConfigSuccess(false);
      setApiKeyInput('');
      setUseCustomModel(false);
    }
  }, [open]);

  // 切换提供商时，设置默认模型
  useEffect(() => {
    if (selectedProvider === 'custom') return;
    const prov = providers.find(p => p.id === selectedProvider);
    if (prov && prov.default_model && !config?.model) {
      setSelectedModel(prov.default_model);
    }
  }, [selectedProvider, providers]);

  const currentProvider = providers.find(p => p.id === selectedProvider);

  const handleSave = async () => {
    setSaving(true);
    setConfigError('');
    setConfigSuccess(false);

    try {
      const isCustom = selectedProvider === 'custom';

      // 自定义提供商需要填写完整信息
      if (isCustom) {
        if (!customBaseUrl.trim() || !customModelName.trim() || !apiKeyInput.trim()) {
          setConfigError('请填写完整的自定义配置（API 地址、模型名称、API Key）');
          setSaving(false);
          return;
        }
      } else {
        if (!apiKeyInput.trim() && !config?.has_key) {
          setConfigError('请输入 API Key');
          setSaving(false);
          return;
        }
      }

      const modelToSave = isCustom
        ? customModelName.trim()
        : (useCustomModel ? customModelInput.trim() : selectedModel);

      if (!modelToSave) {
        setConfigError('请选择或输入模型名称');
        setSaving(false);
        return;
      }

      const res = await saveLLMConfig({
        provider: selectedProvider,
        model: modelToSave,
        api_key: apiKeyInput.trim() || (config as any)?.api_key || '',
        session_id: SESSION_ID,
        custom_base_url: customBaseUrl.trim(),
        custom_model: customModelName.trim(),
      });

      if (res.success && res.data?.valid) {
        setConfigSuccess(true);
        setConfig({
          provider: selectedProvider,
          model: modelToSave,
          has_key: true,
          key_preview: (apiKeyInput.trim() || '********').slice(0, 8) + '...',
          custom_base_url: customBaseUrl.trim(),
          custom_model: customModelName.trim(),
        });
        setApiKeyInput('');
        // 通知父组件刷新
        if (onSaved) onSaved();
        // 自动关闭
        setTimeout(() => {
          setConfigSuccess(false);
          onClose();
        }, 800);
      } else {
        setConfigError(res.message || '保存失败');
      }
    } catch {
      setConfigError('网络错误，请重试');
    } finally {
      setSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    }
    if (e.key === 'Escape') {
      onClose();
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[110] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative w-full max-w-lg mx-4 bg-white dark:bg-[#1e1e2e] rounded-2xl shadow-2xl
          border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden"
        style={{ maxHeight: '85vh' }}
        onKeyDown={handleKeyDown}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-gray-100 dark:border-gray-700/50 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-purple-500 flex items-center justify-center">
              <Settings size={17} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">模型配置</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">选择 AI 提供商和模型，输入 API Key</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full flex items-center justify-center
              text-gray-400 hover:text-gray-600 dark:hover:text-gray-200
              hover:bg-gray-200/50 dark:hover:bg-gray-600/50 transition-colors"
          >
            <X size={18} />
          </button>
        </div>

        {/* 内容区域 - 可滚动 */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">

          {/* 提供商选择 */}
          {selectedProvider !== 'custom' && (
            <div>
              <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">
                模型提供商
              </label>
              <div className="grid grid-cols-3 gap-2">
                {providers.filter(p => p.id !== 'custom').map(prov => (
                  <button
                    key={prov.id}
                    onClick={() => {
                      setSelectedProvider(prov.id);
                      setConfigError('');
                      setUseCustomModel(false);
                      setCustomModelInput('');
                    }}
                    className={`px-3 py-2.5 rounded-xl text-xs font-medium text-center transition-all border
                      ${selectedProvider === prov.id
                        ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 shadow-sm ring-1 ring-indigo-500/20'
                        : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-500 hover:shadow-sm'
                      }`}
                  >
                    {prov.name}
                  </button>
                ))}
                <button
                  onClick={() => {
                    setSelectedProvider('custom');
                    setConfigError('');
                  }}
                  className={`px-3 py-2.5 rounded-xl text-xs font-medium text-center transition-all border flex items-center justify-center gap-1.5
                    ${selectedProvider === 'custom'
                      ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-600 dark:text-gray-300 hover:border-gray-300 dark:hover:border-gray-500'
                    }`}
                >
                  <Globe size={12} /> 自定义
                </button>
              </div>
            </div>
          )}

          {/* 模型选择（非自定义提供商） */}
          {selectedProvider !== 'custom' && currentProvider && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">选择模型</label>
                <button
                  onClick={() => setUseCustomModel(!useCustomModel)}
                  className="text-xs text-indigo-500 hover:text-indigo-600 dark:hover:text-indigo-400 flex items-center gap-1 transition-colors"
                >
                  <Globe size={11} />
                  {useCustomModel ? '从列表选择' : '手动输入模型名'}
                </button>
              </div>

              {!useCustomModel ? (
                <div className="flex flex-wrap gap-2">
                  {currentProvider.models.map(m => (
                    <button
                      key={m.id}
                      onClick={() => {
                        setSelectedModel(m.id);
                        setConfigError('');
                      }}
                      className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-all border
                        ${selectedModel === m.id
                          ? 'border-indigo-500 bg-indigo-50 dark:bg-indigo-900/20 text-indigo-600 dark:text-indigo-400 ring-1 ring-indigo-500/20'
                          : 'border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-800 text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-500'
                        }`}
                    >
                      {m.name}
                    </button>
                  ))}
                </div>
              ) : (
                <div className="relative">
                  <input
                    type="text"
                    value={customModelInput}
                    onChange={e => { setCustomModelInput(e.target.value); setConfigError(''); setSelectedModel(''); }}
                    placeholder="输入模型名称，如 gpt-4.1、deepseek-v4-pro..."
                    onKeyDown={e => e.key === 'Enter' && handleSave()}
                    className="w-full h-10 px-4 rounded-xl text-sm border border-gray-300 dark:border-gray-600
                      bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400
                      focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                  />
                  <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5">
                    输入提供商支持的任意模型名称
                  </p>
                </div>
              )}
            </div>
          )}

          {/* 自定义提供商配置 */}
          {selectedProvider === 'custom' && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  OpenAI 兼容接口
                </label>
                <input
                  type="text"
                  value={customBaseUrl}
                  onChange={e => { setCustomBaseUrl(e.target.value); setConfigError(''); }}
                  placeholder="https://api.xxx.com/v1/chat/completions"
                  className="w-full h-10 px-4 rounded-xl text-sm border border-gray-300 dark:border-gray-600
                    bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400
                    focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>
              <div>
                <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-2">
                  模型名称
                </label>
                <input
                  type="text"
                  value={customModelName}
                  onChange={e => { setCustomModelName(e.target.value); setConfigError(''); }}
                  placeholder="如 my-model-v1"
                  className="w-full h-10 px-4 rounded-xl text-sm border border-gray-300 dark:border-gray-600
                    bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400
                    focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
                />
              </div>
            </div>
          )}

          {/* API Key 输入 */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">API Key</label>
              {config?.has_key && (
                <span className="text-xs text-emerald-500 flex items-center gap-1">
                  <CheckCircle size={12} /> 已配置
                </span>
              )}
            </div>
            <input
              type="password"
              value={apiKeyInput}
              onChange={e => { setApiKeyInput(e.target.value); setConfigError(''); }}
              placeholder={config?.has_key ? '留空则保留当前 Key' : '输入 API Key'}
              onKeyDown={e => e.key === 'Enter' && handleSave()}
              className="w-full h-10 px-4 rounded-xl text-sm border border-gray-300 dark:border-gray-600
                bg-white dark:bg-gray-800 text-gray-900 dark:text-white placeholder:text-gray-400
                focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500"
            />
            {currentProvider?.help_url && selectedProvider !== 'custom' && (
              <p className="text-xs text-gray-400 dark:text-gray-500 mt-2">
                前往{' '}
                <a href={currentProvider.help_url} target="_blank" rel="noopener noreferrer"
                   className="text-indigo-500 hover:underline inline-flex items-center gap-0.5">
                  {currentProvider.name} 开放平台 <ExternalLink size={10} />
                </a>
                {' '}获取 API Key
              </p>
            )}
          </div>

          {/* 当前配置状态 */}
          {config?.has_key && (
            <div className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200/50 dark:border-emerald-800/30">
              <div className="flex items-center gap-2 mb-1.5">
                <CheckCircle size={14} className="text-emerald-500" />
                <span className="text-xs font-semibold text-emerald-700 dark:text-emerald-400">当前已配置</span>
              </div>
              <p className="text-xs text-emerald-600 dark:text-emerald-400">
                提供商: {config.provider} | 模型: {config.model}
              </p>
              <p className="text-xs text-emerald-500/60 dark:text-emerald-400/60 mt-0.5">
                Key: {config.key_preview}
              </p>
            </div>
          )}

          {/* 错误提示 */}
          {configError && (
            <div className="flex items-start gap-2 p-3.5 rounded-xl bg-red-50 dark:bg-red-900/10 border border-red-200/50 dark:border-red-800/30">
              <AlertCircle size={14} className="text-red-500 mt-0.5 flex-shrink-0" />
              <p className="text-xs text-red-600 dark:text-red-400">{configError}</p>
            </div>
          )}

          {/* 成功提示 */}
          {configSuccess && (
            <div className="flex items-center gap-2 p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-900/10 border border-emerald-200/50 dark:border-emerald-800/30">
              <CheckCircle size={14} className="text-emerald-500" />
              <p className="text-xs text-emerald-600 dark:text-emerald-400 font-medium">配置保存成功！</p>
            </div>
          )}
        </div>

        {/* 底部按钮 */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-gray-100 dark:border-gray-700/50 bg-gray-50/50 dark:bg-gray-800/30 flex-shrink-0">
          <button
            onClick={onClose}
            className="px-5 py-2.5 rounded-xl text-sm font-medium
              text-gray-600 dark:text-gray-300
              hover:bg-gray-100 dark:hover:bg-gray-700
              transition-colors"
          >
            取消
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2.5 rounded-xl text-sm font-medium text-white
              bg-gradient-to-r from-indigo-500 to-purple-500
              hover:from-indigo-600 hover:to-purple-600
              disabled:opacity-50 disabled:cursor-not-allowed
              shadow-sm hover:shadow-md
              transition-all duration-200 flex items-center gap-2"
          >
            {saving ? (
              <><Loader2 size={15} className="animate-spin" /> 验证中...</>
            ) : (
              <><Save size={15} /> 保存配置</>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
