import type { StopReason } from "@kaizen/core";
import { Pressable, Text, View } from "react-native";

import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";

const OPTIONS: { reason: StopReason; label: string }[] = [
  { reason: "time", label: "Acabou o tempo" },
  { reason: "tired", label: "Cansei" },
  { reason: "pain", label: "Estou com dor" },
];

export function StopOptions({ onSelect, onBack }: { onSelect: (reason: StopReason) => void; onBack: () => void }) {
  return (
    <KeyboardScroll>
      <View className="mt-12 gap-3">
        <Text className="font-display text-[34px] leading-[38px] tracking-[-1px] text-chalk">Parar por quê?</Text>
        <Text className="font-body text-[17px] text-muted">O que você já fez fica salvo.</Text>
      </View>
      <View className="gap-3">
        {OPTIONS.map(({ reason, label }) => (
          <Pressable
            key={reason}
            accessibilityRole="button"
            onPress={() => onSelect(reason)}
            className="min-h-[68px] justify-center rounded-2xl bg-control px-5 active:opacity-70"
          >
            <Text className="font-strong text-[19px] text-chalk">{label}</Text>
          </Pressable>
        ))}
      </View>
      <Button label="Continuar" variant="primary" className="mt-auto" onPress={onBack} />
    </KeyboardScroll>
  );
}
