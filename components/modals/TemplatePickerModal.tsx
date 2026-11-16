'use client';

import { useState } from 'react';
import { taskTemplates, getTemplatesByCategory, type TaskTemplate } from '@/lib/taskTemplates';
import type { Persona } from '@/lib/types';

interface TemplatePickerModalProps {
  onClose: () => void;
  onSelectTemplate: (template: TaskTemplate) => void;
}

export default function TemplatePickerModal({ onClose, onSelectTemplate }: TemplatePickerModalProps) {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const templatesByCategory = getTemplatesByCategory();
  
  const categories = [
    { id: 'all', name: 'All Templates', icon: '📋' },
    { id: 'meeting', name: 'Meetings', icon: '👔' },
    { id: 'development', name: 'Development', icon: '💻' },
    { id: 'operations', name: 'Operations', icon: '⚙️' },
    { id: 'documentation', name: 'Documentation', icon: '📝' },
    { id: 'planning', name: 'Planning', icon: '📐' },
  ];

  const filteredTemplates = selectedCategory === 'all' 
    ? taskTemplates 
    : templatesByCategory[selectedCategory] || [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <div className="bg-[#2a1f1b] border-4 border-[#6b5b4f] w-full max-w-4xl max-h-[80vh] flex flex-col"
        style={{ imageRendering: 'pixelated' }}
      >
        {/* Header */}
        <div className="flex-shrink-0 p-4 border-b-2 border-[#6b5b4f] flex items-center justify-between">
          <h2 className="text-2xl font-bold text-[#d4a574] font-mono uppercase tracking-wider">
            📋 Task Templates
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Category Tabs */}
        <div className="flex-shrink-0 p-4 border-b-2 border-[#6b5b4f] bg-[#2b2b2b]">
          <div className="flex gap-2 flex-wrap">
            {categories.map(cat => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded font-mono text-sm uppercase transition-all border-2 ${
                  selectedCategory === cat.id
                    ? 'bg-[#d4a574] text-[#2b2b2b] border-[#d4a574]'
                    : 'bg-[#2a1f1b] text-[#f5f0e6] border-[#6b5b4f] hover:border-[#d4a574]'
                }`}
              >
                {cat.icon} {cat.name}
              </button>
            ))}
          </div>
        </div>

        {/* Templates Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTemplates.map(template => (
              <button
                key={template.id}
                onClick={() => onSelectTemplate(template)}
                className="bg-[#4a3d32] border-2 border-[#6b5b4f] rounded p-4 text-left hover:border-[#d4a574] hover:scale-105 transition-all"
              >
                <div className="flex items-start gap-3 mb-2">
                  <span className="text-3xl">{template.icon}</span>
                  <div className="flex-1">
                    <div className="text-[#f5f0e6] font-mono font-bold mb-1">
                      {template.name}
                    </div>
                    <div className="text-[#d4a574] font-mono text-xs mb-2">
                      {template.title}
                    </div>
                  </div>
                </div>
                
                {template.note && (
                  <div className="text-[#6b5b4f] font-mono text-xs mb-3 line-clamp-2">
                    {template.note}
                  </div>
                )}
                
                <div className="flex flex-wrap gap-1 mb-2">
                  {template.tags.slice(0, 3).map((tag, i) => (
                    <span 
                      key={i}
                      className="text-xs bg-[#2a1f1b] text-[#d4a574] px-2 py-0.5 rounded font-mono"
                    >
                      {tag}
                    </span>
                  ))}
                  {template.tags.length > 3 && (
                    <span className="text-xs text-[#6b5b4f] font-mono">
                      +{template.tags.length - 3}
                    </span>
                  )}
                </div>
                
                <div className="flex items-center gap-2">
                  <span className={`text-xs font-mono px-2 py-0.5 rounded ${
                    template.priority === 'high' 
                      ? 'bg-red-900 text-red-200' 
                      : template.priority === 'medium'
                      ? 'bg-yellow-900 text-yellow-200'
                      : 'bg-blue-900 text-blue-200'
                  }`}>
                    {template.priority.toUpperCase()}
                  </span>
                </div>
              </button>
            ))}
          </div>

          {filteredTemplates.length === 0 && (
            <div className="text-center text-[#6b5b4f] font-mono py-8">
              No templates in this category
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex-shrink-0 p-4 border-t-2 border-[#6b5b4f] bg-[#2b2b2b]">
          <div className="text-[#6b5b4f] text-xs font-mono text-center">
            Click a template to use it • Press Esc to cancel
          </div>
        </div>
      </div>
    </div>
  );
}




