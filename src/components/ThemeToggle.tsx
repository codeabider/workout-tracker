import { Moon, Sun } from 'lucide-react'
import type { Theme } from '../lib/theme'
import { iconBtn } from '../lib/ui'

interface ThemeToggleProps {
  theme: Theme
  onToggle: () => void
}

export function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  const isDark = theme === 'dark'
  const label = isDark ? 'Switch to light theme' : 'Switch to dark theme'
  return (
    <button type="button" onClick={onToggle} aria-label={label} title={label} className={iconBtn}>
      {isDark ? (
        <Sun className="h-[18px] w-[18px]" />
      ) : (
        <Moon className="h-[18px] w-[18px]" />
      )}
    </button>
  )
}
