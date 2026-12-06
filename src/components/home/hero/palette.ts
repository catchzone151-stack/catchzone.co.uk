/**
 * Art-directed scene palettes for the homepage hero. Dark is a low-key
 * architectural set (charcoal-green plaster wall, brushed titanium portal);
 * light is a separate porcelain studio (ceramic wall, polished silver,
 * soft overhead light), never an inversion of the dark scene.
 */
export interface HeroPalette {
  ground: string;
  fog: string;
  fogDensity: number;
  wall: string;
  wallRoughness: number;
  frame: string;
  frameRoughness: number;
  tunnel: string;
  tunnelGlow: [string, string];
  phoneFrame: string;
  phoneBack: string;
  cardBody: string;
  /** How strongly card UI faces glow (screens are self-lit). */
  cardGlow: number;
  exposure: number;
  keyLight: number;
  ambient: number;
  innerLight: string;
  innerLightIntensity: number;
  shadowOpacity: number;
  env: {
    key: number;
    rim: number;
    rimColor: string;
    accent: number;
    accentColor: string;
    fill: number;
  };
  ui: UiPalette;
}

export interface UiPalette {
  bg: string;
  card: string;
  cardAlt: string;
  line: string;
  text: string;
  muted: string;
  signal: string;
  signalSoft: string;
  amber: string;
  amberSoft: string;
  cyan: string;
  chrome: string;
}

const UI_DARK: UiPalette = {
  bg: "#0b1110",
  card: "#121a18",
  cardAlt: "#17211e",
  line: "#22302c",
  text: "#eef4f1",
  muted: "#8d9b96",
  signal: "#3cf0c0",
  signalSoft: "rgba(60,240,192,0.14)",
  amber: "#f2b84b",
  amberSoft: "rgba(242,184,75,0.14)",
  cyan: "#4abafc",
  chrome: "#0e1513",
};

const UI_LIGHT: UiPalette = {
  bg: "#f5f8f7",
  card: "#ffffff",
  cardAlt: "#eef3f1",
  line: "#dfe7e4",
  text: "#10201a",
  muted: "#5a6b65",
  signal: "#0b8a6c",
  signalSoft: "rgba(11,138,108,0.12)",
  amber: "#a8670f",
  amberSoft: "rgba(168,103,15,0.12)",
  cyan: "#1f7fc0",
  chrome: "#eaf0ee",
};

export const HERO_DARK: HeroPalette = {
  ground: "#090d0c",
  fog: "#090d0c",
  fogDensity: 0.03,
  wall: "#1d2724",
  wallRoughness: 0.9,
  frame: "#9aa4a0",
  frameRoughness: 0.24,
  tunnel: "#0b100f",
  tunnelGlow: ["#0c2e26", "#030605"],
  phoneFrame: "#9aa5a1",
  phoneBack: "#1a2220",
  cardBody: "#0f1614",
  cardGlow: 0.85,
  exposure: 1.05,
  keyLight: 6.5,
  ambient: 0.05,
  innerLight: "#3cf0c0",
  innerLightIntensity: 2.2,
  shadowOpacity: 1,
  env: { key: 2.2, rim: 3.0, rimColor: "#e6fff7", accent: 0.7, accentColor: "#14fbc3", fill: 0.22 },
  ui: UI_DARK,
};

export const HERO_LIGHT: HeroPalette = {
  ground: "#eef2f0",
  fog: "#eef2f0",
  fogDensity: 0.03,
  wall: "#e4eae7",
  wallRoughness: 0.8,
  frame: "#c4ccc9",
  frameRoughness: 0.18,
  tunnel: "#c9d3cf",
  tunnelGlow: ["#d6f3ea", "#b9c4c0"],
  phoneFrame: "#c7cecb",
  phoneBack: "#dfe5e3",
  cardBody: "#f7faf9",
  cardGlow: 0.3,
  exposure: 1.0,
  keyLight: 2.4,
  ambient: 1.15,
  innerLight: "#9ff3dc",
  innerLightIntensity: 1.6,
  shadowOpacity: 0.55,
  env: { key: 3.2, rim: 2.2, rimColor: "#ffffff", accent: 0.55, accentColor: "#3cf0c0", fill: 1.5 },
  ui: UI_LIGHT,
};
