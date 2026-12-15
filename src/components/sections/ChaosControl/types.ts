export type ControlCopy = {
  headline: [[string, string], [string, string]];
  supporting: string;
  /** The two words sculpted in 3D (localised). */
  words: { from: string; to: string };
  sceneLabel: string;
  illustrative: string;
  replay: string;
};
