import { dayPlan, isStale, LEG_REGIONS, nextWorkout, ropePaused } from "@kaizen/core";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { ScrollView, Text, View } from "react-native";

import { CardioCard } from "../cardio/CardioCard";
import { db } from "../db/database";
import { cardioByDay, findOpenSession, lastFinishedWorkout, lastPainDay } from "../db/repositories";
import { today } from "../device";
import { Button } from "../ui/Button";

function load() {
  const open = findOpenSession(db);
  return {
    plan: dayPlan(today()),
    open: open !== null && !isStale(open, Date.now()) ? open : null,
    next: nextWorkout(lastFinishedWorkout(db)),
    cardio: cardioByDay(db, today()),
    ropePaused: ropePaused(lastPainDay(db, LEG_REGIONS), today()),
  };
}

export default function Today() {
  const [state, setState] = useState(load);
  useFocusEffect(useCallback(() => setState(load()), []));
  const { plan, open, next } = state;

  return (
    <ScrollView className="flex-1 bg-slate-900" contentContainerClassName="gap-6 p-6 pb-12">
      <Stack.Screen options={{ title: "Hoje" }} />

      <View className="gap-4 rounded-3xl bg-slate-800 p-5">
        <Text className="text-2xl font-bold text-slate-50">
          {open ? `Treino ${open.workout} em andamento` : plan.strength ? `Treino ${next}` : "Hoje não tem força"}
        </Text>
        <Text className="text-base text-slate-300">
          {open
            ? `${open.sets.length} de 12 séries feitas`
            : plan.strength
              ? "Corpo todo, 30 a 40 min"
              : `Descanse os músculos. O próximo é o treino ${next}.`}
        </Text>
        <Button
          label={open ? "Continuar treino" : plan.strength ? "Começar treino" : "Treinar mesmo assim"}
          variant={open || plan.strength ? "primary" : "secondary"}
          onPress={() => router.push("/workout")}
        />
      </View>

      <CardioCard
        plan={plan}
        cardio={state.cardio}
        ropePaused={state.ropePaused}
        onChange={() => setState(load())}
      />

      <Button label="Medidas da semana" onPress={() => router.push("/measurements")} />
      <Button label="Preparar o celular" variant="plain" onPress={() => router.push("/phone-setup")} />
    </ScrollView>
  );
}
