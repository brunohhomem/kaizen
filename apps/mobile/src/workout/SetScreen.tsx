import { type Effort, type ExerciseTemplate, parseDecimal } from "@kaizen/core";
import { useState } from "react";
import { ScrollView, Text, TextInput, View } from "react-native";

import { Button } from "../ui/Button";

const EFFORTS: { effort: Effort; label: string }[] = [
  { effort: "0-1", label: "0-1" },
  { effort: "2-3", label: "2-3" },
  { effort: "4+", label: "4 ou mais" },
];

const TIMED_LABELS: Record<Effort, string> = { "0-1": "Nada", "2-3": "Um pouco", "4+": "Bastante" };

type Props = {
  exercise: ExerciseTemplate;
  position: string;
  setNumber: number;
  previous: { amount: number; loadKg: number | null } | null;
  onLog: (input: { amount: number; loadKg: number | null; effort: Effort }) => void;
  onSkip: () => void;
  onPain: () => void;
  onStop: () => void;
};

/** Mount with a new `key` for each set, so the fields start from the latest values. */
export function SetScreen({ exercise, position, setNumber, previous, onLog, onSkip, onPain, onStop }: Props) {
  const { target } = exercise;
  const timed = target.kind === "seconds";
  const unit = timed ? "s" : "reps";
  const step = timed ? 5 : 1;
  const loadLabel = exercise.pair ? "kg de anilhas em cada halter" : "kg de anilhas";

  const [amount, setAmount] = useState(previous?.amount ?? target.min);
  const [loadText, setLoadText] = useState(previous?.loadKg?.toString().replace(".", ",") ?? "");
  const loadKg = parseDecimal(loadText);
  const invalidLoad = exercise.usesLoad && loadText.trim() !== "" && loadKg === null;

  return (
    <ScrollView
      className="flex-1 bg-slate-900"
      contentContainerClassName="grow justify-between gap-6 p-6"
      keyboardShouldPersistTaps="handled"
    >
      <View className="gap-2">
        <Text className="text-base text-slate-400">{position}</Text>
        <Text className="text-3xl font-bold text-slate-50">{exercise.name}</Text>
        <Text className="text-lg text-slate-300">
          Série {setNumber} de {exercise.sets} · {target.min} a {target.max} {unit}
          {exercise.perSide ? " de cada lado" : ""}
        </Text>
        <Text className="text-lg text-emerald-300">{exercise.cue}</Text>
      </View>

      <View className="gap-6">
        <View className="flex-row items-center justify-between gap-4">
          <Button label="−" className="w-20" onPress={() => setAmount((n) => Math.max(step, n - step))} />
          <Text className="flex-1 text-center text-4xl font-bold text-slate-50">
            {amount} {unit}
          </Text>
          <Button label="+" className="w-20" onPress={() => setAmount((n) => n + step)} />
        </View>

        {exercise.usesLoad ? (
          <View className="gap-1">
            <View className="flex-row items-center gap-3">
              <Text className="flex-1 text-lg text-slate-300">{loadLabel}</Text>
              <TextInput
                accessibilityLabel={loadLabel}
                className="min-h-14 w-28 rounded-2xl bg-slate-800 px-4 text-center text-xl text-slate-50"
                keyboardType="decimal-pad"
                placeholder="0"
                placeholderTextColor="#64748b"
                selectTextOnFocus
                value={loadText}
                onChangeText={setLoadText}
              />
            </View>
            {invalidLoad && <Text className="text-base text-amber-300">Digite só o número, como 7,5</Text>}
          </View>
        ) : (
          <Text className="text-center text-lg text-slate-400">Sem carga</Text>
        )}
      </View>

      <View className="gap-3">
        <Text className="text-center text-xl font-semibold text-slate-50">
          {timed ? "Quanto ainda aguentava?" : "Quantas ainda sobravam?"}
        </Text>
        <View className="flex-row gap-3">
          {EFFORTS.map(({ effort, label }) => (
            <Button
              key={effort}
              variant="primary"
              className="min-h-20 flex-1"
              disabled={invalidLoad}
              label={timed ? TIMED_LABELS[effort] : label}
              onPress={() => onLog({ amount, loadKg: exercise.usesLoad ? loadKg : null, effort })}
            />
          ))}
        </View>
      </View>

      <View className="flex-row gap-3">
        <Button label="Pular" className="flex-1" onPress={onSkip} />
        <Button label="Sinto dor" className="flex-1" onPress={onPain} />
        <Button label="Parar" className="flex-1" onPress={onStop} />
      </View>
    </ScrollView>
  );
}
