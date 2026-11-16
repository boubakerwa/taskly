'use client';

interface KeyboardShortcutsHelpProps {
  onClose: () => void;
}

export default function KeyboardShortcutsHelp({ onClose }: KeyboardShortcutsHelpProps) {
  const shortcuts = [
    { category: 'Navigation', items: [
      { key: 'A', description: 'Add new task' },
      { key: 'T', description: 'Open Today view' },
      { key: 'L', description: 'Open All Tasks list' },
      { key: 'S', description: 'Open Settings' },
      { key: 'D', description: 'Daily standup' },
      { key: 'B', description: 'Batch triage inbox' },
      { key: 'M', description: 'Toggle menu' },
      { key: '/', description: 'Focus quick add input' },
      { key: 'Esc', description: 'Close modal / Clear selection' },
    ]},
    { category: 'Task Actions (Select task first)', items: [
      { key: 'E', description: 'Edit selected task' },
      { key: 'P', description: 'Pin/Unpin selected task' },
      { key: 'Del', description: 'Delete selected task' },
      { key: '1-9', description: 'Assign to persona #' },
    ]},
    { category: 'In Add Task Modal', items: [
      { key: 'T', description: 'Open template picker' },
      { key: '0', description: 'Assign to Inbox' },
      { key: '1-9', description: 'Quick-assign to persona' },
      { key: 'Ctrl+Enter', description: 'Save task' },
    ]},
  ];

  return (
    <div 
      className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4"
      onClick={onClose}
    >
      <div 
        className="bg-[#2a1f1b] border-4 border-[#6b5b4f] max-w-3xl w-full max-h-[80vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
        style={{ imageRendering: 'pixelated' }}
      >
        {/* Header */}
        <div className="p-4 border-b-2 border-[#6b5b4f] flex items-center justify-between sticky top-0 bg-[#2a1f1b]">
          <h2 className="text-2xl font-bold text-[#d4a574] font-mono uppercase tracking-wider">
            ⌨️ Keyboard Shortcuts
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Shortcuts List */}
        <div className="p-6 space-y-6">
          {shortcuts.map(({ category, items }) => (
            <div key={category}>
              <h3 className="text-[#d4a574] font-mono font-bold text-lg mb-3 uppercase">
                {category}
              </h3>
              <div className="space-y-2">
                {items.map(({ key, description }) => (
                  <div 
                    key={key}
                    className="flex items-center justify-between bg-[#4a3d32] border border-[#6b5b4f] rounded p-3"
                  >
                    <span className="text-[#f5f0e6] font-mono text-sm">
                      {description}
                    </span>
                    <kbd className="px-3 py-1 bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded text-[#d4a574] font-mono text-sm font-bold min-w-[60px] text-center">
                      {key}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="p-4 border-t-2 border-[#6b5b4f] bg-[#2b2b2b]">
          <div className="text-[#6b5b4f] text-xs font-mono text-center">
            Press <kbd className="px-2 py-0.5 bg-[#2a1f1b] border border-[#6b5b4f] rounded text-[#d4a574]">?</kbd> or <kbd className="px-2 py-0.5 bg-[#2a1f1b] border border-[#6b5b4f] rounded text-[#d4a574]">Esc</kbd> to close
          </div>
        </div>
      </div>
    </div>
  );
}




