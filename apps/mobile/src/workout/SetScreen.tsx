import { type Effort, type ExerciseTemplate, parseDecimal } from "@kaizen/core";
import { type ReactNode, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

import { colors } from "../../theme";
import { KeyboardScroll } from "../ui/KeyboardScroll";
import { Stepper } from "../ui/Stepper";
import { loadLabel } from "./loadLabel";

const EFFORTS: { effort: Effort; reps: { title: string; detail: string }; timed: string }[] = [
  { effort: "0-1", reps: { title: "0-1", detail: "quase nada" }, timed: "Nada" },
  { effort: "2-3", reps: { title: "2-3", detail: "no ponto" }, timed: "Um pouco" },
  { effort: "4+", reps: { title: "4+", detail: "sobrou" }, timed: "Bastante" },
];

type Props = {
  topBar: ReactNode;
  exercise: ExerciseTemplate;
  setNumber: number;
  previous: { amount: number; loadKg: number | null } | null;
  onLog: (input: { amount: number; loadKg: number | null; effort: Effort }) => void;
  onPain: () => void;
};

/** Mount with a new `key` for each set, so the fields start from the latest values. */
export function SetScreen({ topBar, exercise, setNumber, previous, onLog, onPain }: Props) {
  const { target } = exercise;
  const timed = target.kind === "seconds";
  const unit = timed ? "s" : "reps";
  const step = timed ? 5 : 1;

  const [amount, setAmount] = useState(previous?.amount ?? target.min);
  const [loadText, setLoadText] = useState(previous?.loadKg?.toString().replace(".", ",") ?? "");
  const loadKg = parseDecimal(loadText);
  const invalidLoad = exercise.usesLoad && loadText.trim() !== "" && loadKg === null;

  return (
    <KeyboardScroll>
      {topBar}
      <View className="gap-2.5">
        <Text className="font-display text-[30px] leading-[34px] tracking-[-1px] text-chalk">{exercise.name}</Text>
        <Text className="font-body text-[17px] leading-6 text-muted">{exercise.cue}</Text>
      </View>

      <View className="gap-3.5 rounded-3xl bg-card p-[18px]">
        <View className="flex-row flex-wrap justify-between gap-x-3">
          <Text className="font-strong text-[16px] text-chalk">
            Série {setNumber} de {exercise.sets}
          </Text>
          <Text className="font-strong text-[16px] text-muted">
            {target.min} a {target.max} {unit}
            {exercise.perSide ? " de cada lado" : ""}
          </Text>
        </View>
        <Stepper
          value={String(amount)}
          unit={timed ? "segundos" : exercise.perSide ? "reps de cada lado" : "reps"}
          onMinus={() => setAmount((n) => Math.max(step, n - step))}
          onPlus={() => setAmount((n) => n + step)}
          minusLabel={timed ? "Menos 5 segundos" : "Menos uma repetição"}
          plusLabel={timed ? "Mais 5 segundos" : "Mais uma repetição"}
        />
        {exercise.usesLoad && (
          <View className="items-center gap-1 border-t border-line pt-3.5">
            <TextInput
              accessibilityLabel={loadLabel(exercise)}
              className="min-h-14 w-36 rounded-2xl border border-outline px-3 text-center font-display text-[28px] text-chalk"
              keyboardType="decimal-pad"
              placeholder="0"
              placeholderTextColor={colors.outline}
              selectTextOnFocus
              value={loadText}
              onChangeText={setLoadText}
            />
            <Text className="font-body text-[15px] text-muted">{loadLabel(exercise)}</Text>
            {invalidLoad && <Text className="font-body text-[15px] text-pain">Digite só o número, como 7,5</Text>}
          </View>
        )}
      </View>

      <View className="mt-auto gap-3">
        <Text className="font-strong text-[18px] text-chalk">
          {timed ? "Quanto ainda aguentava?" : "Quantas reps ainda sobravam?"}
        </Text>
        <View className="flex-row gap-2.5">
          {EFFORTS.map(({ effort, reps, timed: label }) => (
            <Pressable
              key={effort}
              accessibilityRole="button"
              accessibilityState={{ disabled: invalidLoad }}
              disabled={invalidLoad}
              onPress={() => onLog({ amount, loadKg: exercise.usesLoad ? loadKg : null, effort })}
              className={`min-h-[84px] flex-1 items-center justify-center rounded-2xl bg-plate px-1 active:opacity-70 ${
                invalidLoad ? "opacity-40" : ""
              }`}
            >
              {timed ? (
                <Text className="text-center font-heavy text-[18px] text-ink">{label}</Text>
              ) : (
                <>
                  <Text className="font-display text-[26px] tracking-[-0.8px] text-ink">{reps.title}</Text>
                  <Text className="text-center font-strong text-[14px] text-ink">{reps.detail}</Text>
                </>
              )}
            </Pressable>
          ))}
        </View>
        <Pressable
          accessibilityRole="button"
          onPress={onPain}
          className="min-h-12 items-center justify-center active:opacity-70"
        >
          <Text className="font-strong text-[16px] text-pain">Sinto dor</Text>
        </Pressable>
      </View>
    </KeyboardScroll>
  );
}
