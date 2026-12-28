import { type DayPlan, INITIAL_ROPE } from "@kaizen/core";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { db } from "../db/database";
import { type Cardio, deleteCardio, saveCardio } from "../db/repositories";
import { newId, today } from "../device";
import { Button } from "../ui/Button";
import { MinutesEditor } from "./MinutesEditor";

const WALK_MINUTES = 30;
const BAG_MINUTES = 10;
const NAMES = { walk: "Caminhada", bag: "Saco de boxe", rope: "Corda" };

type Props = { plan: DayPlan; cardio: Cardio[]; ropePaused: boolean; onChange: () => void };

const newCardio = (kind: "walk" | "bag", minutes: number): Cardio => ({
  id: newId(), day: today(), kind, minutes, rounds: null, source: "manual",
});

export function CardioCard({ plan, cardio, ropePaused, onChange }: Props) {
  const [editing, setEditing] = useState<{ entry: Cardio; isNew: boolean } | null>(null);
  const of = (kind: Cardio["kind"]) => cardio.filter((c) => c.kind === kind);
  const walks = of("walk");
  const ropeRounds = of("rope").reduce((sum, c) => sum + (c.rounds ?? 0), 0);

  function save(entry: Cardio) {
    saveCardio(db, entry, Date.now());
    setEditing(null);
    onChange();
  }

  if (editing) {
    const { entry, isNew } = editing;
    return (
      <MinutesEditor
        title={NAMES[entry.kind]}
        initial={entry.minutes ?? WALK_MINUTES}
        onSave={(minutes) => save({ ...entry, minutes })}
        onDelete={
          isNew
            ? undefined
            : () => {
                deleteCardio(db, entry.id, Date.now());
                setEditing(null);
                onChange();
              }
        }
        onBack={() => setEditing(null)}
      />
    );
  }

  const edit = (entry: Cardio) => setEditing({ entry, isNew: false });
  const slots = Array.from({ length: Math.max(plan.walks, walks.length) }, (_, i) => walks[i]);

  return (
    <View className="gap-4 rounded-3xl bg-slate-800 p-5">
      <Text className="text-2xl font-bold text-slate-50">Cardio</Text>

      <View className="flex-row gap-3">
        {slots.map((walk, i) =>
          walk ? (
            <Button
              key={walk.id}
              className="flex-1"
              variant="primary"
              label={`✓ ${walk.minutes} min`}
              onPress={() => edit(walk)}
              onLongPress={() => edit(walk)}
            />
          ) : (
            <Button
              key={`empty-${i}`}
              className="flex-1"
              label="Caminhada"
              onPress={() => save(newCardio("walk", WALK_MINUTES))}
              onLongPress={() => setEditing({ entry: newCardio("walk", WALK_MINUTES), isNew: true })}
            />
          ),
        )}
      </View>
      <Text className="text-sm text-slate-400">
        Um toque registra {WALK_MINUTES} min. Toque de novo para mudar ou apagar.
      </Text>

      {ropePaused ? (
        <Text className="text-base text-amber-300">
          Corda pausada: você sentiu dor na perna ou no pé nos últimos 7 dias. Prefira caminhada ou saco de boxe.
        </Text>
      ) : (
        <Button
          label={ropeRounds > 0 ? `✓ Corda: ${ropeRounds} tiros` : `Corda: ${INITIAL_ROPE.rounds} tiros`}
          variant={plan.rope && ropeRounds === 0 ? "primary" : "secondary"}
          onPress={() => router.push("/rope")}
        />
      )}

      {of("bag").map((bag) => (
        <Button key={bag.id} label={`✓ Saco de boxe: ${bag.minutes} min`} onPress={() => edit(bag)} />
      ))}
      <Button
        label="Registrar saco de boxe"
        variant="plain"
        onPress={() => setEditing({ entry: newCardio("bag", BAG_MINUTES), isNew: true })}
      />
    </View>
  );
}
