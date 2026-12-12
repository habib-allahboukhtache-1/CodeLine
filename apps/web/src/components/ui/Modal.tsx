import React from 'react';
import { Button } from './Button';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  primaryActionText: string;
  onPrimaryAction: () => void;
  children?: React.ReactNode;
}

export function Modal({ isOpen, onClose, title, description, primaryActionText, onPrimaryAction, children }: ModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/20 backdrop-blur-sm">
      <div className="bg-paper border border-ink-black shadow-[4px_4px_0px_0px_rgba(26,26,26,0.1)] max-w-md w-full mx-4 p-6 relative">
        <h3 className="font-stamp text-xl font-bold uppercase mb-2">
          {title}
        </h3>
        {description && (
          <p className="text-ink-black/80 font-sans text-sm mb-4 border-b border-gray-300 pb-4">
            {description}
          </p>
        )}
        <div className="mb-6 font-sans text-sm">
          {children}
        </div>
        <div className="flex items-center gap-4">
          <Button variant="primary" onClick={onPrimaryAction}>
            {primaryActionText}
          </Button>
          <button 
            onClick={onClose}
            className="font-sans text-sm font-bold text-ink-black uppercase hover:underline"
          >
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
