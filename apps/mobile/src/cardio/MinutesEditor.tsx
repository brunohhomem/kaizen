import { useState } from "react";
import { Text, TextInput, View } from "react-native";

import { Button } from "../ui/Button";

type Props = {
  title: string;
  initial: number | null;
  onSave: (minutes: number) => void;
  onDelete?: () => void;
  onBack: () => void;
};

export function MinutesEditor({ title, initial, onSave, onDelete, onBack }: Props) {
  const [text, setText] = useState(initial?.toString() ?? "");
  const minutes = /^\d+$/.test(text) ? Number(text) : 0;

  return (
    <View className="gap-4 rounded-3xl bg-card p-5">
      <Text className="font-strong text-[18px] text-chalk">{title}</Text>
      <View className="flex-row items-center gap-3">
        <TextInput
          accessibilityLabel="Minutos"
          autoFocus={initial === null}
          className="min-h-16 flex-1 rounded-2xl border border-outline text-center font-display text-[32px] text-chalk"
          keyboardType="number-pad"
          maxLength={3}
          value={text}
          onChangeText={setText}
        />
        <Text className="font-strong text-[18px] text-muted">min</Text>
      </View>
      <Button label="Salvar" disabled={minutes < 1} onPress={() => onSave(minutes)} />
      {onDelete && <Button label="Apagar" variant="outline" onPress={onDelete} />}
      <Button label="Voltar" variant="plain" onPress={onBack} />
    </View>
  );
}
