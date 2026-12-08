/**
 * One small family of line icons: 24px grid, 1.5px stroke, round joins. Drawn
 * here so the app has no icon dependency and every icon matches. Decorative by
 * default (aria-hidden); give a `label` when an icon stands alone.
 */
const PATHS = {
  // topics
  music: 'M9 18V6l10-2v12 M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z M19 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3Z',
  code: 'M8 8l-4 4 4 4 M16 8l4 4-4 4 M13.5 6l-3 12',
  camera: 'M4 8h3l1.5-2h7L17 8h3v11H4V8Z M12 16.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z',
  speech: 'M4 5h16v11H9l-5 4V5Z M8 9.5h8 M8 12.5h5',
  dumbbell: 'M6.5 8v8 M3.5 10v4 M17.5 8v8 M20.5 10v4 M6.5 12h11',
  pen: 'M4 20l1-4L16.5 4.5a2 2 0 0 1 3 3L8 19l-4 1Z M14 7l3 3',
  palette: 'M12 4a8 8 0 1 0 0 16c1.2 0 2-.8 2-1.8 0-.5-.2-.9-.5-1.3-.3-.4-.5-.8-.5-1.3 0-1 .8-1.8 1.8-1.8H17a3 3 0 0 0 3-3C20 6.9 16.4 4 12 4Z M8 11h.01 M10.5 7.5h.01 M14.5 7.5h.01',
  pan: 'M3 11h13v2a5 5 0 0 1-5 5H8a5 5 0 0 1-5-5v-2Z M16 12h5 M6 8c0-1 1-1 1-2 M10 8c0-1 1-1 1-2',
  flask: 'M9 4h6 M10 4v6l-5 8.5A1.5 1.5 0 0 0 6.3 21h11.4a1.5 1.5 0 0 0 1.3-2.5L14 10V4 M8 15h8',
  briefcase: 'M4 8h16v11H4V8Z M9 8V5.5A1.5 1.5 0 0 1 10.5 4h3A1.5 1.5 0 0 1 15 5.5V8 M4 13h16',
  spark: 'M12 4v4 M12 16v4 M4 12h4 M16 12h4 M7 7l2.5 2.5 M14.5 14.5L17 17 M17 7l-2.5 2.5 M9.5 14.5L7 17',
  // places
  today: 'M12 3v2m0 14v2M5.6 5.6l1.4 1.4m10 10 1.4 1.4M3 12h2m14 0h2M5.6 18.4 7 17m10-10 1.4-1.4M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z',
  learn: 'M12 4 3 9l9 5 9-5-9-5Zm-6 8v4c0 1.5 2.7 3 6 3s6-1.5 6-3v-4',
  create: 'M4 20h4L19 9a2.8 2.8 0 0 0-4-4L4 16v4Zm9-13 4 4',
  notes: 'M7 3h8l4 4v14H7V3Zm7 0v5h5M10 13h6m-6 4h6',
  ask: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z',
  // things
  goal: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2Z',
  tool: 'M14.5 6.5a4 4 0 0 0-5 5L4 17l3 3 5.5-5.5a4 4 0 0 0 5-5l-2.5 2.5-2.5-.5-.5-2.5 2.5-2.5Z',
  clock: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18Z M12 7v5l3 2',
  book: 'M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3V4Z M5 17a3 3 0 0 1 3-3h10',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2V6Z M9 4v14 M15 6v14',
  search: 'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14Z M20 20l-4-4',
  check: 'M5 12l4.5 4.5L19 7',
  inbox: 'M4 13l2-8h12l2 8 M4 13v6h16v-6 M4 13h5l1 2h4l1-2h5',
  plus: 'M12 5v14 M5 12h14',
  menu: 'M4 7h16 M4 12h16 M4 17h16',
  close: 'M6 6l12 12 M18 6L6 18',
  panel: 'M4 5h16v14H4V5Z M14 5v14',
  logout: 'M10 4H5v16h5 M14 8l4 4-4 4 M18 12H9',
  key: 'M14 10a4 4 0 1 1-1.2-2.8L21 15v3h-3v-2h-2v-2h-2l-1.8-1.8',
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = 'h-5 w-5', label }: { name: IconName; className?: string; label?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}

/** Topic key (from the server's packs) to its icon. Unknown topics get the spark. */
export function topicIcon(key: string): IconName {
  const map: Record<string, IconName> = {
    music: 'music',
    programming: 'code',
    photography: 'camera',
    languages: 'speech',
    fitness: 'dumbbell',
    writing: 'pen',
    design: 'palette',
    cooking: 'pan',
    science: 'flask',
    business: 'briefcase',
  };
  return map[key] ?? 'spark';
}
