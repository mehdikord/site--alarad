import { cn } from '@/lib/utils';

/** title row of a panel section */
export function PageHeader({
  title,
  description,
  action,
  className,
}: {
  title: string;
  description?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <header className={cn('mb-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 sm:mb-7', className)}>
      <div className="min-w-0">
        <h1 className="text-h1 text-ink-900">{title}</h1>
        {description && <p className="mt-1 max-w-[60ch] text-[0.8125rem] leading-[1.9] text-ink-500">{description}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </header>
  );
}
