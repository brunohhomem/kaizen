import type { PainRegion } from "@kaizen/core";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

import { db } from "../db/database";
import { savePain } from "../db/repositories";
import { newId, today } from "../device";
import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";
import { Stepper } from "../ui/Stepper";

const REGION_LABELS: Record<PainRegion, string> = {
  foot: "Pé",
  ankle: "Tornozelo",
  shin: "Canela",
  calf: "Panturrilha",
  knee: "Joelho",
  hip: "Quadril",
  back: "Costas",
  shoulder: "Ombro",
  elbow: "Cotovelo",
  wrist: "Punho",
  neck: "Pescoço",
  other: "Outro",
};
const ALL_REGIONS = Object.keys(REGION_LABELS) as PainRegion[];
const MAX_LEVEL = 10;
/** The first tap on + or - goes to the middle. Before it there is no level to save. */
const FIRST_LEVEL = 5;

type Props = {
  regions?: readonly PainRegion[];
  exerciseSlug: string | null;
  onSaved: (level: number) => void;
  onBack: () => void;
};

export function PainForm({ regions = ALL_REGIONS, exerciseSlug, onSaved, onBack }: Props) {
  const [region, setRegion] = useState<PainRegion | null>(null);
  const [level, setLevel] = useState<number | null>(null);

  function save() {
    if (region === null || level === null) return;
    savePain(db, { id: newId(), region, level, exerciseSlug, day: today() }, Date.now());
    onSaved(level);
  }

  const change = (by: number) =>
    setLevel((n) => (n === null ? FIRST_LEVEL : Math.min(MAX_LEVEL, Math.max(0, n + by))));

  return (
    <KeyboardScroll>
      <Button label="Voltar" variant="plain" className="self-start px-0" onPress={onBack} />
      <Text className="font-display text-[34px] leading-[38px] tracking-[-1px] text-chalk">Onde dói?</Text>
      <View className="flex-row flex-wrap gap-2.5">
        {regions.map((r) => (
          <Pressable
            key={r}
            accessibilityRole="button"
            accessibilityState={{ selected: r === region }}
            onPress={() => setRegion(r)}
            className={`min-h-12 justify-center rounded-2xl px-[18px] active:opacity-70 ${r === region ? "bg-chalk" : "bg-control"}`}
          >
            <Text className={`font-strong text-[16px] ${r === region ? "text-ink" : "text-chalk"}`}>{REGION_LABELS[r]}</Text>
          </Pressable>
        ))}
      </View>
      <View className="gap-3">
        <Text className="font-strong text-[18px] text-chalk">Quanto, de 0 a 10?</Text>
        <View className="rounded-3xl bg-card p-4">
          <Stepper
            value={level === null ? "–" : String(level)}
            unit=""
            onMinus={() => change(-1)}
            onPlus={() => change(1)}
            minusLabel="Menos dor"
            plusLabel="Mais dor"
          />
        </View>
      </View>
      <Button
        label="Salvar"
        variant="primary"
        className="mt-auto"
        disabled={region === null || level === null}
        onPress={save}
      />
    </KeyboardScroll>
  );
}
