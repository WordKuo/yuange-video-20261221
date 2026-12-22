import { createContext, useContext } from "react";
export const themes = {
  dark: {
    bg: "#0B0B10",
    card: "rgba(255,255,255,.06)",
    edge: "rgba(255,255,255,.12)",
    ink: "#fff",
    muted: "rgba(255,255,255,.62)",
    accent: "#F5C518",
    purple: "#8B5CF6",
    strip: "rgba(0,0,0,.82)",
    grid: "rgba(255,255,255,.05)",
  },
  paper: {
    bg: "#F7F1E3",
    card: "#FFFDF6",
    edge: "#E7DCC4",
    ink: "#1A1A1A",
    muted: "#70695c",
    accent: "#C8402A",
    purple: "#C8402A",
    strip: "#fff",
    grid: "rgba(105,80,40,.045)",
  },
};
export type Theme = keyof typeof themes;
export const Palette = createContext(themes.dark);
export const useColors = () => useContext(Palette);
