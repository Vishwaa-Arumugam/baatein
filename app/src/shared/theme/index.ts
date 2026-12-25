// "Chai & Marigold". Coral means "act", teal means "it's okay".
export const colors = {
  coral: "#E8572A", // icons and large text only
  coralDeep: "#C2461B", // buttons with white text
  coralSoft: "#FDE6DA",
  teal: "#0E6B68",
  tealSoft: "#DDF0EE",
  cream: "#FFF8F1",
  card: "#FFFFFF",
  ink: "#2A1E17",
  inkMuted: "#6E5D52",
  line: "#EFE3D8",
  error: "#B42318",
  white: "#FFFFFF",
} as const;

export const fonts = {
  regular: "Nunito_400Regular",
  semibold: "Nunito_600SemiBold",
  bold: "Nunito_700Bold",
  extrabold: "Nunito_800ExtraBold",
} as const;

export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 } as const;
export const radius = { md: 16, lg: 24, pill: 999 } as const;
/** Minimum touch target, so buttons are easy to hit. */
export const touch = 48;
