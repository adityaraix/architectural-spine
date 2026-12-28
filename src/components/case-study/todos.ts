/**
 * Unfinished text is marked `TODO(Aditya)` in the data. It shows as a dashed box while
 * developing and is left out of the public build.
 */
export const isTodo = (t: string) => t.startsWith("TODO(");
export const SHOW_TODOS = import.meta.env.DEV;
export const publicItems = (items: string[]) =>
  SHOW_TODOS ? items : items.filter((t) => !isTodo(t));
