import { dayPlan, LEG_REGIONS, nextWorkout, ropePaused, WORKOUTS } from "@kaizen/core";
import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, ScrollView, Text, View } from "react-native";

import { CardioCard } from "../cardio/CardioCard";
import { db } from "../db/database";
import { cardioByDay, finishedWorkoutOn, hasWarningSign, lastFinishedWorkout, lastPainDay } from "../db/repositories";
import { today } from "../device";
import { Button } from "../ui/Button";
import { resumeSession } from "../workout/workoutFlow";

function load() {
  const day = today();
  // First, because closing a forgotten workout changes which one comes next.
  const open = resumeSession(db, Date.now());
  return {
    day,
    open,
    plan: dayPlan(day),
    next: nextWorkout(lastFinishedWorkout(db)),
    done: finishedWorkoutOn(db, day),
    warning: hasWarningSign(db, day),
    cardio: cardioByDay(db, day),
    ropePaused: ropePaused(lastPainDay(db, LEG_REGIONS), day),
  };
}

function strengthCard({ open, plan, next, done }: ReturnType<typeof load>) {
  if (open) {
    const total = WORKOUTS[open.workout].reduce((sum, e) => sum + e.sets, 0);
    return {
      title: `Treino ${open.workout} em andamento`,
      text: `${open.sets.length} de ${total} séries feitas`,
      button: "Continuar treino",
      main: true,
    };
  }
  if (done) {
    return {
      title: "Treino de hoje feito",
      text: `Descanse. O próximo é o treino ${next}.`,
      button: "Treinar mesmo assim",
      main: false,
    };
  }
  if (plan.strength) {
    return { title: `Treino ${next}`, text: "Corpo todo, 30 a 40 min", button: "Começar treino", main: true };
  }
  return {
    title: "Hoje não tem força",
    text: `Descanse os músculos. O próximo é o treino ${next}.`,
    button: "Treinar mesmo assim",
    main: false,
  };
}

export default function Today() {
  const [state, setState] = useState(load);
  // Focus does not change when the app comes back from the background, so the next day needs both.
  useFocusEffect(
    useCallback(() => {
      const reload = () => setState(load());
      reload();
      const subscription = AppState.addEventListener("change", (s) => s === "active" && reload());
      return () => subscription.remove();
    }, []),
  );
  const strength = strengthCard(state);

  return (
    <ScrollView className="flex-1 bg-slate-900" contentContainerClassName="gap-6 p-6 pb-12">
      <Stack.Screen options={{ title: "Hoje" }} />

      {state.warning ? (
        <View className="gap-3 rounded-3xl bg-red-800 p-5">
          <Text className="text-2xl font-bold text-white">Hoje não treine</Text>
          <Text className="text-lg text-white">
            Você relatou um sinal de alerta. Se ainda não foi avaliado, procure atendimento imediato ou ligue 192 (SAMU).
          </Text>
        </View>
      ) : (
        <View className="gap-4 rounded-3xl bg-slate-800 p-5">
          <Text className="text-2xl font-bold text-slate-50">{strength.title}</Text>
          <Text className="text-base text-slate-300">{strength.text}</Text>
          <Button
            label={strength.button}
            variant={strength.main ? "primary" : "secondary"}
            onPress={() => router.push("/workout")}
          />
        </View>
      )}

      {!state.warning && (
        <CardioCard
          key={state.day}
          plan={state.plan}
          cardio={state.cardio}
          ropePaused={state.ropePaused}
          onChange={() => setState(load())}
        />
      )}

      <Button label="Medidas da semana" onPress={() => router.push("/measurements")} />
      <Button label="Preparar o celular" variant="plain" onPress={() => router.push("/phone-setup")} />
    </ScrollView>
  );
}
