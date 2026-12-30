import { CompareButton } from './Comparison';
import { Link } from 'react-router';
import FavoriteButton from './FavoriteButton';
import { Tool } from '../types';

function getInitial(name: string) {
  return name.charAt(0).toUpperCase();
}

function getToolColor(name: string) {
  const colors = [
    'bg-indigo-100 text-indigo-600',
    'bg-blue-100 text-blue-600',
    'bg-emerald-100 text-emerald-600',
    'bg-purple-100 text-purple-600',
    'bg-orange-100 text-orange-600',
    'bg-pink-100 text-pink-600',
    'bg-cyan-100 text-cyan-600',
    'bg-rose-100 text-rose-600',
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = name.charCodeAt(i) + ((hash << 5) - hash);
  }
  return colors[Math.abs(hash) % colors.length];
}

interface ToolCardProps {
  tool: Tool;
}

export default function ToolCard({ tool }: ToolCardProps) {
  const toolId = tool.id || encodeURIComponent(tool.name);

  return (
    <article className="group flex items-center rounded-xl pr-2 bg-[var(--bg-card)]
      border border-[var(--border-light)] shadow-[var(--shadow-sm)]
      hover:shadow-[var(--shadow-md)] hover:border-[var(--border-color)] transition-all">
      <Link to={`/tool/${toolId}`} className="flex flex-1 min-w-0 items-center gap-3 p-4 pr-1">
        {/* Logo */}
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0 text-xl font-bold
          ${tool.image ? '' : getToolColor(tool.name)}`}
        >
          {tool.image ? (
            <img
              loading="lazy"
              src={tool.image}
              alt={tool.name}
              className="w-full h-full rounded-xl object-cover"
              onError={(e) => {
                (e.target as HTMLImageElement).style.display = 'none';
                (e.target as HTMLImageElement).nextElementSibling?.classList.remove('hidden');
              }}
            />
          ) : null}
          <span className={`text-xl font-bold ${tool.image ? 'hidden' : ''}`}>
            {getInitial(tool.name)}
          </span>
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-base font-bold text-[var(--text-primary)] truncate group-hover:text-[var(--color-primary)] transition-colors">
            {tool.name}
          </h3>
          <p className="text-sm text-[var(--text-secondary)] mt-1 line-clamp-1 leading-relaxed">
            {tool.description}
          </p>
        </div>
      </Link>
      <CompareButton tool={tool} />
      <FavoriteButton tool={tool} />
    </article>
  );
}
