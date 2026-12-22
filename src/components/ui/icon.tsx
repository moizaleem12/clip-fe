import type { SVGProps } from "react";

const paths = {
  trash: "M3 6h18M9 6V3h6v3M5 6l1 14q0 1 1 1h10q1 0 1-1l1-14M10 10v7m4-7v7",
  pip: "M10 20H5a3 3 0 0 1-3-3V6a3 3 0 0 1 3-3h14a3 3 0 0 1 3 3v5M9 8l5 3-5 3ZM16 21v-6h6m-6 0 6 6",
  pause: "M5 4h4v16H5ZM15 4h4v16h-4Z",
  volumeOn: "M3 9h4l5-4v14l-5-4H3ZM16 9q3 3 0 6m3-9q6 6 0 12",
  volumeOff: "M3 9h4l5-4v14l-5-4H3ZM16 10l5 5m0-5-5 5",
  fullscreen: "M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5",
  star: "m12 2 3 6.4 7 .9-5.1 4.9 1.3 7L12 18l-6.2 3.2 1.3-7L2 9.3l7-.9Z",
  download: "M12 3v12m-5-5 5 5 5-5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4",
  quote: "M5 14V5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-2M6 13H3v4h3v-4m0 4-2 4m9-8h-3v4h3v-4m0 4-2 4",
  more: "M4 12a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0m7 0a1 1 0 1 0 2 0 1 1 0 1 0-2 0",
  pencil: "M4 16 16.5 3.5a2 2 0 0 1 3 3L7 19H4Zm10-10 3 3M3 22h18",
  upgrade: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM12 17V7m-4 4 4-4 4 4",
  devices: "M11 17H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v2M8 17v4m-3 0h6M16 10h5a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-5a1 1 0 0 1-1-1V11a1 1 0 0 1 1-1ZM18 19h1",
  person: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21a9 7 0 0 1 18 0Z",
  crown: "M3 7l5 4 4-7 4 7 5-4-2 12H5L3 7Z",
  globe: "M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM2 12h20M12 2c-6 5-6 15 0 20 6-5 6-15 0-20Z",
  logout: "M10 4H5a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h5M10 12h11m-5-5 5 5-5 5",
  bell: "M5 10a7 7 0 0 1 14 0c0 5 2 5 2 7H3c0-2 2-2 2-7ZM10 20q2 3 4 0",
  shield: "M12 2 3 6v5q0 7 9 11 9-4 9-11V6ZM8 12l3 3 5-6",
  library: "M5.5 10h13a2 2 0 0 1 1.98 2.3l-1.2 8A2 2 0 0 1 17.3 22H6.7a2 2 0 0 1-1.98-1.7l-1.2-8A2 2 0 0 1 5.5 10Z",
  home: "m3 10 9-7 9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z",
  grid: "M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z",
  scissors:
    "m8 8 13 13M8 16 21 3M3 3a3 3 0 1 0 4 4 3 3 0 0 0-4-4ZM3 17a3 3 0 1 0 4 4 3 3 0 0 0-4-4Z",
  sparkle:
    "m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5ZM20 2v4m-2-2h4",
  replace: "M20 7h-5m5 0V2M4 17h5m-5 0v5M20 7a8 8 0 0 0-14-2M4 17a8 8 0 0 0 14 2",
  plus: "M12 5v14M5 12h14",
  search: "M21 21l-5-5M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0",
  chevron: "m8 10 4 4 4-4",
  play: "m9 5 11 7-11 7Z",
  link: "M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-2 2M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l2-2",
  upload: "M12 16V3m-5 5 5-5 5 5M4 16v5h16v-5",
  clock: "M12 8v5l3 2M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  video: "M10 8.8 15.5 12 10 15.2Z",
  folder: "M3 5h6l2 3h10v12H3Z",
  help: "M9 9a3 3 0 1 1 4 3v2m-1 3h.01M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0",
  sun: "M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0",
  moon: "M20 15A9 9 0 0 1 9 4a9 9 0 1 0 11 11Z",
  menu: "M4 6h16M4 12h16M4 18h16",
  close: "m6 6 12 12M6 18 18 6",
  check: "m5 12 4 4L19 6",
  image: "M3 3h18v18H3zM3 17l6-6 4 4 3-3 5 5M9 7h.01",
  bolt: "m13 2-9 12h7l-1 8 10-12h-7Z",
  list: "M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01",
  refresh: "M21 12a9 9 0 0 0-9-9 9.75 9.75 0 0 0-6.74 2.74L3 8m0-5v5h5M3 12a9 9 0 0 0 9 9 9.75 9.75 0 0 0 6.74-2.74L21 16m0 5v-5h-5",
  settings: "M12.22 2h-.44a2 2 0 0 0-2 2v.18a2 2 0 0 1-1 1.73l-.43.25a2 2 0 0 1-2 0l-.15-.08a2 2 0 0 0-2.73.73l-.22.38a2 2 0 0 0 .73 2.73l.15.1a2 2 0 0 1 1 1.72v.51a2 2 0 0 1-1 1.74l-.15.09a2 2 0 0 0-.73 2.73l.22.38a2 2 0 0 0 2.73.73l.15-.08a2 2 0 0 1 2 0l.43.25a2 2 0 0 1 1 1.73V20a2 2 0 0 0 2 2h.44a2 2 0 0 0 2-2v-.18a2 2 0 0 1 1-1.73l.43-.25a2 2 0 0 1 2 0l.15.08a2 2 0 0 0 2.73-.73l.22-.39a2 2 0 0 0-.73-2.73l-.15-.08a2 2 0 0 1-1-1.74v-.5a2 2 0 0 1 1-1.74l.15-.09a2 2 0 0 0 .73-2.73l-.22-.38a2 2 0 0 0-2.73-.73l-.15.08a2 2 0 0 1-2 0l-.43-.25a2 2 0 0 1-1-1.73V4a2 2 0 0 0-2-2z M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z",
  layers: "m12 2 10 5.5L12 13 2 7.5 12 2zm0 8.5 10 5.5-10 5.5-10-5.5 10-5.5z",
} as const;
export type IconName = keyof typeof paths;
export function Icon({
  name,
  size = 20,
  ...props
}: SVGProps<SVGSVGElement> & { name: IconName; size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={name === "video" ? 1.6 : 1.65}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {name === "video" && <rect x="2" y="4" width="20" height="16" rx="5" />}
      <path d={paths[name]} fill={name === "video" ? "currentColor" : undefined} />
      {name === "library" && (
        <g className="library-lines">
          <path d="M5 6h14" />
          <path d="M7 2h10" />
        </g>
      )}
    </svg>
  );
}



