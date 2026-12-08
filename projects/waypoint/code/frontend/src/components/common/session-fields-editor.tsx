'use client';

import { useState } from 'react';
import { slugifyKey } from '@/lib/slugify';
import type { SessionField, SessionFieldType } from '@/types/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

/** Lets a space declare which extra stats its sessions should ask for (distance/pace, pages, etc.). */
export function SessionFieldsEditor({
  fields,
  onChange,
}: {
  fields: SessionField[];
  onChange: (fields: SessionField[]) => void;
}) {
  const [newLabel, setNewLabel] = useState('');
  const [newType, setNewType] = useState<SessionFieldType>('number');

  function addField() {
    if (!newLabel.trim()) return;
    const key = slugifyKey(newLabel);
    if (fields.some((f) => f.key === key)) return;
    onChange([...fields, { key, label: newLabel.trim(), type: newType }]);
    setNewLabel('');
  }

  function removeField(key: string) {
    onChange(fields.filter((f) => f.key !== key));
  }

  return (
    <div className="space-y-3">
      {fields.length > 0 && (
        <ul className="space-y-1">
          {fields.map((field) => (
            <li key={field.key} className="flex items-center justify-between text-sm">
              <span className="text-fg">
                {field.label} <span className="text-muted-fg">({field.type})</span>
              </span>
              <button type="button" onClick={() => removeField(field.key)} className="text-xs text-muted-fg hover:text-danger">
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        <Input
          value={newLabel}
          onChange={(event) => setNewLabel(event.target.value)}
          placeholder="e.g. Distance (km)"
          className="min-w-[10rem] flex-1"
          aria-label="New field label"
        />
        <select
          aria-label="Type of stat"
          value={newType}
          onChange={(event) => setNewType(event.target.value as SessionFieldType)}
          className="rounded-md border border-border bg-surface px-2 py-1.5 text-sm text-fg"
        >
          <option value="number">Number</option>
          <option value="text">Text</option>
        </select>
        <Button type="button" variant="secondary" onClick={addField} disabled={!newLabel.trim()}>
          Add field
        </Button>
      </div>
    </div>
  );
}
