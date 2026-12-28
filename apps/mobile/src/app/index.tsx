import { uuidv7 } from "@kaizen/core";
import { getRandomBytes } from "expo-crypto";
import { Stack } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

export default function Today() {
  const [id] = useState(() => uuidv7(Date.now(), getRandomBytes(10)));

  return (
    <View className="flex-1 items-center justify-center gap-4 bg-slate-900 p-6">
      <Stack.Screen options={{ title: "Hoje" }} />
      <Text className="text-4xl font-bold text-emerald-400">Kaizen</Text>
      <Text className="text-center text-base text-slate-300">{id}</Text>
    </View>
  );
}
