import React, { useState, useEffect } from 'react';

/**
 * A styled confirmation modal that replaces ugly native window.confirm().
 *
 * Usage:
 *   <ConfirmModal
 *     isOpen={showConfirm}
 *     title="Xác nhận xóa"
 *     message="Bạn chắc chắn muốn xóa?"
 *     confirmText="Xóa"
 *     cancelText="Hủy"
 *     variant="danger"       // 'danger' | 'warning' | 'primary'
 *     checkboxLabel="Khôi phục chỉ số cũ"
 *     defaultChecked={true}
 *     onConfirm={(isChecked) => { ... }}
 *     onCancel={() => setShowConfirm(false)}
 *   />
 */
function ConfirmModal({
  isOpen,
  title = "Xác nhận",
  message = "Bạn có chắc chắn không?",
  confirmText = "Xác nhận",
  cancelText = "Hủy",
  variant = "danger",
  checkboxLabel = null,
  defaultChecked = false,
  onConfirm,
  onCancel,
}) {
  const [checked, setChecked] = useState(defaultChecked);

  useEffect(() => {
    if (isOpen) {
      setChecked(Boolean(defaultChecked));
    }
  }, [isOpen, defaultChecked]);

  if (!isOpen) return null;

  const variantStyles = {
    danger: {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
        </svg>
      ),
      iconBg: "bg-red-100 text-red-600",
      button: "bg-red-600 hover:bg-red-700 focus:ring-red-500 text-white",
    },
    warning: {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126ZM12 15.75h.007v.008H12v-.008Z" />
        </svg>
      ),
      iconBg: "bg-amber-100 text-amber-600",
      button: "bg-amber-600 hover:bg-amber-700 focus:ring-amber-500 text-white",
    },
    primary: {
      icon: (
        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor" className="w-6 h-6">
          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75 11.25 15 15 9.75M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" />
        </svg>
      ),
      iconBg: "bg-blue-100 text-blue-600",
      button: "bg-blue-600 hover:bg-blue-700 focus:ring-blue-500 text-white",
    },
  };

  const style = variantStyles[variant] || variantStyles.primary;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 animate-fade-in">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onCancel}
      />

      {/* Modal */}
      <div className="relative bg-white rounded-2xl shadow-2xl max-w-md w-full p-6 transform transition-all">
        <div className="flex items-start gap-4">
          {/* Icon */}
          <div className={`flex-shrink-0 w-12 h-12 rounded-full flex items-center justify-center ${style.iconBg}`}>
            {style.icon}
          </div>

          {/* Content */}
          <div className="flex-1 min-w-0">
            <h3 className="text-lg font-bold text-gray-900">{title}</h3>
            <p className="mt-2 text-sm text-gray-600 whitespace-pre-line">{message}</p>
            {checkboxLabel && (
              <label className="mt-4 flex items-start gap-2.5 p-3 rounded-xl bg-gray-50 border border-gray-200 cursor-pointer hover:bg-gray-100 transition-colors">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-xs sm:text-sm font-medium text-gray-700 select-none">
                  {checkboxLabel}
                </span>
              </label>
            )}
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-3 mt-6 justify-end">
          <button
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-xl hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-400 focus:ring-offset-1 transition-colors"
          >
            {cancelText}
          </button>
          <button
            onClick={() => onConfirm(checked)}
            className={`px-4 py-2 text-sm font-bold rounded-xl focus:outline-none focus:ring-2 focus:ring-offset-1 transition-colors shadow-sm ${style.button}`}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
}

export default ConfirmModal;
