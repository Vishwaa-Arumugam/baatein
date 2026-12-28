import Constants from "expo-constants";
import { Platform } from "react-native";

const SERVER_PORT = 8787;

/**
 * Where the server lives:
 * 1. EXPO_PUBLIC_API_URL, if set.
 * 2. In a browser: the published web app is served by the Baatein server itself, so it talks to
 *    its own address. While developing, the page comes from Expo (port 8081), so use the same
 *    host with the server's port instead.
 * 3. On a phone while developing, Expo knows the laptop's address (the app is loaded from it),
 *    so use that with the server's port. This is how the phone finds the laptop over Wi-Fi.
 */
export function resolveApiUrl(): string {
  const override = process.env.EXPO_PUBLIC_API_URL;
  if (override) return override.replace(/\/$/, "");

  if (Platform.OS === "web" && typeof window !== "undefined") {
    const { protocol, hostname, origin } = window.location;
    if (__DEV__) return `${protocol}//${hostname}:${SERVER_PORT}`;
    return origin;
  }

  const devHost = Constants.expoConfig?.hostUri?.split(":")[0];
  if (devHost) return `http://${devHost}:${SERVER_PORT}`;
  return `http://localhost:${SERVER_PORT}`;
}

export const API_URL = resolveApiUrl();
