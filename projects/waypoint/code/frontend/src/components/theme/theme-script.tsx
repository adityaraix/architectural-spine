export const THEME_STORAGE_KEY = 'learnstuff-theme';

// Runs before paint (in <head>) so the page never flashes the wrong theme
// while React hydrates.
const script = `
(function () {
  try {
    var stored = localStorage.getItem('${THEME_STORAGE_KEY}');
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.setAttribute('data-theme', stored);
    }
  } catch (e) {}
})();
`;

export function ThemeScript() {
  // eslint-disable-next-line react/no-danger -- static inline script, no user input
  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
