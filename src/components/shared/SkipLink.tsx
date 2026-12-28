/** First focusable element on a page: jumps keyboard users past the header to <main id="main">. */
export function SkipLink() {
  return (
    <a
      href="#main"
      className="label-mono sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-4 focus:z-[100] focus:border focus:border-hairline focus:bg-background focus:px-4 focus:py-2"
    >
      Skip to content
    </a>
  );
}
