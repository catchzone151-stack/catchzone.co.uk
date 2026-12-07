/**
 * Where the homepage journey's stage captions sit, measured from the page
 * layout in viewport NDC (−1…1, y up): a column on the left (wide layouts)
 * or a band along the bottom (portrait and narrow layouts). The page updates
 * it on resize and the scene reads it every frame, so the BUILD foreground
 * devices keep clear of the caption. Kept free of three.js so the page can
 * import it without pulling the 3D bundle forward.
 */
export interface CaptionArea {
  column: boolean;
  /** Right edge of the caption column. */
  right: number;
  /** Top edge of the caption band. */
  top: number;
  /** Bottom edge of the site header, or of the playback controls when they sit below it. */
  ceiling: number;
}

/** Before the layout has been measured: no constraint. */
export const OPEN_AREA: CaptionArea = { column: true, right: -1, top: -1, ceiling: 1 };
