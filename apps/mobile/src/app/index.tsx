import { router, Stack } from "expo-router";
import { Text, View } from "react-native";

import { Button } from "../ui/Button";

export default function Today() {
  return (
    <View className="flex-1 justify-center gap-6 bg-slate-900 p-6">
      <Stack.Screen options={{ title: "Hoje" }} />
      <Text className="text-center text-4xl font-bold text-emerald-400">Kaizen</Text>
      <Button label="Preparar o celular" variant="primary" onPress={() => router.push("/phone-setup")} />
    </View>
  );
}
