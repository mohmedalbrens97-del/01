import { Check } from 'lucide-react';
import { cn } from '@/lib/utils';

// Fixed palette of calendar tints admins can pick for a leave type. Values are
// 6-digit hex so they satisfy `leaveColorField` and feed straight into the
// react-big-calendar event style. Modeled as a const object (name -> hex) so
// the labels stay stable and screen-reader friendly.
export const LEAVE_COLORS = {
  Blue: '#3b82f6',
  Green: '#22c55e',
  Amber: '#f59e0b',
  Red: '#ef4444',
  Violet: '#8b5cf6',
  Pink: '#ec4899',
  Teal: '#14b8a6',
  Slate: '#64748b',
} as const;

interface ColorPickerProps {
  /** Selected hex value, or '' when no color is chosen. */
  value: string;
  onChange: (value: string) => void;
  /** Forwarded to the radiogroup for aria-invalid styling/announcement. */
  'aria-invalid'?: boolean;
  /** Labels the group for screen readers (a <label htmlFor> can't target a div). */
  'aria-label'?: string;
  id?: string;
}

// Swatch radio group: one button per palette color plus a "No color" option.
// Built from plain buttons (shadcn idiom) rather than a text input so admins
// choose from a curated set instead of typing raw hex.
export function ColorPicker({
  value,
  onChange,
  id,
  'aria-invalid': ariaInvalid,
  'aria-label': ariaLabel,
}: ColorPickerProps) {
  return (
    <div
      id={id}
      role="radiogroup"
      aria-invalid={ariaInvalid}
      aria-label={ariaLabel}
      className="flex flex-wrap gap-2"
    >
      <button
        type="button"
        role="radio"
        aria-checked={value === ''}
        aria-label="No color"
        title="No color"
        onClick={() => onChange('')}
        className={cn(
          'flex h-7 w-7 items-center justify-center rounded-full border text-muted-foreground outline-none transition focus-visible:ring-[3px] focus-visible:ring-ring/50',
          value === '' ? 'border-ring ring-[3px] ring-ring/50' : 'border-input',
        )}
      >
        <span className="text-xs">—</span>
      </button>

      {Object.entries(LEAVE_COLORS).map(([name, hex]) => {
        const selected = value.toLowerCase() === hex.toLowerCase();
        return (
          <button
            key={hex}
            type="button"
            role="radio"
            aria-checked={selected}
            aria-label={name}
            title={name}
            onClick={() => onChange(hex)}
            style={{ backgroundColor: hex }}
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full border border-black/10 outline-none transition focus-visible:ring-[3px] focus-visible:ring-ring/50',
              selected && 'ring-[3px] ring-ring/50',
            )}
          >
            {selected && (
              <Check className="h-4 w-4 text-white" aria-hidden="true" />
            )}
          </button>
        );
      })}
    </div>
  );
}
