import Constants from "expo-constants";

const SERVER_PORT = 8787;

/**
 * Where the server lives. Expo Go already knows the laptop's Wi-Fi address (it loads the app
 * from it), so we reuse that address with the server's port. Set EXPO_PUBLIC_API_URL to override.
 */
export function resolveApiUrl(): string {
  const override = process.env.EXPO_PUBLIC_API_URL;
  if (override) return override.replace(/\/$/, "");
  const host = Constants.expoConfig?.hostUri?.split(":")[0];
  return `http://${host ?? "localhost"}:${SERVER_PORT}`;
}

export const API_URL = resolveApiUrl();
