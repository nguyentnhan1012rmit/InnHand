import { useState, useCallback } from 'react';

/**
 * Hook to manage ConfirmModal state declaratively.
 *
 * Usage:
 *   const { confirmState, showConfirm, hideConfirm } = useConfirm();
 *
 *   // Trigger:
 *   showConfirm({
 *     title: "Xóa?",
 *     message: "Không thể hoàn tác.",
 *     variant: "danger",
 *     onConfirm: () => { doSomething(); hideConfirm(); }
 *   });
 *
 *   // Render:
 *   <ConfirmModal {...confirmState} onCancel={hideConfirm} />
 */
export function useConfirm() {
  const [confirmState, setConfirmState] = useState({
    isOpen: false,
    title: '',
    message: '',
    confirmText: 'Xác nhận',
    cancelText: 'Hủy',
    variant: 'danger',
    checkboxLabel: null,
    defaultChecked: false,
    onConfirm: () => {},
  });

  const showConfirm = useCallback((options) => {
    setConfirmState({
      isOpen: true,
      title: options.title || 'Xác nhận',
      message: options.message || 'Bạn có chắc chắn không?',
      confirmText: options.confirmText || 'Xác nhận',
      cancelText: options.cancelText || 'Hủy',
      variant: options.variant || 'danger',
      checkboxLabel: options.checkboxLabel || null,
      defaultChecked: options.defaultChecked ?? false,
      onConfirm: options.onConfirm || (() => {}),
    });
  }, []);

  const hideConfirm = useCallback(() => {
    setConfirmState((prev) => ({ ...prev, isOpen: false }));
  }, []);

  return { confirmState, showConfirm, hideConfirm };
}
