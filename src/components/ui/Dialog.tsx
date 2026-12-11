'use client';

import { useEffect, useRef, type ReactNode } from 'react';
import { X } from 'lucide-react';

interface DialogProps {
  title: string;
  className?: string;
  variant?: 'sheet' | 'drawer' | 'dialog';
  onClose: () => void;
  children: ReactNode;
}

export function Dialog({ title, className = '', variant = 'sheet', onClose, children }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = ref.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  function close() {
    ref.current?.close();
    onClose();
  }

  return (
    <dialog
      ref={ref}
      aria-label={title}
      data-presentation={variant}
      className={`ui-card ui-dialog overflow-y-auto p-5 text-[var(--ink)] shadow-[var(--shadow-raised)] backdrop:bg-slate-700/35 ${className}`}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
    >
      <button type="button" onClick={close} aria-label="Close dialog" className="ui-button ui-button-quiet absolute right-2 top-2 !px-3">
        <X className="h-5 w-5" aria-hidden="true" />
      </button>
      {children}
    </dialog>
  );
}
