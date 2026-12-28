import "../global.css";

import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect } from "react";

import { scheduleWeeklyReminder } from "../measurements/weeklyReminder";

export default function RootLayout() {
  useEffect(() => void scheduleWeeklyReminder(), []);

  return (
    <>
      <StatusBar style="light" />
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: "#0f172a" },
          headerTintColor: "#f8fafc",
          contentStyle: { backgroundColor: "#0f172a" },
        }}
      />
    </>
  );
}
