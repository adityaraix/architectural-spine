'use client';

import { useEngineDetails } from '@/lib/use-engine-details';
import { useMotionSetting } from '@/lib/motion';
import { Card } from '@/components/ui/card';
import { ThemeToggle } from '@/components/theme/theme-toggle';

function Toggle({ title, label, help, checked, onChange }: { title: string; label: string; help: string; checked: boolean; onChange: (next: boolean) => void }) {
  return (
    <Card className="space-y-2">
      <h3 className="eyebrow">{title}</h3>
      <label className="flex min-h-10 items-start gap-3 text-sm">
        <input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} className="mt-1 h-4 w-4 flex-shrink-0" />
        <span>
          <span className="text-fg">{label}</span>
          <span className="block text-muted-fg">{help}</span>
        </span>
      </label>
    </Card>
  );
}

/** Browser-only preferences. None of these are saved to your account. */
export function PreferencesCards() {
  const motion = useMotionSetting();
  const { enabled, setEnabled } = useEngineDetails();
  return (
    <>
      <Card className="space-y-2">
        <h3 className="eyebrow">Theme</h3>
        <p className="text-sm text-muted-fg">Auto follows your device. Saved in this browser only.</p>
        <ThemeToggle />
      </Card>
      <Toggle
        title="Motion"
        label="Animate when moving between topics"
        help="A short slide or zoom with a little depth. It turns itself off when your device asks for reduced motion, when data saver is on, or on a very slow connection. Saved in this browser only."
        checked={motion.on}
        onChange={motion.setOn}
      />
      <Toggle
        title="Why these suggestions"
        label="Show how suggestions are scored on the Today page"
        help="Lists every candidate the engine considered and what each term contributed. Useful for tuning; off by default. Saved in this browser only."
        checked={enabled}
        onChange={setEnabled}
      />
    </>
  );
}
