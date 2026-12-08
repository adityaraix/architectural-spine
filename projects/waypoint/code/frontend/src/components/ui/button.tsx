import { forwardRef, type ButtonHTMLAttributes } from 'react';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  // Ink on paper: the primary action is the darkest thing on the screen.
  primary: 'bg-accent text-accent-fg hover:opacity-85',
  secondary: 'border border-border bg-surface text-fg hover:border-fg/40',
  ghost: 'bg-transparent text-fg hover:bg-muted',
  danger: 'border border-danger/50 bg-transparent text-danger hover:bg-danger hover:text-accent-fg',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  { variant = 'primary', className = '', ...props },
  ref,
) {
  return (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center rounded-md px-4 py-2 text-sm font-medium transition duration-150 active:scale-[0.985] disabled:cursor-not-allowed disabled:opacity-40 disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${className}`}
      {...props}
    />
  );
});
