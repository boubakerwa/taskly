'use client';

interface ConfirmDialogProps {
  message: string;
  onConfirm: () => void;
  onCancel: () => void;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

export default function ConfirmDialog({
  message,
  onConfirm,
  onCancel,
  confirmText = 'Confirm',
  cancelText = 'Cancel',
  type = 'info',
}: ConfirmDialogProps) {
  const typeStyles = {
    danger: 'border-red-600',
    warning: 'border-yellow-600',
    info: 'border-blue-600',
  };

  const confirmButtonStyles = {
    danger: 'bg-red-600 hover:bg-red-700 border-red-700',
    warning: 'bg-yellow-600 hover:bg-yellow-700 border-yellow-700',
    info: 'bg-blue-600 hover:bg-blue-700 border-blue-700',
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center p-4 z-50" onClick={onCancel}>
      <div 
        className={`bg-[#4a3d32] border-4 ${typeStyles[type]} rounded-lg p-6 max-w-md w-full shadow-2xl`}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4">
          <p className="text-[#f5f0e6] font-mono text-lg">{message}</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={onCancel}
            className="flex-1 px-6 py-3 bg-transparent border-2 border-[#f5f0e6] text-[#f5f0e6] rounded font-bold font-mono uppercase hover:bg-[#f5f0e6] hover:text-[#2b2b2b] transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            className={`flex-1 px-6 py-3 text-white border-2 rounded font-bold font-mono uppercase transition-all ${confirmButtonStyles[type]}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}




