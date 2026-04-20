import React from 'react';
import { AlertCircle, X, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

interface ConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning' | 'info';
  isLoading?: boolean;
}

const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = "Confirmer",
  cancelLabel = "Annuler",
  variant = 'danger',
  isLoading = false
}) => {
  const themes = {
    danger: {
      iconBg: 'bg-red-50 text-red-600',
      btn: 'bg-red-600 hover:bg-red-700 shadow-red-900/20',
      ring: 'focus:ring-red-500/20'
    },
    warning: {
      iconBg: 'bg-amber-50 text-amber-600',
      btn: 'bg-amber-500 hover:bg-amber-600 shadow-amber-900/20',
      ring: 'focus:ring-amber-500/20'
    },
    info: {
      iconBg: 'bg-indigo-50 text-indigo-600',
      btn: 'bg-primary hover:bg-indigo-700 shadow-indigo-900/20',
      ring: 'focus:ring-indigo-500/20'
    }
  };

  const theme = themes[variant];

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={isLoading ? undefined : onClose}
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
          />
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className="relative w-full max-w-md bg-white rounded-[2.5rem] shadow-2xl overflow-hidden p-8 space-y-6"
          >
            <div className="flex flex-col items-center text-center space-y-4">
              <div className={`p-4 rounded-full ${theme.iconBg}`}>
                <AlertCircle className="h-8 w-8" />
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-black text-text-main tracking-tight uppercase leading-tight">{title}</h3>
                <p className="text-text-muted text-sm font-medium leading-relaxed">
                  {message}
                </p>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <button
                disabled={isLoading}
                onClick={onClose}
                className="flex-1 px-6 py-4 rounded-2xl border border-border-base text-xs font-black uppercase tracking-widest text-text-muted hover:bg-gray-50 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {cancelLabel}
              </button>
              <button
                disabled={isLoading}
                onClick={onConfirm}
                className={`flex-1 px-6 py-4 rounded-2xl text-xs font-black uppercase tracking-widest text-white shadow-lg transition-all active:scale-[0.98] disabled:opacity-50 flex items-center justify-center gap-2 ${theme.btn}`}
              >
                {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : confirmLabel}
              </button>
            </div>

            {!isLoading && (
              <button 
                onClick={onClose}
                className="absolute top-4 right-4 p-2 text-text-muted hover:bg-gray-100 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};

export default ConfirmationModal;
