import { CursorReadout } from "@/components/layout/CursorReadout";

/**
 * Ambient drafting-sheet effects live here: the faint static grid, and (desktop only, hero only)
 * a coordinate readout that follows the pointer. Neither carries content.
 */
export function DraftingBackground() {
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <div className="draft-grid absolute inset-0" />
      </div>
      <CursorReadout targetId="hero" />
    </>
  );
}
