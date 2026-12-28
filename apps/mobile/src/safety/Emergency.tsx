import { Stack } from "expo-router";
import { Linking, Text, View } from "react-native";

import { Button } from "../ui/Button";

/** Shown after a warning sign. The workout is already over: there is no way back to it. */
export function Emergency({ onClose }: { onClose: () => void }) {
  return (
    <View className="flex-1 justify-center gap-8 bg-red-800 p-6">
      <Stack.Screen options={{ headerShown: false }} />
      <Text className="text-center text-4xl font-bold text-white">
        Pare agora. Procure atendimento imediato. Ligue 192 (SAMU).
      </Text>
      <Button label="Ligar 192" variant="light" className="min-h-20" onPress={() => Linking.openURL("tel:192")} />
      <Button label="Fechar" variant="plain" onPress={onClose} />
    </View>
  );
}
