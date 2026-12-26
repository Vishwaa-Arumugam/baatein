import Constants from "expo-constants";
import { Platform } from "react-native";

const SERVER_PORT = 8787;

/**
 * Where the server lives:
 * 1. EXPO_PUBLIC_API_URL, if set.
 * 2. While developing, Expo knows the laptop's address (the app is loaded from it), so use that
 *    with the server's port. This is how the phone finds the laptop over Wi-Fi.
 * 3. The published web app is served by the Baatein server itself, so it talks to its own address.
 */
export function resolveApiUrl(): string {
  const override = process.env.EXPO_PUBLIC_API_URL;
  if (override) return override.replace(/\/$/, "");

  const devHost = Constants.expoConfig?.hostUri?.split(":")[0];
  if (devHost) return `http://${devHost}:${SERVER_PORT}`;

  if (Platform.OS === "web" && typeof window !== "undefined") return window.location.origin;
  return `http://localhost:${SERVER_PORT}`;
}

export const API_URL = resolveApiUrl();
