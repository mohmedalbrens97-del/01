import { Monitor, Moon, Sun, type LucideIcon } from 'lucide-react';
import { useTheme } from '@/hooks/useTheme';
import { Theme } from '@/lib/theme';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';

// One row in the picker. Keyed off the Theme union so adding a mode forces an
// entry here.
const OPTIONS: { value: Theme; label: string; icon: LucideIcon }[] = [
  { value: Theme.Light, label: 'Light', icon: Sun },
  { value: Theme.Dark, label: 'Dark', icon: Moon },
  { value: Theme.System, label: 'System', icon: Monitor },
];

const ICONS: Record<Theme, LucideIcon> = {
  [Theme.Light]: Sun,
  [Theme.Dark]: Moon,
  [Theme.System]: Monitor,
};

// Header control to choose Light / Dark / System. The trigger shows the icon of
// the selected mode; the menu is a single-select radio group. Styled to match
// the teal-tinted avatar chip beside it.
export function ThemeToggle() {
  const { theme, setTheme } = useTheme();
  const TriggerIcon = ICONS[theme];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label="Theme"
        className={cn(
          'flex size-9 items-center justify-center rounded-full border outline-none transition-colors',
          'border-teal-500/30 text-muted-foreground hover:border-teal-500/70 hover:bg-teal-500/10 hover:text-foreground',
          'data-[state=open]:border-teal-500/70 data-[state=open]:bg-teal-500/10 data-[state=open]:text-foreground',
        )}
      >
        <TriggerIcon className="h-4 w-4" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-36">
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={(value) => setTheme(value as Theme)}
        >
          {OPTIONS.map(({ value, label, icon: Icon }) => (
            <DropdownMenuRadioItem
              key={value}
              value={value}
              className="cursor-pointer focus:bg-teal-500/10 focus:text-foreground"
            >
              <Icon className="h-4 w-4" />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
