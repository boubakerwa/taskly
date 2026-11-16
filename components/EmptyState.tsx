'use client';

interface EmptyStateProps {
  icon: string;
  title: string;
  description: string;
  action?: {
    label: string;
    onClick: () => void;
    shortcut?: string;
  };
  variant?: 'default' | 'subtle';
}

export default function EmptyState({ 
  icon, 
  title, 
  description, 
  action,
  variant = 'default'
}: EmptyStateProps) {
  return (
    <div className={`text-center py-8 px-4 ${variant === 'subtle' ? 'opacity-70' : ''}`}>
      <div className="text-6xl mb-4">{icon}</div>
      <h3 className="text-[#d4a574] font-mono font-bold text-lg mb-2">
        {title}
      </h3>
      <p className="text-[#6b5b4f] font-mono text-sm mb-4 max-w-sm mx-auto">
        {description}
      </p>
      {action && (
        <button
          onClick={action.onClick}
          className="retro-button inline-flex items-center gap-2"
        >
          {action.label}
          {action.shortcut && (
            <span className="text-xs opacity-70">
              ({action.shortcut})
            </span>
          )}
        </button>
      )}
    </div>
  );
}




