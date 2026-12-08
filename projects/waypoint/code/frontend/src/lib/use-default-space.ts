// The current space now lives in a shared context so that switching spaces updates every page.
// This path is kept so the pages that import it do not have to change.
export { useDefaultSpace } from './space-context';
