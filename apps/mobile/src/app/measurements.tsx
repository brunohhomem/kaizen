import { parseDecimal, pointsUntilTrend, trend } from "@kaizen/core";
import { router, Stack } from "expo-router";
import { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";

import { db } from "../db/database";
import { listMeasurements, type Measurement, saveMeasurement } from "../db/repositories";
import { newId, today } from "../device";
import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";

type Field = Exclude<keyof Measurement, "id" | "day">;

const FIELDS: { key: Field; label: string; hint: string; unit: string; usual?: [number, number] }[] = [
  { key: "weightKg", label: "Peso", hint: "De manhã, antes de comer", unit: "kg", usual: [40, 250] },
  { key: "waistCm", label: "Cintura", hint: "Na altura do umbigo, sem prender a barriga", unit: "cm", usual: [50, 200] },
  { key: "hipCm", label: "Quadril", hint: "Na parte mais larga", unit: "cm" },
  { key: "chestCm", label: "Peito", hint: "Na altura dos mamilos", unit: "cm" },
  { key: "armRightCm", label: "Braço direito", hint: "No meio do braço relaxado", unit: "cm" },
  { key: "armLeftCm", label: "Braço esquerdo", hint: "No meio do braço relaxado", unit: "cm" },
  { key: "forearmRightCm", label: "Antebraço direito", hint: "Na parte mais larga", unit: "cm" },
  { key: "forearmLeftCm", label: "Antebraço esquerdo", hint: "Na parte mais larga", unit: "cm" },
  { key: "thighRightCm", label: "Coxa direita", hint: "No meio da coxa", unit: "cm" },
  { key: "thighLeftCm", label: "Coxa esquerda", hint: "No meio da coxa", unit: "cm" },
];

const required = (key: Field) => key === "weightKg" || key === "waistCm";
const format = (n: number) => n.toFixed(1).replace(".", ",");
const signed = (n: number) => `${n > 0 ? "+" : ""}${format(n)}`;

export default function Measurements() {
  const [history] = useState(() => listMeasurements(db));
  const existing = history.find((m) => m.day === today());
  const [texts, setTexts] = useState(() =>
    Object.fromEntries(FIELDS.map(({ key }) => [key, existing?.[key]?.toString().replace(".", ",") ?? ""])) as Record<
      Field,
      string
    >,
  );

  const isInvalid = (key: Field) =>
    texts[key].trim() === "" ? required(key) : (parseDecimal(texts[key]) ?? 0) <= 0;
  const canSave = !FIELDS.some(({ key }) => isInvalid(key));

  function save() {
    const values = Object.fromEntries(FIELDS.map(({ key }) => [key, parseDecimal(texts[key])])) as Record<
      Field,
      number | null
    >;
    const { weightKg, waistCm } = values;
    if (weightKg === null || waistCm === null) return;
    const store = () => {
      saveMeasurement(db, { ...values, id: existing?.id ?? newId(), day: existing?.day ?? today(), weightKg, waistCm }, Date.now());
      router.back();
    };

    const unusual = FIELDS.filter(({ key, usual }) => usual && (values[key]! < usual[0] || values[key]! > usual[1]));
    if (unusual.length === 0) return store();
    Alert.alert(
      "Confira os números",
      unusual.map(({ key, label, unit }) => `${label}: ${format(values[key]!)} ${unit}`).join("\n"),
      [
        { text: "Corrigir", style: "cancel" },
        { text: "Está certo", onPress: store },
      ],
    );
  }

  return (
    <KeyboardScroll contentContainerClassName="gap-6 p-6 pb-16">
      <Stack.Screen options={{ title: "Medidas" }} />
      <Trends history={history} />

      {FIELDS.map(({ key, label, hint, unit }) => (
        <View key={key} className="gap-1">
          <View className="flex-row items-center gap-3">
            <View className="flex-1">
              <Text className="text-lg font-semibold text-slate-50">
                {label} ({unit}){required(key) ? "" : " · opcional"}
              </Text>
              <Text className="text-base text-slate-400">{hint}</Text>
            </View>
            <TextInput
              accessibilityLabel={`${label} em ${unit}`}
              className="min-h-14 w-28 rounded-2xl bg-slate-800 px-4 text-center text-xl text-slate-50"
              keyboardType="decimal-pad"
              value={texts[key]}
              onChangeText={(text) => setTexts((all) => ({ ...all, [key]: text }))}
            />
          </View>
          {texts[key].trim() !== "" && isInvalid(key) && (
            <Text className="text-base text-amber-300">Digite só o número, como 80,5</Text>
          )}
        </View>
      ))}

      <Button label={existing ? "Atualizar medidas de hoje" : "Salvar"} variant="primary" disabled={!canSave} onPress={save} />
    </KeyboardScroll>
  );
}

function Trends({ history }: { history: Measurement[] }) {
  const weightTrend = trend(history.map((m) => ({ day: m.day, value: m.weightKg })));
  const missing = pointsUntilTrend(history.map((m) => ({ day: m.day, value: m.weightKg })));
  if (missing > 0) {
    return (
      <Text className="text-lg text-slate-300">
        {missing === 1 ? "Falta 1 medição" : `Faltam ${missing} medições`} para ver a tendência.
      </Text>
    );
  }

  if (weightTrend === null) {
    return <Text className="text-lg text-slate-300">A tendência aparece após 2 semanas de medições.</Text>;
  }

  const [previous, latest] = history.slice(-2);
  const rows = [
    { label: "Peso", key: "weightKg", unit: "kg" },
    { label: "Cintura", key: "waistCm", unit: "cm" },
  ] as const;
  return (
    <View className="flex-row gap-3">
      {rows.map(({ label, key, unit }) => {
        const change = trend(history.map((m) => ({ day: m.day, value: m[key] })));
        return (
          <View key={key} className="flex-1 gap-1 rounded-3xl bg-slate-800 p-4">
            <Text className="text-base text-slate-300">{label} em 4 semanas</Text>
            <Text className="text-2xl font-bold text-slate-50">
              {change === null ? "–" : `${signed(change)} ${unit}`}
            </Text>
            <Text className="text-sm text-slate-400">
              Desde a última: {signed(latest![key] - previous![key])} {unit}
            </Text>
          </View>
        );
      })}
    </View>
  );
}
