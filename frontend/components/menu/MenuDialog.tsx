'use client';

import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

export default function MenuDialog({ title, side, onClose, children }: {
  title: string;
  side: 'left' | 'right';
  onClose: () => void;
  children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-label={title}
      dir="rtl"
      onCancel={event => { event.preventDefault(); onClose(); }}
      onClick={event => { if (event.target === event.currentTarget) onClose(); }}
      className={`fixed inset-x-0 bottom-0 top-auto m-0 max-h-[85dvh] w-full max-w-none overflow-hidden rounded-t-[2rem] bg-[#fffdf8] p-0 text-stone-900 shadow-2xl backdrop:bg-stone-950/45 sm:inset-x-auto sm:bottom-5 sm:w-[26rem] sm:rounded-[2rem] ${side === 'left' ? 'sm:left-5' : 'sm:right-5'}`}
    >
      <div className="flex max-h-[85dvh] flex-col">
        <header className="flex items-center justify-between gap-4 border-b border-stone-200 px-5 py-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" onClick={onClose} aria-label="بستن" className="grid size-11 place-items-center rounded-full bg-[#f0e8dc] hover:bg-[#eadccb]"><X aria-hidden="true" className="size-5" /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
