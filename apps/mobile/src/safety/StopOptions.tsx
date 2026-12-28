import type { StopReason } from "@kaizen/core";
import { Text, View } from "react-native";

import { Button } from "../ui/Button";
import { WarningSignButton } from "./WarningSignButton";

const OPTIONS: { reason: StopReason; label: string }[] = [
  { reason: "time", label: "Acabou o tempo" },
  { reason: "tired", label: "Cansaço" },
  { reason: "pain", label: "Dor em músculo ou articulação" },
];

export function StopOptions({ onSelect, onBack }: { onSelect: (reason: StopReason) => void; onBack: () => void }) {
  return (
    <View className="flex-1 justify-center gap-4 bg-slate-900 p-6">
      <Text className="mb-2 text-2xl font-bold text-slate-50">Por que parar?</Text>
      <WarningSignButton onPress={() => onSelect("warning-sign")} />
      {OPTIONS.map(({ reason, label }) => (
        <Button
          key={reason}
          label={label}
          onPress={() => onSelect(reason)}
        />
      ))}
      <Button label="Voltar" onPress={onBack} variant="plain" />
    </View>
  );
}
