import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/src/lib/utils';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium transition-colors whitespace-nowrap',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-[var(--v2-primary-soft)] text-[var(--v2-primary)]',
        secondary:
          'border-[var(--v2-border)] bg-slate-100/80 dark:bg-slate-800/70 text-[var(--v2-text)]',
        success:
          'border-[#168653]/20 bg-[#DDF4EA] text-[#137A55] dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30',
        warning:
          'border-[#D99535]/25 bg-[#FEF4E4] text-[#9A6518] dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30',
        destructive:
          'border-[#DC626B]/25 bg-[#FDECEF] text-[#B83B45] dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30',
        outline:
          'border-[var(--v2-border)] bg-[var(--v2-surface-strong)] text-[var(--v2-text)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props} />
  );
}

export { Badge, badgeVariants };
