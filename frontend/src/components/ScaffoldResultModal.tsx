import { useState } from 'react';
import {
  X, FileCode2, Terminal, Download, Copy, Check,
  ChevronRight, FolderTree, Info, Rocket, AlertTriangle
} from 'lucide-react';
import { ScaffoldResult } from '../types';

interface ScaffoldResultModalProps {
  open: boolean;
  onClose: () => void;
  result: ScaffoldResult | null;
}

export default function ScaffoldResultModal({ open, onClose, result }: ScaffoldResultModalProps) {
  const [activeFile, setActiveFile] = useState(0);
  const [copiedFile, setCopiedFile] = useState<number | null>(null);

  if (!open || !result) return null;

  const files = result?.files ?? [];
  if (files.length === 0) return null;

  const handleCopy = async (idx: number) => {
    try {
      const content = files[idx]?.content ?? '';
      if (!content) return;
      await navigator.clipboard.writeText(content);
      setCopiedFile(idx);
      setTimeout(() => setCopiedFile(null), 2000);
    } catch { /* ignore */ }
  };

  const handleDownloadAll = () => {
    const allContent = files.map((f: any) => {
      return `# ============================================\n# 文件: ${f?.filename ?? 'unknown'}\n# ${f?.description ?? ''}\n# ============================================\n\n${f?.content ?? ''}`;
    }).join('\n\n');

    const blob = new Blob([allContent], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'scaffold-project.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSingle = (idx: number) => {
    const file = files[idx];
    if (!file) return;
    const blob = new Blob([file.content ?? ''], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = file.filename ?? 'file.txt';
    a.click();
    URL.revokeObjectURL(url);
  };

  const safeActiveFile = files[activeFile];

  return (
    <div className="fixed inset-0 z-[105] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={onClose} />

      <div
        className="relative w-full max-w-4xl mx-4 bg-white dark:bg-[#1e1e2e] rounded-2xl shadow-2xl
          border border-gray-200 dark:border-gray-700 flex flex-col overflow-hidden"
        style={{ height: 'min(90vh, 800px)' }}
      >
        {/* 标题栏 */}
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-gray-100 dark:border-gray-700/50
          bg-gradient-to-r from-emerald-50 to-teal-50 dark:from-emerald-900/20 dark:to-teal-900/20 flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-emerald-500 to-teal-500 flex items-center justify-center">
              <FileCode2 size={16} className="text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900 dark:text-white">{result.title || 'Vibe Coding 脚手架'}</h2>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                {files.length} 个文件 &middot; 一键复制到终端即可运行
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handleDownloadAll}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-all cursor-pointer
                bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-200 dark:border-emerald-700/50
                text-emerald-600 dark:text-emerald-400 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
            >
              <Download size={12} />
              全部下载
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

        {/* 顶部描述区 */}
        <div className="px-5 py-3 border-b border-gray-100 dark:border-gray-700/30 bg-gray-50/50 dark:bg-gray-800/20 flex-shrink-0">
          <p className="text-sm text-gray-600 dark:text-gray-300 leading-relaxed">{result.description ?? ''}</p>
          <div className="flex flex-wrap items-center gap-3 mt-2">
            {result.prerequisites && result.prerequisites.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs text-amber-600 dark:text-amber-400">
                <AlertTriangle size={12} />
                <span>前置条件: {result.prerequisites.join(', ')}</span>
              </div>
            )}
            {result.quick_start && (
              <div className="flex items-center gap-1.5 text-xs text-emerald-600 dark:text-emerald-400">
                <Rocket size={12} />
                <span className="font-medium">快速启动: {result.quick_start}</span>
              </div>
            )}
          </div>
          {result.notes && (
            <p className="text-xs text-gray-400 dark:text-gray-500 mt-1.5 flex items-start gap-1">
              <Info size={11} className="mt-0.5 flex-shrink-0" />
              {result.notes}
            </p>
          )}
        </div>

        <div className="flex flex-1 overflow-hidden">
          {/* 文件列表侧栏 */}
          <div className="w-56 flex-shrink-0 border-r border-gray-100 dark:border-gray-700/50 bg-gray-50/80 dark:bg-gray-800/30 overflow-y-auto">
            <div className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-gray-400 dark:text-gray-500 uppercase tracking-wide border-b border-gray-100 dark:border-gray-700/30">
              <FolderTree size={12} />
              <span>文件列表</span>
            </div>
            {files.map((file: any, i: number) => (
              <button
                key={i}
                onClick={() => setActiveFile(i)}
                className={`w-full flex items-center gap-2 px-4 py-2.5 text-sm text-left transition-all duration-150 border-l-2
                  ${i === activeFile
                    ? 'bg-white dark:bg-[#252535] border-emerald-500 text-emerald-700 dark:text-emerald-400 font-medium'
                    : 'border-transparent text-gray-600 dark:text-gray-400 hover:bg-white/60 dark:hover:bg-gray-800/50 hover:text-gray-900 dark:hover:text-gray-200'
                  }`}
              >
                <FileCode2 size={14} className="flex-shrink-0 opacity-60" />
                <span className="truncate">{file?.filename ?? `file-${i + 1}`}</span>
                {i === activeFile && <ChevronRight size={12} className="ml-auto opacity-50" />}
              </button>
            ))}
          </div>

          {/* 代码展示区 */}
          <div className="flex-1 flex flex-col overflow-hidden">
            {/* 文件标题栏 */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-gray-700/30 bg-gray-50 dark:bg-gray-800/40 flex-shrink-0">
              <div className="flex items-center gap-2">
                <Terminal size={13} className="text-gray-400" />
                <span className="text-sm font-medium text-gray-700 dark:text-gray-300">
                  {safeActiveFile?.filename ?? ''}
                </span>
                {safeActiveFile?.description && (
                  <span className="text-xs text-gray-400 dark:text-gray-500 ml-2">
                    — {safeActiveFile.description}
                  </span>
                )}
              </div>
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleCopy(activeFile)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer
                    bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  {copiedFile === activeFile ? (
                    <><Check size={11} className="text-emerald-500" /> 已复制</>
                  ) : (
                    <><Copy size={11} /> 复制</>
                  )}
                </button>
                <button
                  onClick={() => handleDownloadSingle(activeFile)}
                  className="flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-all cursor-pointer
                    bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600"
                >
                  <Download size={11} /> 下载
                </button>
              </div>
            </div>

            {/* 代码内容 */}
            <div className="flex-1 overflow-auto bg-[#fafafa] dark:bg-[#0d0d1a] p-4">
              <pre className="text-sm leading-relaxed font-mono whitespace-pre text-gray-800 dark:text-gray-200">
                <code>{safeActiveFile?.content ?? '// 文件内容为空'}</code>
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
