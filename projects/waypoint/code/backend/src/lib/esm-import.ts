/**
 * Loads an ESM-only package from this CommonJS build. TypeScript would rewrite
 * a plain `import()` into `require()` here, which cannot load ESM, so the
 * native dynamic import is built at runtime instead.
 *
 * The test runner executes code in a sandbox that refuses dynamically created
 * imports. There a plain `import()` is the one that works, so it is the
 * fallback for that specific failure only; anything else still surfaces.
 */
export async function importEsm<T>(specifier: string): Promise<T> {
  try {
    return (await new Function('s', 'return import(s)')(specifier)) as T;
  } catch (error) {
    if (error instanceof TypeError && /dynamic import callback/i.test(error.message)) {
      return (await import(specifier)) as T;
    }
    throw error;
  }
}
