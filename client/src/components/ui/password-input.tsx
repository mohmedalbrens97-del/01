import { useState, type ComponentProps } from 'react';
import { Eye, EyeOff } from 'lucide-react';

import { cn } from '@/lib/utils';
import { Input } from '@/components/ui/input';

// Password field with a show/hide toggle pinned to the right end of the input.
// Wraps the base Input so it accepts the same props — including react-hook-form's
// spread `ref`/`name`/`onChange`/`aria-invalid`. `type` is owned here (it flips
// between "password" and "text") so it's omitted from the accepted props.
type PasswordInputProps = Omit<ComponentProps<'input'>, 'type'>;

function PasswordInput({ className, ref, ...props }: PasswordInputProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="relative">
      <Input
        ref={ref}
        type={visible ? 'text' : 'password'}
        // Reserve room on the right so typed text never slides under the button.
        className={cn('pr-10', className)}
        {...props}
      />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        // The label names the action the click performs (Show/Hide) — the clearest
        // cue for screen-reader and pointer users alike.
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
        className={cn(
          'absolute inset-y-0 right-0 flex items-center rounded-r-md px-3',
          'text-muted-foreground transition-colors hover:text-foreground',
          'outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50',
        )}
      >
        {visible ? (
          <EyeOff className="size-4" aria-hidden="true" />
        ) : (
          <Eye className="size-4" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

export { PasswordInput };
