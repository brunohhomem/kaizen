import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { scheduleWeeklyReminder } from "../measurements/weeklyReminder";

export default function RootLayout() {
  const { bottom } = useSafeAreaInsets();
  useEffect(() => void scheduleWeeklyReminder(), []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0f172a" },
          headerTintColor: "#f8fafc",
          // Android draws the app behind the navigation bar, which would cover the last button.
          contentStyle: { backgroundColor: "#0f172a", paddingBottom: bottom },
        }}
      >
        {/* A double tap must not open the same screen twice. */}
        <Stack.Screen name="workout" dangerouslySingular />
        <Stack.Screen name="rope" dangerouslySingular />
        <Stack.Screen name="measurements" dangerouslySingular />
      </Stack>
    </>
  );
}
