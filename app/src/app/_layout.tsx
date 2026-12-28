import {
  Nunito_400Regular,
  Nunito_600SemiBold,
  Nunito_700Bold,
  Nunito_800ExtraBold,
  useFonts,
} from "@expo-google-fonts/nunito";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { setAudioModeAsync } from "expo-audio";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { SessionProvider, useSession } from "../shared/session/SessionProvider";
import { colors, fonts } from "../shared/theme";

void SplashScreen.preventAutoHideAsync();
// Let questions play even when the iPhone's silent switch is on.
setAudioModeAsync({ playsInSilentMode: true }).catch(() => { });

export default function RootLayout() {
  const [queryClient] = useState(
    () => new QueryClient({ defaultOptions: { queries: { retry: 1, staleTime: 30_000 } } }),
  );
  return (
    <QueryClientProvider client={queryClient}>
      <SessionProvider>
        <StatusBar style="dark" />
        <RootStack />
      </SessionProvider>
    </QueryClientProvider>
  );
}

function RootStack() {
  const { ready, signedIn } = useSession();
  const [fontsLoaded, fontError] = useFonts({
    Nunito_400Regular,
    Nunito_600SemiBold,
    Nunito_700Bold,
    Nunito_800ExtraBold,
  });
  // If the font fails to load we still start, using the system font.
  const loaded = ready && (fontsLoaded || !!fontError);

  useEffect(() => {
    if (loaded) void SplashScreen.hideAsync();
  }, [loaded]);

  if (!loaded) return null;

  return (
    <Stack
      screenOptions={{
        headerStyle: { backgroundColor: colors.cream },
        headerShadowVisible: false,
        headerTintColor: colors.ink,
        headerTitleStyle: { fontFamily: fonts.bold },
        headerBackButtonDisplayMode: "minimal",
        contentStyle: { backgroundColor: colors.cream },
      }}
    >
      {/* Signed-in screens. Without a token, Expo Router sends you to onboarding instead. */}
      <Stack.Protected guard={signedIn}>
        <Stack.Screen name="(tabs)" options={{ headerShown: false, title: "Home" }} />
        <Stack.Screen name="parent/new" options={{ title: "Add a parent", presentation: "modal" }} />
        <Stack.Screen name="parent/[parentId]/index" options={{ title: "Details" }} />
        <Stack.Screen name="parent/[parentId]/edit" options={{ title: "Edit details" }} />
        <Stack.Screen name="parent/[parentId]/call" options={{ title: "Before you call" }} />
        <Stack.Screen name="parent/[parentId]/book" options={{ title: "Family Book" }} />
        <Stack.Screen name="call/[callId]/debrief" options={{ title: "Check in" }} />
        <Stack.Screen name="call/[callId]/reveal" options={{ title: "How it went" }} />
      </Stack.Protected>
      {/* Opened by a parent from a link, signed in or not. */}
      <Stack.Screen name="kahaani/[token]" options={{ headerShown: false, title: "Baatein" }} />
      <Stack.Protected guard={!signedIn}>
        <Stack.Screen name="onboarding/index" options={{ headerShown: false, title: "Welcome" }} />
        <Stack.Screen name="onboarding/profile" options={{ title: "Your profile" }} />
      </Stack.Protected>
    </Stack>
  );
}
