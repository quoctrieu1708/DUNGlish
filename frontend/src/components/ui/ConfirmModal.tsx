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
      <div className="w-12 h-12 rounded-2xl bg-[rgba(239,68,68,0.14)] text-[#EF4444] flex items-center justify-center shrink-0">
        <AlertCircle className="w-6 h-6" />
      </div>
    ),
    warning: (
      <div className="w-12 h-12 rounded-2xl bg-[rgba(245,158,11,0.18)] text-[#F59E0B] flex items-center justify-center shrink-0">
        <AlertTriangle className="w-6 h-6" />
      </div>
    ),
    info: (
      <div className="w-12 h-12 rounded-2xl bg-[rgba(139,92,246,0.14)] text-[#8B5CF6] flex items-center justify-center shrink-0">
        <HelpCircle className="w-6 h-6" />
      </div>
    ),
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleCancel}
      title={options.title || 'Xác nhận hành động'}
      size="sm"
      footer={
        <div className="flex justify-end gap-2.5">
          <Button variant="secondary" onClick={handleCancel}>
            {options.cancelText || 'Hủy'}
          </Button>
          <Button
            variant={options.type === 'danger' ? 'danger' : 'primary'}
            onClick={handleConfirm}
          >
            {options.confirmText || 'Đồng ý'}
          </Button>
        </div>
      }
    >
      <div className="flex items-start gap-4 py-2">
        {icons[options.type || 'danger']}
        <div className="flex-1">
          <p className="text-sm text-[#6A5E8E] leading-relaxed font-normal">
            {options.message}
          </p>
        </div>
      </div>
    </Modal>
  );
};
