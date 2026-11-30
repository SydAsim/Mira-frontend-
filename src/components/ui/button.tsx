import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-150 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--v2-primary)]',
  {
    variants: {
      variant: {
        default:
          'bg-[var(--v2-primary)] text-[var(--v2-primary-fg)] shadow-xs hover:bg-[var(--v2-primary-hover)]',
        destructive:
          'bg-[#DC626B] text-white shadow-xs hover:bg-[#c84d57]',
        outline:
          'border border-[var(--v2-border)] bg-[var(--v2-surface-strong)] text-[var(--v2-text)] hover:bg-white/90 dark:hover:bg-slate-800/80',
        secondary:
          'bg-[var(--v2-primary-soft)] text-[var(--v2-primary)] hover:opacity-90',
        ghost:
          'text-[var(--v2-muted)] hover:bg-slate-900/5 dark:hover:bg-white/10 hover:text-[var(--v2-text)]',
        link: 'text-[var(--v2-primary)] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 rounded-lg px-3 text-xs',
        lg: 'h-10 rounded-xl px-5',
        icon: 'h-9 w-9 rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';

export { Button, buttonVariants };
