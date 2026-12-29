import { INITIAL_ROPE } from "@kaizen/core";
import { router } from "expo-router";
import { useState } from "react";
import { Text, View } from "react-native";

import { db } from "../db/database";
import { type Cardio, deleteCardio, saveCardio } from "../db/repositories";
import { newId, today } from "../device";
import { Button } from "../ui/Button";
import { Row } from "../ui/Row";
import { DoneItem, walkLabel } from "./DoneItem";
import { MinutesEditor } from "./MinutesEditor";

const NAMES = { walk: "Caminhada", bag: "Saco de boxe" };

type Props = { cardio: Cardio[]; walkOpen: boolean; legPain: boolean; onChange: () => void };
type Editing = { kind: keyof typeof NAMES; entry: Cardio | null };

export function CardioCard({ cardio, walkOpen, legPain, onChange }: Props) {
  const [editing, setEditing] = useState<Editing | null>(null);
  const of = (kind: Cardio["kind"]) => cardio.filter((c) => c.kind === kind);
  const ropeRounds = of("rope").reduce((sum, c) => sum + (c.rounds ?? 0), 0);

  function done() {
    setEditing(null);
    onChange();
  }

  if (editing) {
    const { kind, entry } = editing;
    return (
      <MinutesEditor
        title={NAMES[kind]}
        initial={entry?.minutes ?? null}
        onSave={(minutes) => {
          const base = entry ?? { id: newId(), day: today(), kind, rounds: null, distanceM: null, source: "manual" as const };
          saveCardio(db, { ...base, minutes }, Date.now());
          done();
        }}
        onDelete={
          entry
            ? () => {
                deleteCardio(db, entry.id, Date.now());
                done();
              }
            : undefined
        }
        onBack={() => setEditing(null)}
      />
    );
  }

  return (
    <View className="gap-3">
      <Text className="font-strong text-[18px] text-chalk">Caminhadas</Text>
      {of("walk").map((walk) => (
        <DoneItem
          key={walk.id}
          label={walkLabel(walk)}
          onPress={() => router.push({ pathname: "/walk-summary", params: { id: walk.id } })}
        />
      ))}
      <Button label={walkOpen ? "Voltar à caminhada" : "Iniciar caminhada"} onPress={() => router.push("/walk")} />
      <Button label="Registrar à mão" variant="plain" onPress={() => setEditing({ kind: "walk", entry: null })} />
      <Button label="Dias anteriores" variant="plain" onPress={() => router.push("/history")} />

      <View>
        <Row
          title="Corda"
          detail={ropeRounds > 0 ? ropeRounds === 1 ? "1 tiro feito hoje" : `${ropeRounds} tiros feitos hoje` : `${INITIAL_ROPE.rounds} tiros de ${INITIAL_ROPE.workSeconds} s`}
        >
          <Button label={ropeRounds > 0 ? "Fazer de novo" : "Fazer"} variant="compact" onPress={() => router.push("/rope")} />
        </Row>
        {legPain && (
          <Text className="pb-4 font-body text-[16px] text-pain">
            Você sentiu dor na perna ou no pé nos últimos 7 dias. Vá com calma.
          </Text>
        )}
        <Row title="Saco de boxe">
          <Button label="Registrar" variant="compact" onPress={() => setEditing({ kind: "bag", entry: null })} />
        </Row>
      </View>
      {of("bag").map((bag) => (
        <DoneItem
          key={bag.id}
          label={`Saco de boxe, ${bag.minutes} min`}
          onPress={() => setEditing({ kind: "bag", entry: bag })}
        />
      ))}
    </View>
  );
}
