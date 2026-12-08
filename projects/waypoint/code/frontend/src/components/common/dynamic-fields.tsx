'use client';

import type { MetadataValue, SessionField } from '@/types/api';
import { Input } from '@/components/ui/input';

/**
 * Renders whatever extra stats a space declared in settings.sessionFields
 * (distance/pace for running, pages for reading, ...) and collects them into
 * a plain metadata object. Nothing here is music-specific -- a space
 * defines its own fields, this just renders them.
 */
export function DynamicFields({
  fields,
  values,
  onChange,
}: {
  fields: SessionField[];
  values: Record<string, MetadataValue>;
  onChange: (values: Record<string, MetadataValue>) => void;
}) {
  if (fields.length === 0) return null;

  function setValue(key: string, value: MetadataValue) {
    onChange({ ...values, [key]: value });
  }

  return (
    <div className="grid grid-cols-2 gap-2">
      {fields.map((field) => (
        <Input
          key={field.key}
          label={field.label}
          type={field.type === 'number' ? 'number' : 'text'}
          value={(values[field.key] as string | number | undefined) ?? ''}
          onChange={(event) =>
            setValue(field.key, field.type === 'number' ? Number(event.target.value) : event.target.value)
          }
        />
      ))}
    </div>
  );
}
