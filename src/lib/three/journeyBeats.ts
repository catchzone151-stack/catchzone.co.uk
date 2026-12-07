/**
 * Progress windows for the homepage journey captions. Kept free of
 * three.js so the DOM layer can import them without pulling the renderer
 * into the page bundle (the canvas itself is lazy-loaded).
 *
 * Progress is time-based (see journeyPlayback.ts): the sequence plays by
 * itself and holds on the finished ecosystem, so SHIP never fades out and
 * the primary calls to action return beside it (`final`).
 */
export const beats = {
  heroOut: [0.0, 0.055] as const,
  idea: [0.15, 0.19, 0.29, 0.32] as const,
  design: [0.37, 0.405, 0.505, 0.535] as const,
  build: [0.575, 0.61, 0.7, 0.735] as const,
  ship: [0.75, 0.79, 2, 2.01] as const,
  /** Start a Project / Explore Capabilities join the held SHIP caption. */
  final: [0.94, 1.0] as const,
};
