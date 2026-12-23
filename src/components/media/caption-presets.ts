export const presets = {
  "Word Cut": ["#ffffff", "None", "Montserrat", "As typed"],
  "Marker Sweep": ["#c9adff", "Sweep", "Bebas Neue", "Uppercase"],
  "Negative keywords": ["#c18e6e", "Fade", "Heavy", "Uppercase"],
  Karaoke: ["#16f339", "Pop", "Heavy", "Uppercase"],
  Handwritten: ["#ffdf42", "Underline", "Caveat", "As typed"],
  Mozi: ["#43ff61", "Bounce", "Heavy", "Uppercase"],
  Simple: ["#ffffff", "None", "Bebas Neue", "Uppercase"],
  "Soft Build": ["#ffffff", "Fade", "Montserrat", "As typed"],
  Typewriter: ["#ffda31", "Cursor", "JetBrains Mono", "As typed"],
  Glide: ["#ff5335", "Box", "Heavy", "As typed"],
  Doodle: ["#ffd65a", "Pop", "Patrick Hand", "As typed"],
  Editorial: ["#ffc782", "Fade", "Montserrat", "As typed"],
} as const;

export type Style = keyof typeof presets;
export const styles = Object.keys(presets) as Style[];
export const fonts = {
  "Bebas Neue": '"Bebas Neue", Impact, sans-serif',
  Montserrat: 'Montserrat, Arial, sans-serif',
  Caveat: 'Caveat, cursive',
  "Patrick Hand": '"Patrick Hand", cursive',
  "JetBrains Mono": '"JetBrains Mono", monospace',
  "Playfair Display": '"Playfair Display", Georgia, serif',
  Condensed: 'Impact, "Arial Narrow", sans-serif',
  Heavy: '"Arial Black", Arial, sans-serif',
  Sans: 'Arial, sans-serif',
  Script: '"Segoe Print", "Comic Sans MS", cursive',
  Mono: 'Consolas, monospace',
  Serif: 'Georgia, serif',
};
export const effects = ["None", "Sweep", "Bounce", "Underline", "Box", "Pop", "Fade", "Cursor"] as const;

export function defaults(style: Style) {
  const [accent, effect, font, casing] = presets[style];
  return {
    style, accent: String(accent), effect, font: font as keyof typeof fonts,
    casing, weight: font === "Bebas Neue" || style === "Soft Build" ? "Regular" : "Bold",
    color: "#ffffff", shadow: "#101014", ink: style === "Glide" ? "#ffffff" : "#121216",
    size: 100, count: style === "Word Cut" ? 1 : 3,
  };
}
export type Look = ReturnType<typeof defaults>;
