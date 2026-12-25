import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const KEY = "baatein.token";

// The phone's encrypted keychain on iOS/Android. The browser has no keychain, so web uses localStorage.
export const tokenStore = {
  get: (): Promise<string | null> =>
    Platform.OS === "web" ? Promise.resolve(localStorage.getItem(KEY)) : SecureStore.getItemAsync(KEY),
  set: (token: string): Promise<void> =>
    Platform.OS === "web" ? Promise.resolve(localStorage.setItem(KEY, token)) : SecureStore.setItemAsync(KEY, token),
  clear: (): Promise<void> =>
    Platform.OS === "web" ? Promise.resolve(localStorage.removeItem(KEY)) : SecureStore.deleteItemAsync(KEY),
};
