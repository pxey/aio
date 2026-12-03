import React, { useEffect } from 'react';
import { AlertCircle, Check, ChevronDown, ChevronRight, Loader2, X } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  state?: 'default' | 'loading' | 'success' | 'error';
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  variant = 'secondary',
  size = 'md',
  state = 'default',
  icon,
  children,
  className = '',
  disabled,
  type = 'button',
  ...rest
}) => {
  const isDisabled = disabled || state === 'loading';

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-xs min-h-[32px]',
    md: 'px-4 py-2 text-sm min-h-[40px]',
    lg: 'px-5 py-2.5 text-sm min-h-[44px]',
  }[size];

  const variantClasses = {
    primary: 'kanso-accent-btn hover:opacity-90 border border-transparent',
    secondary: 'kanso-surface-alt kanso-text border kanso-border hover:opacity-85',
    outline: 'bg-transparent kanso-text border kanso-border hover:bg-black/5 dark:hover:bg-white/5',
    ghost: 'bg-transparent kanso-muted hover:kanso-text hover:bg-black/5 dark:hover:bg-white/5 border border-transparent',
    danger: 'bg-red-600 text-white hover:bg-red-700 border border-transparent',
  }[variant];

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 font-medium whitespace-nowrap shrink-0 transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer ${sizeClasses} ${variantClasses} ${className}`}
      style={{ borderRadius: 'var(--kanso-radius)' }}
      {...rest}
    >
      {state === 'loading' ? (
        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
      ) : state === 'success' ? (
        <Check className="w-3.5 h-3.5 shrink-0 text-emerald-500" aria-hidden="true" />
      ) : state === 'error' ? (
        <AlertCircle className="w-3.5 h-3.5 shrink-0 text-red-500" aria-hidden="true" />
      ) : icon ? (
        <span className="shrink-0">{icon}</span>
      ) : null}
      {children && <span>{children}</span>}
    </button>
  );
};

export interface IconButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  active?: boolean;
}

export const IconButton: React.FC<IconButtonProps> = ({
  label,
  active = false,
  children,
  className = '',
  type = 'button',
  ...rest
}) => (
  <button
    type={type}
    aria-label={label}
    title={label}
    className={`inline-flex items-center justify-center min-w-[36px] min-h-[36px] p-1.5 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current ${
      active
        ? 'kanso-accent-btn'
        : 'kanso-muted hover:kanso-text hover:bg-black/5 dark:hover:bg-white/5'
    } ${className}`}
    style={{ borderRadius: 'var(--kanso-radius)' }}
    {...rest}
  >
    {children}
  </button>
);

export const ButtonGroup: React.FC<{
  options: { id: string; label: string }[];
  value: string;
  onChange: (id: string) => void;
  ariaLabel: string;
}> = ({ options, value, onChange, ariaLabel }) => (
  <div
    role="group"
    aria-label={ariaLabel}
    className="inline-flex items-center p-1 border kanso-border kanso-surface-alt gap-0.5 max-w-full overflow-x-auto"
    style={{ borderRadius: 'var(--kanso-radius)' }}
  >
    {options.map((opt) => {
      const selected = opt.id === value;
      return (
        <button
          key={opt.id}
          type="button"
          aria-pressed={selected}
          onClick={() => onChange(opt.id)}
          className={`px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors duration-150 cursor-pointer focus-visible:outline-2 focus-visible:outline-current ${
            selected
              ? 'kanso-surface-solid kanso-text shadow-xs'
              : 'kanso-muted hover:kanso-text'
          }`}
          style={{ borderRadius: 'calc(var(--kanso-radius) - 2px)' }}
        >
          {opt.label}
        </button>
      );
    })}
  </div>
);

export const Card: React.FC<{
  children: React.ReactNode;
  className?: string;
  padding?: 'compact' | 'comfortable' | 'none';
}> = ({ children, className = '', padding = 'comfortable' }) => {
  const padClass = padding === 'none' ? '' : padding === 'compact' ? 'p-4' : 'p-5 sm:p-6';
  return (
    <div
      className={`kanso-surface border kanso-border ${padClass} ${className}`}
      style={{ borderRadius: 'var(--kanso-radius)' }}
    >
      {children}
    </div>
  );
};

export const DisclosureSection: React.FC<{
  levelLabel: string;
  title: string;
  summary?: string;
  defaultOpen?: boolean;
  open?: boolean;
  onToggle?: (next: boolean) => void;
  children: React.ReactNode;
}> = ({ levelLabel, title, summary, defaultOpen = false, open, onToggle, children }) => {
  const [internalOpen, setInternalOpen] = React.useState(defaultOpen);
  const isOpen = open !== undefined ? open : internalOpen;

  const toggle = () => {
    const next = !isOpen;
    if (onToggle) onToggle(next);
    else setInternalOpen(next);
  };

  return (
    <div className="border kanso-border kanso-surface" style={{ borderRadius: 'var(--kanso-radius)' }}>
      <button
        type="button"
        aria-expanded={isOpen}
        onClick={toggle}
        className="w-full flex items-center justify-between gap-4 px-5 py-4 text-start cursor-pointer hover:bg-black/[0.02] dark:hover:bg-white/[0.02] transition-colors"
      >
        <div className="min-w-0">
          <div className="flex items-center gap-2 text-xs kanso-muted">
            <span>{levelLabel}</span>
            {summary && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{summary}</span>
              </>
            )}
          </div>
          <div className="text-sm font-semibold kanso-text mt-0.5">{title}</div>
        </div>
        {isOpen ? (
          <ChevronDown className="w-4 h-4 kanso-muted shrink-0" aria-hidden="true" />
        ) : (
          <ChevronRight className="w-4 h-4 kanso-muted shrink-0" aria-hidden="true" />
        )}
      </button>
      {isOpen && <div className="px-5 pb-5 pt-2 border-t kanso-border">{children}</div>}
    </div>
  );
};

export const StatusLabel: React.FC<{
  tone: 'success' | 'warning' | 'error' | 'neutral';
  text: string;
}> = ({ tone, text }) => {
  const colorClass = {
    success: 'text-emerald-700 dark:text-emerald-400',
    warning: 'text-amber-700 dark:text-amber-400',
    error: 'text-red-700 dark:text-red-400',
    neutral: 'kanso-muted',
  }[tone];

  return <span className={`text-xs font-medium ${colorClass}`}>{text}</span>;
};

export const Modal: React.FC<{
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}> = ({ open, onClose, title, subtitle, children, maxWidthClass = 'max-w-2xl' }) => {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label={title}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} kanso-surface-solid border kanso-border shadow-xl overflow-hidden max-h-[88vh] flex flex-col`}
        style={{ borderRadius: 'var(--kanso-radius)' }}
      >
        <div className="flex items-start justify-between gap-4 px-6 py-4 border-b kanso-border">
          <div>
            <h2 className="text-base font-semibold kanso-text">{title}</h2>
            {subtitle && <p className="text-xs kanso-muted mt-0.5">{subtitle}</p>}
          </div>
          <IconButton label={`Close ${title}`} onClick={onClose}>
            <X className="w-4 h-4" />
          </IconButton>
        </div>
        <div className="p-6 overflow-y-auto flex-1">{children}</div>
      </div>
    </div>
  );
};

export const EmptyState: React.FC<{
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}> = ({ title, description, actionLabel, onAction }) => (
  <div
    className="border border-dashed kanso-border p-8 text-center kanso-surface"
    style={{ borderRadius: 'var(--kanso-radius)' }}
  >
    <p className="text-sm font-medium kanso-text">{title}</p>
    <p className="text-xs kanso-muted mt-1 max-w-md mx-auto">{description}</p>
    {actionLabel && onAction && (
      <div className="mt-4">
        <Button variant="primary" size="sm" onClick={onAction}>
          {actionLabel}
        </Button>
      </div>
    )}
  </div>
);
