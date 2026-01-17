'use client';

import { useState, useRef, useEffect } from 'react';

interface DropZoneProps {
  onDrop: (taskId: string) => void;
  children: React.ReactNode;
  label?: string;
  icon?: string;
  highlight?: boolean;
}

export default function DropZone({ onDrop, children, label, icon, highlight = false }: DropZoneProps) {
  const [isDragOver, setIsDragOver] = useState(false);
  const dragCounter = useRef(0);
  const dropZoneRef = useRef<HTMLDivElement>(null);
  
  // Debug: Log when component mounts
  useEffect(() => {
    console.log('DropZone mounted:', { label, hasOnDrop: !!onDrop });
  }, [label, onDrop]);

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    console.log('🔄 DropZone dragOver:', { 
      types: Array.from(e.dataTransfer.types),
      hasTextPlain: e.dataTransfer.types.includes('text/plain'),
      label
    });
    // Only allow drop if we have the right data type
    if (e.dataTransfer.types.includes('text/plain')) {
      setIsDragOver(true);
    }
  };

  const handleDragEnter = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current++;
    console.log('✅ DropZone dragEnter:', { 
      types: Array.from(e.dataTransfer.types), 
      counter: dragCounter.current,
      label
    });
    // Always set drag over - types might not be available yet in dragEnter
    setIsDragOver(true);
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    dragCounter.current--;
    console.log('👋 DropZone dragLeave:', { counter: dragCounter.current, label });
    if (dragCounter.current === 0) {
      setIsDragOver(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    dragCounter.current = 0;
    
    const taskId = e.dataTransfer.getData('text/plain');
    console.log('🎯 DropZone handleDrop:', { taskId, hasOnDrop: !!onDrop, label });
    if (taskId && onDrop) {
      console.log('✅ Calling onDrop with taskId:', taskId);
      onDrop(taskId);
    } else {
      console.warn('⚠️ Drop failed:', { taskId, hasOnDrop: !!onDrop });
    }
  };

  return (
    <div
      ref={dropZoneRef}
      onDragEnter={handleDragEnter}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      onMouseEnter={() => console.log('DropZone mouseEnter:', label)}
      className={`relative transition-all rounded min-h-[100px] p-1 ${
        isDragOver
          ? 'ring-4 ring-[#d4a574] bg-[#4a3d32]'
          : highlight
          ? 'ring-2 ring-[#6b5b4f] bg-[#3a2f2b]'
          : ''
      }`}
    >
      {isDragOver && label && (
        <div className="absolute inset-0 z-50 flex items-center justify-center bg-[#2b2b2b]/90 pointer-events-none rounded">
          <div className="text-center">
            {icon && <div className="text-6xl mb-2">{icon}</div>}
            <div className="text-[#d4a574] font-mono font-bold text-lg uppercase">
              {label}
            </div>
          </div>
        </div>
      )}
      {children}
    </div>
  );
}

