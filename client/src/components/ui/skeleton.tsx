import { cn } from '@/lib/utils';

// Low-level placeholder block: a muted, pulsing rectangle. Compose several of
// these (sized with utility classes) to mirror the shape of the content that's
// still loading. `data-slot="skeleton"` gives tests a stable handle.
function Skeleton({ className, ...props }: React.ComponentProps<'div'>) {
  return (
    <div
      data-slot="skeleton"
      className={cn('animate-pulse rounded-md bg-muted', className)}
      {...props}
    />
  );
}

export { Skeleton };
