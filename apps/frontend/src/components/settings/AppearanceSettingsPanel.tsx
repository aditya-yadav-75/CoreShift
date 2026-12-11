import { Laptop, Moon, Sun } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import type { ThemePreference, UserSettings } from '../../types';

interface Props {
  saving: boolean;
  onChangePref: (
    patch: Partial<Omit<UserSettings, 'id' | 'userId' | 'updatedAt'>>,
    toast: string
  ) => Promise<void>;
}

export function AppearanceSettingsPanel({ saving, onChangePref }: Props) {
  const { themePreference, resolvedTheme } = useTheme();

  const options = [
    {
      id: 'light' as ThemePreference,
      title: 'Light',
      desc: 'Crisp #F5F6F8 canvas, #FFFFFF shell, and #111111 sidebar.',
      icon: Sun,
      swatches: ['#F5F6F8', '#FFFFFF', '#111111', '#2563EB'],
    },
    {
      id: 'dark' as ThemePreference,
      title: 'Dark',
      desc: 'Low-glare #101114 canvas, #181A1F surface, and #090A0C sidebar.',
      icon: Moon,
      swatches: ['#101114', '#181A1F', '#090A0C', '#3B82F6'],
    },
    {
      id: 'system' as ThemePreference,
      title: 'System',
      desc: `Follows OS preference (currently ${resolvedTheme}).`,
      icon: Laptop,
      swatches: ['#F5F6F8', '#181A1F', '#2B2E35', '#3B82F6'],
    },
  ] as const;

  return (
    <div className="space-y-5">
      <div className="pb-3 border-b border-[var(--border-subtle)]">
        <h2 className="text-base font-bold text-[var(--text-primary)]">
          Appearance &amp; Theme
        </h2>
        <p className="text-xs text-[var(--text-secondary)] mt-0.5">
          Switch between Light, Dark, and System-synchronized themes across the entire CoreShift workspace, charts, diagrams, and login screen.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {options.map((opt) => {
          const Icon = opt.icon;
          const selected = themePreference === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={saving}
              onClick={() =>
                void onChangePref(
                  { theme: opt.id },
                  `Theme updated to ${opt.title}.`
                )
              }
              aria-pressed={selected}
              className={`text-left rounded-2xl p-4 border transition-all cursor-pointer disabled:opacity-60 ${
                selected
                  ? 'border-[var(--accent)] ring-2 ring-[var(--accent)]/25 cs-card-surface'
                  : 'cs-card hover:border-[var(--border-subtle)]'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--text-primary)]">
                  <Icon className="w-4 h-4 text-[var(--accent)]" />
                  {opt.title}
                </span>
                {selected && (
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-white">
                    Active
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[var(--text-secondary)] mt-2 leading-relaxed">
                {opt.desc}
              </p>
              <div className="flex items-center gap-1.5 mt-3">
                {opt.swatches.map((hex) => (
                  <span
                    key={hex}
                    className="w-4 h-4 rounded-full border border-[var(--border-subtle)]"
                    style={{ backgroundColor: hex }}
                    title={hex}
                  />
                ))}
              </div>
            </button>
          );
        })}
      </div>

      <div className="cs-card rounded-2xl p-4 text-xs text-[var(--text-secondary)]">
        Active theme token set:{' '}
        <strong className="text-[var(--text-primary)] uppercase">
          {resolvedTheme}
        </strong>{' '}
        (preference:{' '}
        <strong className="text-[var(--text-primary)]">{themePreference}</strong>).
        Persisted in SQLite and preserved across logout/login.
      </div>
    </div>
  );
}
