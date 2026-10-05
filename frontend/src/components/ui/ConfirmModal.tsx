import React from 'react';
import { useConfirmStore } from '../../store/confirmStore';
import { Modal } from './Modal';
import { Button } from './Button';
import { AlertTriangle, AlertCircle, HelpCircle } from 'lucide-react';

export const ConfirmModal: React.FC = () => {
  const { isOpen, options, handleConfirm, handleCancel } = useConfirmStore();

  if (!isOpen) return null;

  const icons = {
    danger: (
      <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-500 flex items-center justify-center border border-rose-100">
        <AlertCircle className="w-6 h-6" />
      </div>
    ),
    warning: (
      <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center border border-amber-100">
        <AlertTriangle className="w-6 h-6" />
      </div>
    ),
    info: (
      <div className="w-12 h-12 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
        <HelpCircle className="w-6 h-6" />
      </div>
    )
  };

  const confirmButtonClass =
    options.type === 'danger'
      ? 'bg-rose-500 hover:bg-rose-600 text-white'
      : 'bg-purple-600 hover:bg-purple-700 text-white';

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleCancel}
      title={options.title || 'Xác nhận hành động'}
      size="sm"
      footer={
        <div className="flex justify-end gap-2.5">
          <Button variant="outline" onClick={handleCancel}>
            {options.cancelText || 'Hủy'}
          </Button>
          <Button onClick={handleConfirm} className={confirmButtonClass}>
            {options.confirmText || 'Đồng ý'}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-4 py-2">
        {icons[options.type || 'danger']}
        <div className="flex-1">
          <p className="text-sm text-slate-600 leading-relaxed font-normal">
            {options.message}
          </p>
        </div>
      </div>
    </Modal>
  );
};
