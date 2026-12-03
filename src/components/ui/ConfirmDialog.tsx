import React from 'react';
import { AlertTriangle } from 'lucide-react';
import { Modal } from './Modal';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onClose,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  danger = true,
}) => {
  return (
    <Modal open={open} onClose={onClose} title={title} maxWidth="sm">
      <div className="flex items-start gap-3.5">
        <div
          className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${
            danger ? 'bg-red-50 text-red-600' : 'bg-[#6DB6F4]/15 text-[#3592E8]'
          }`}
        >
          <AlertTriangle className="w-5 h-5" />
        </div>
        <p className="text-sm text-[#1A120F]/75 leading-relaxed">{message}</p>
      </div>
      <div className="flex justify-end gap-2.5 mt-6">
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 rounded-full text-sm font-medium bg-[#F6F7F9] hover:bg-black/10 text-[#1A120F] transition-colors"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onClose();
          }}
          className={`px-5 py-2 rounded-full text-sm font-semibold text-white transition-colors ${
            danger ? 'bg-red-600 hover:bg-red-700' : 'bg-[#1A120F] hover:bg-[#2d201b]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};
