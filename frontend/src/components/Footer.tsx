import { Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-[var(--border-color)] py-8 px-6 text-center"
      style={{ background: 'var(--bg-sidebar)' }}>
      <p className="text-sm text-[var(--text-tertiary)] flex items-center justify-center gap-1.5">
        用 <Heart size={14} className="text-red-400 inline" /> 构建 &middot; AI 工具导航
      </p>
    </footer>
  );
}
