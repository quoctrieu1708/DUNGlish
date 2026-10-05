import { create } from 'zustand';

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  type?: 'danger' | 'warning' | 'info';
}

interface ConfirmState {
  isOpen: boolean;
  options: ConfirmOptions;
  resolver: ((confirmed: boolean) => void) | null;
  confirm: (options: ConfirmOptions | string) => Promise<boolean>;
  handleConfirm: () => void;
  handleCancel: () => void;
}

export const useConfirmStore = create<ConfirmState>((set, get) => ({
  isOpen: false,
  options: {
    title: 'Xác nhận',
    message: '',
    confirmText: 'Xác nhận',
    cancelText: 'Hủy',
    type: 'danger'
  },
  resolver: null,
  confirm: (options) => {
    const normalizedOptions: ConfirmOptions =
      typeof options === 'string'
        ? { message: options, title: 'Xác nhận', confirmText: 'Đồng ý', cancelText: 'Hủy' }
        : {
            title: options.title || 'Xác nhận',
            message: options.message,
            confirmText: options.confirmText || 'Đồng ý',
            cancelText: options.cancelText || 'Hủy',
            type: options.type || 'danger'
          };

    return new Promise((resolve) => {
      set({
        isOpen: true,
        options: normalizedOptions,
        resolver: resolve
      });
    });
  },
  handleConfirm: () => {
    const { resolver } = get();
    if (resolver) resolver(true);
    set({ isOpen: false, resolver: null });
  },
  handleCancel: () => {
    const { resolver } = get();
    if (resolver) resolver(false);
    set({ isOpen: false, resolver: null });
  }
}));

export const confirmDialog = (options: ConfirmOptions | string) =>
  useConfirmStore.getState().confirm(options);
