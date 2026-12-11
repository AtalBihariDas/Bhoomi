'use client';

import { useId, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes } from 'react';
import { Building2, Check, ChevronLeft, ChevronRight, X } from 'lucide-react';

type ButtonVariant = 'primary' | 'secondary' | 'quiet';

export function Button({ variant = 'primary', className = '', type = 'button', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant }) {
  return <button {...props} type={type} className={`ui-button ui-button-${variant} ${className}`} />;
}

export function Input({ label, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <input {...props} id={id} className={`ui-field ${className}`} />
    </div>
  );
}

export function Select({ label, className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement> & { label: string }) {
  const id = useId();
  return (
    <div className="min-w-0 space-y-1.5">
      <label htmlFor={id} className="block text-sm font-medium">{label}</label>
      <select {...props} id={id} className={`ui-field ${className}`} />
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`ui-card ${className}`}>{children}</div>;
}

export function Segmented<T extends string>({ label, options, value, onChange, className = '' }: {
  label: string;
  options: readonly { value: T; label: string; icon?: ReactNode }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div role="group" aria-label={label} className={`ui-segments ${className}`}>
      {options.map((option) => (
        <button key={option.value} type="button" aria-pressed={option.value === value} onClick={() => onChange(option.value)}>
          {option.icon}{option.label}
        </button>
      ))}
    </div>
  );
}

export function EmptyState({ title, description, action }: { title: string; description: string; action?: ReactNode }) {
  return (
    <Card className="grid justify-items-center gap-3 px-5 py-10 text-center">
      <Building2 aria-hidden="true" className="h-10 w-10 rounded-xl bg-[var(--sage)] p-2 text-[var(--action)]" />
      <h3 className="text-lg font-semibold">{title}</h3>
      <p className="max-w-sm text-sm">{description}</p>
      {action}
    </Card>
  );
}

export function ListingSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div role="status" aria-label="Loading properties" className="property-grid">
      {Array.from({ length: count }, (_, index) => (
        <Card key={index} className="space-y-3 p-3">
          <div aria-hidden="true" className="ui-skeleton aspect-[4/3]" />
          <div aria-hidden="true" className="ui-skeleton h-4 w-3/4" />
          <div aria-hidden="true" className="ui-skeleton h-3 w-1/2" />
        </Card>
      ))}
    </div>
  );
}

export function Status({ children, tone = 'success' }: { children: ReactNode; tone?: 'success' | 'pending' | 'info' }) {
  return <span className="ui-status" data-tone={tone}>{children}</span>;
}

export function Toast({ children, onDismiss }: { children: ReactNode; onDismiss: () => void }) {
  return (
    <div className="ui-toast">
      <Check aria-hidden="true" size={18} />
      <p role="status" className="min-w-0 flex-1">{children}</p>
      <Button variant="quiet" className="!px-2" aria-label="Dismiss notification" onClick={onDismiss}><X size={18} /></Button>
    </div>
  );
}

export function Pagination({ page, totalPages, onChange }: { page: number; totalPages: number; onChange: (page: number) => void }) {
  if (totalPages < 2) return null;

  return (
    <nav aria-label="Search result pages" className="flex flex-wrap items-center justify-center gap-2">
      <Button variant="secondary" disabled={page <= 1} onClick={() => onChange(page - 1)}><ChevronLeft size={16} /> Previous</Button>
      <span aria-live="polite" aria-current="page" className="px-2 text-sm">{page} of {totalPages}</span>
      <Button variant="secondary" disabled={page >= totalPages} onClick={() => onChange(page + 1)}>Next <ChevronRight size={16} /></Button>
    </nav>
  );
}
