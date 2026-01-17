'use client';

import { useState } from 'react';
import type { Persona } from '@/lib/types';

interface SettingsModalProps {
  personas: Persona[];
  defaultPersonaId: string;
  onClose: () => void;
  onEditPersona: (persona: Persona) => void;
  onDeletePersona: (personaId: string) => void;
  onSetDefault: (personaId: string) => void;
  onExport: () => void;
  onImport: (file: File) => void;
}

const ICON_OPTIONS = ['🏢', '💼', '🏠', '📚', '⚡', '🎯', '🚀', '💡', '🎨', '🔧', '📝', '🎮'];

export default function SettingsModal({
  personas,
  defaultPersonaId,
  onClose,
  onEditPersona,
  onDeletePersona,
  onSetDefault,
  onExport,
  onImport,
}: SettingsModalProps) {
  const [activeTab, setActiveTab] = useState<'personas' | 'general' | 'export'>('personas');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [editIcon, setEditIcon] = useState('');
  const [showIconPicker, setShowIconPicker] = useState(false);

  const handleEdit = (persona: Persona) => {
    setEditingId(persona.id);
    setEditName(persona.name);
    setEditIcon(persona.icon);
  };

  const handleSaveEdit = () => {
    if (editingId && editName.trim()) {
      const persona = personas.find(p => p.id === editingId);
      if (persona) {
        onEditPersona({ ...persona, name: editName.trim(), icon: editIcon });
      }
      setEditingId(null);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onImport(file);
      e.target.value = ''; // Reset input
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={onClose}>
      <div 
        className="bg-[#4a3d32] border-4 border-[#6b5b4f] rounded-lg p-6 max-w-3xl w-full max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-2xl font-bold text-[#f5f0e6] font-mono uppercase tracking-wider">
            Settings
          </h2>
          <button
            onClick={onClose}
            className="text-[#f5f0e6] hover:text-[#d4a574] text-2xl font-bold w-8 h-8 flex items-center justify-center"
          >
            ×
          </button>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 border-b-2 border-[#6b5b4f]">
          <button
            onClick={() => setActiveTab('personas')}
            className={`px-4 py-2 font-mono font-bold uppercase transition-colors ${
              activeTab === 'personas'
                ? 'text-[#d4a574] border-b-2 border-[#d4a574] -mb-[2px]'
                : 'text-[#6b5b4f] hover:text-[#f5f0e6]'
            }`}
          >
            Personas
          </button>
          <button
            onClick={() => setActiveTab('general')}
            className={`px-4 py-2 font-mono font-bold uppercase transition-colors ${
              activeTab === 'general'
                ? 'text-[#d4a574] border-b-2 border-[#d4a574] -mb-[2px]'
                : 'text-[#6b5b4f] hover:text-[#f5f0e6]'
            }`}
          >
            General
          </button>
          <button
            onClick={() => setActiveTab('export')}
            className={`px-4 py-2 font-mono font-bold uppercase transition-colors ${
              activeTab === 'export'
                ? 'text-[#d4a574] border-b-2 border-[#d4a574] -mb-[2px]'
                : 'text-[#6b5b4f] hover:text-[#f5f0e6]'
            }`}
          >
            Export/Import
          </button>
        </div>

        {/* Personas Tab */}
        {activeTab === 'personas' && (
          <div className="space-y-4">
            {personas.map((persona) => (
              <div
                key={persona.id}
                className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-4"
              >
                {editingId === persona.id ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <button
                          onClick={() => setShowIconPicker(!showIconPicker)}
                          className="w-12 h-12 text-3xl bg-[#4a3d32] border-2 border-[#6b5b4f] rounded hover:border-[#d4a574] transition-colors flex items-center justify-center"
                        >
                          {editIcon}
                        </button>
                        
                        {showIconPicker && (
                          <div className="absolute top-full left-0 mt-2 bg-[#4a3d32] border-2 border-[#6b5b4f] rounded p-2 grid grid-cols-4 gap-2 z-10 shadow-xl">
                            {ICON_OPTIONS.map((icon) => (
                              <button
                                key={icon}
                                onClick={() => {
                                  setEditIcon(icon);
                                  setShowIconPicker(false);
                                }}
                                className="w-10 h-10 text-2xl hover:bg-[#6b5b4f] rounded transition-colors"
                              >
                                {icon}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      <input
                        type="text"
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="flex-1 bg-[#f5f0e6] border-2 border-[#6b5b4f] rounded px-3 py-2 text-[#2b2b2b] font-mono focus:outline-none focus:border-[#d4a574]"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={handleSaveEdit}
                        className="px-4 py-2 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono text-sm uppercase hover:scale-105 transition-transform"
                      >
                        Save
                      </button>
                      <button
                        onClick={() => setEditingId(null)}
                        className="px-4 py-2 bg-[#6b5b4f] text-[#f5f0e6] border-2 border-[#4a3d32] rounded font-bold font-mono text-sm uppercase hover:scale-105 transition-transform"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <span className="text-4xl">{persona.icon}</span>
                      <div>
                        <div className="text-[#f5f0e6] font-mono font-bold text-lg">
                          {persona.name}
                        </div>
                        {persona.id === defaultPersonaId && (
                          <div className="text-[#d4a574] font-mono text-xs">
                            DEFAULT
                          </div>
                        )}
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <button
                        onClick={() => handleEdit(persona)}
                        className="px-3 py-1 bg-[#6b5b4f] text-[#f5f0e6] border-2 border-[#4a3d32] rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                      >
                        Edit
                      </button>
                        <button
                          onClick={() => onDeletePersona(persona.id)}
                          className="px-3 py-1 bg-red-800 text-white border-2 border-red-900 rounded font-bold font-mono text-xs uppercase hover:scale-105 transition-transform"
                        >
                          Delete
                        </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}

        {/* General Tab */}
        {activeTab === 'general' && (
          <div className="space-y-6">
            <div>
              <label className="block text-[#d4a574] font-mono text-sm mb-3">
                Default Persona (for triage)
              </label>
              <div className="space-y-2">
                {personas.map((persona) => (
                  <button
                    key={persona.id}
                    onClick={() => onSetDefault(persona.id)}
                    className={`w-full p-3 rounded border-2 transition-all text-left ${
                      persona.id === defaultPersonaId
                        ? 'bg-[#d4a574] border-[#f5f0e6]'
                        : 'bg-[#2a1f1b] border-[#6b5b4f] hover:border-[#d4a574]'
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="text-2xl">{persona.icon}</span>
                      <span className={`font-mono font-bold ${
                        persona.id === defaultPersonaId ? 'text-[#2b2b2b]' : 'text-[#f5f0e6]'
                      }`}>
                        {persona.name}
                      </span>
                      {persona.id === defaultPersonaId && (
                        <span className="ml-auto text-[#2b2b2b] font-mono text-sm">✓</span>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-[#2a1f1b] border-2 border-[#6b5b4f] rounded p-4">
              <div className="text-[#f5f0e6] font-mono font-bold mb-2">App Version</div>
              <div className="text-[#d4a574] font-mono text-sm">Taskly MVP v1.0</div>
            </div>
          </div>
        )}

        {/* Export/Import Tab */}
        {activeTab === 'export' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-[#d4a574] font-mono font-bold mb-3">Export Data</h3>
              <p className="text-[#f5f0e6] font-mono text-sm mb-4">
                Download all your tasks, personas, and settings as a JSON file.
              </p>
              <button
                onClick={onExport}
                className="px-6 py-3 bg-[#d4a574] text-[#2b2b2b] border-2 border-[#6b5b4f] rounded font-bold font-mono uppercase hover:scale-105 transition-transform"
              >
                Export All Data
              </button>
            </div>

            <div className="border-t-2 border-[#6b5b4f] pt-6">
              <h3 className="text-[#d4a574] font-mono font-bold mb-3">Import Data</h3>
              <p className="text-[#f5f0e6] font-mono text-sm mb-4">
                Import a previously exported JSON file. This will replace all current data.
              </p>
              <label className="inline-block px-6 py-3 bg-[#6b5b4f] text-[#f5f0e6] border-2 border-[#4a3d32] rounded font-bold font-mono uppercase hover:scale-105 transition-transform cursor-pointer">
                Choose File
                <input
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileSelect}
                  className="hidden"
                />
              </label>
              <p className="text-[#6b5b4f] font-mono text-xs mt-2">
                ⚠️ Warning: This will replace all current data. Export first as backup!
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

