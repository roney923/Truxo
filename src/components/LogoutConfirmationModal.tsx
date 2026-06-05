import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { LogOut, X } from 'lucide-react';

interface LogoutConfirmationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onConfirm: () => void;
}

export default function LogoutConfirmationModal({
  isOpen,
  onClose,
  onConfirm
}: LogoutConfirmationModalProps) {
  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4">
          {/* Backdrop with motion */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={onClose}
            className="absolute inset-0 bg-black/85 backdrop-blur-md"
          />

          {/* Modal content box with motion */}
          <motion.div
            initial={{ scale: 0.95, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0.95, opacity: 0 }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            className="relative w-full max-w-sm bg-zinc-950 border border-zinc-850 rounded-2xl overflow-hidden shadow-2xl z-10"
          >
            {/* Elegant Brand Top Accent Bar */}
            <div className="h-1 bg-gradient-to-r from-amber-500 via-amber-300 to-amber-600" />

            <div className="p-6 text-left">
              {/* Header */}
              <div className="flex justify-between items-center mb-5">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-black bg-amber-500 font-extrabold px-2.5 py-0.5 rounded text-[11px] tracking-widest">TRUXO</span>
                  <span className="text-[9px] text-zinc-450 font-bold uppercase tracking-wider">Identity Core</span>
                </div>
                <button
                  onClick={onClose}
                  className="text-zinc-500 hover:text-white transition-colors cursor-pointer"
                  aria-label="Close Confirmation Modal"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Icon & Description Body */}
              <div className="flex gap-4 items-start mb-6">
                <div className="p-3 bg-amber-500/10 border border-amber-500/25 rounded-2xl text-amber-500 shrink-0">
                  <LogOut className="w-5 h-5" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-white text-sm font-bold font-sans">Are you sure you want to log out?</h3>
                  <p className="text-zinc-400 text-[11px] leading-relaxed font-sans">
                    You will need to sign in again to access empty return trip bookings, live fleet trackers, driver coordinates, and messaging channels.
                  </p>
                </div>
              </div>

              {/* Interactive buttons row */}
              <div className="flex gap-2 justify-end pt-2 border-t border-zinc-900">
                <button
                  type="button"
                  onClick={onClose}
                  className="bg-zinc-900 hover:bg-zinc-850 text-zinc-300 font-bold text-xs py-2 px-4 rounded-lg border border-zinc-800 transition-all cursor-pointer font-sans"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={onConfirm}
                  className="bg-amber-500 hover:bg-amber-600 text-black font-extrabold text-xs py-2 px-5 rounded-lg transition-all flex items-center gap-1 cursor-pointer font-sans"
                >
                  Yes, Log Out
                </button>
              </div>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
