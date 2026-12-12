import React from 'react';

export type ToastType = 'info' | 'success' | 'error';

interface ToastProps {
  type: ToastType;
  message: string;
}

export function Toast({ type, message }: ToastProps) {
  const styles = {
    info: 'bg-white border-gray-300 text-ink-black',
    success: 'bg-stamp-green border-stamp-green text-white',
    error: 'bg-stamp-red border-stamp-red text-white'
  };

  const icons = {
    info: null,
    success: <span className="font-bold">✓</span>,
    error: <span className="font-bold font-stamp">!</span>
  };

  return (
    <div className={`w-80 flex items-center justify-between p-3 mb-2 border shadow-sm font-sans text-sm ${styles[type]}`}>
      <span>{message}</span>
      {icons[type] && <div className="ml-4">{icons[type]}</div>}
    </div>
  );
}
