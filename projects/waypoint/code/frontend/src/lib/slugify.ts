/** Turns a field label like "Distance (km)" into a safe metadata key like "distance_km". */
export function slugifyKey(label: string): string {
  return (
    label
      .trim()
      .toLowerCase()
      .replace(/[^a-z0-9\s_]/g, '')
      .replace(/\s+/g, '_') || 'field'
  );
}
