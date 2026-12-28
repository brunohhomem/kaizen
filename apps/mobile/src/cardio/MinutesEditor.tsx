import { useState } from "react";
import { Text, View } from "react-native";

import { Button } from "../ui/Button";

const STEP = 5;

type Props = {
  title: string;
  initial: number;
  onSave: (minutes: number) => void;
  onDelete?: () => void;
  onBack: () => void;
};

export function MinutesEditor({ title, initial, onSave, onDelete, onBack }: Props) {
  const [minutes, setMinutes] = useState(initial);

  return (
    <View className="gap-4 rounded-3xl bg-slate-800 p-5">
      <Text className="text-xl font-bold text-slate-50">{title}</Text>
      <View className="flex-row items-center gap-4">
        <Button label="−" className="w-20" onPress={() => setMinutes((n) => Math.max(STEP, n - STEP))} />
        <Text className="flex-1 text-center text-3xl font-bold text-slate-50">{minutes} min</Text>
        <Button label="+" className="w-20" onPress={() => setMinutes((n) => n + STEP)} />
      </View>
      <Button label="Salvar" variant="primary" onPress={() => onSave(minutes)} />
      {onDelete && <Button label="Apagar" variant="danger" onPress={onDelete} />}
      <Button label="Voltar" variant="plain" onPress={onBack} />
    </View>
  );
}
