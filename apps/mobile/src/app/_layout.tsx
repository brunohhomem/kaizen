import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "../../theme";
import { scheduleWeeklyReminder } from "../measurements/weeklyReminder";

export default function RootLayout() {
  const { bottom } = useSafeAreaInsets();
  useEffect(() => void scheduleWeeklyReminder(), []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerTitleStyle: { fontFamily: fonts.strong },
          headerStyle: { backgroundColor: colors.ink },
          headerTintColor: colors.chalk,
          // Android draws the app behind the navigation bar, which would cover the last button.
          contentStyle: { backgroundColor: colors.ink, paddingBottom: bottom },
        }}
      >
        {/* The tab bar already leaves room for the navigation bar. */}
        <Stack.Screen name="(tabs)" options={{ headerShown: false, contentStyle: { backgroundColor: colors.ink } }} />
        {/* A double tap must not open the same screen twice. */}
        <Stack.Screen name="workout" dangerouslySingular options={{ headerShown: false }} />
        <Stack.Screen name="rope" dangerouslySingular options={{ headerShown: false }} />
        <Stack.Screen name="measure" dangerouslySingular options={{ headerShown: false }} />
        <Stack.Screen name="walk" dangerouslySingular />
        <Stack.Screen name="walk-summary" dangerouslySingular />
        <Stack.Screen name="history" dangerouslySingular />
      </Stack>
    </>
  );
}
