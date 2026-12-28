import type { PainRegion } from "@kaizen/core";
import { useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { db } from "../db/database";
import { savePain } from "../db/repositories";
import { newId, today } from "../device";
import { Button } from "../ui/Button";
import { WarningSignButton } from "./WarningSignButton";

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
const LEVELS = Array.from({ length: 11 }, (_, level) => level);

type Props = {
  regions?: readonly PainRegion[];
  exerciseSlug: string | null;
  onSaved: (level: number) => void;
  onWarningSign: () => void;
  onBack: () => void;
};

export function PainForm({ regions = ALL_REGIONS, exerciseSlug, onSaved, onWarningSign, onBack }: Props) {
  const [region, setRegion] = useState<PainRegion | null>(null);
  const [level, setLevel] = useState<number | null>(null);

  function save() {
    if (region === null || level === null) return;
    savePain(db, { id: newId(), region, level, exerciseSlug, day: today() }, Date.now());
    onSaved(level);
  }

  return (
    <ScrollView className="flex-1 bg-slate-900" contentContainerClassName="gap-5 p-6 pb-12">
      <WarningSignButton onPress={onWarningSign} />
      <Text className="text-2xl font-bold text-slate-50">Onde dói?</Text>
      <View className="flex-row flex-wrap gap-3">
        {regions.map((r) => (
          <Button
            key={r}
            label={REGION_LABELS[r]}
            variant={r === region ? "primary" : "secondary"}
            onPress={() => setRegion(r)}
          />
        ))}
      </View>
      <Text className="text-2xl font-bold text-slate-50">Quanto, de 0 a 10?</Text>
      <View className="flex-row flex-wrap gap-3">
        {LEVELS.map((n) => (
          <Button
            key={n}
            label={String(n)}
            className="min-w-16"
            variant={n === level ? "primary" : "secondary"}
            onPress={() => setLevel(n)}
          />
        ))}
      </View>
      <Button label="Salvar" variant="primary" disabled={region === null || level === null} onPress={save} />
      <Button label="Voltar" variant="plain" onPress={onBack} />
    </ScrollView>
  );
}
