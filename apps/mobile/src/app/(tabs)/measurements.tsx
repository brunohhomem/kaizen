import { daysBetween, pointsUntilTrend, trend } from "@kaizen/core";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { Text, View } from "react-native";

import { db } from "../../db/database";
import { listMeasurements, type Measurement } from "../../db/repositories";
import { type Field, FIELDS, formatChange, formatValue, LABELS, unitOf, weekdayName } from "../../measurements/fields";
import { WeightChart } from "../../measurements/WeightChart";
import { Button } from "../../ui/Button";
import { KeyboardScroll } from "../../ui/KeyboardScroll";

const CHART_DAYS = 28;

/** The days that have this field, in order. */
const valuesOf = (history: Measurement[], field: Field) =>
  history.flatMap((m) => (m[field] === null ? [] : [{ day: m.day, value: m[field] }]));

export default function Measurements() {
  const [history, setHistory] = useState(() => listMeasurements(db));
  useFocusEffect(useCallback(() => setHistory(listMeasurements(db)), []));

  const rows = FIELDS.filter((f) => f !== "weightKg").flatMap((field) => {
    const values = valuesOf(history, field);
    return values.length > 0 ? [{ field, values }] : [];
  });

  return (
    <KeyboardScroll>
      <Text className="font-display text-[34px] tracking-[-1px] text-chalk">Medidas</Text>
      <WeightCard values={valuesOf(history, "weightKg")} />

      {rows.length > 0 && (
        <View>
          <Text className="pb-3 font-body text-[15px] text-muted">Mudança desde a medição anterior</Text>
          {rows.map(({ field, values }) => {
            const latest = values.at(-1)!;
            const previous = values.at(-2);
            return (
              <View key={field} className="flex-row flex-wrap items-baseline justify-between gap-x-3 border-t border-line py-3">
                <Text className="grow font-body text-[17px] text-chalk">{LABELS[field]}</Text>
                <Text className="font-strong text-[17px] text-chalk" style={{ fontVariant: ["tabular-nums"] }}>
                  {formatValue(latest.value)} {unitOf(field)}
                </Text>
                <Text className="min-w-[86px] text-right font-body text-[17px] text-muted">
                  {previous ? formatChange(latest.value - previous.value, unitOf(field)) : "–"}
                </Text>
              </View>
            );
          })}
        </View>
      )}

      <Button label="Registrar medidas" variant="primary" className="mt-auto" onPress={() => router.push("/measure")} />
    </KeyboardScroll>
  );
}

function WeightCard({ values }: { values: { day: string; value: number }[] }) {
  const missing = pointsUntilTrend(values);
  const change = trend(values);
  const latest = values.at(-1);
  const recent = latest ? values.filter((v) => daysBetween(v.day, latest.day) <= CHART_DAYS) : [];
  return (
    <View className="gap-3.5 rounded-3xl bg-card p-5">
      <Text className="font-strong text-[16px] text-chalk">Peso, em 4 semanas</Text>
      {change !== null ? (
        <Text className="font-display text-[46px] leading-[54px] tracking-[-1.5px] text-chalk">{formatChange(change, "kg")}</Text>
      ) : (
        <Text className="font-body text-[17px] text-muted">
          {missing > 0
            ? `${missing === 1 ? "Falta 1 medição" : `Faltam ${missing} medições`} para ver a tendência.`
            : "A tendência aparece após 2 semanas de medições."}
        </Text>
      )}
      {recent.length > 1 && <WeightChart values={recent} />}
      {latest && (
        <Text className="font-body text-[16px] text-muted">
          Última: {formatValue(latest.value)} kg, {weekdayName(latest.day)}
        </Text>
      )}
    </View>
  );
}
