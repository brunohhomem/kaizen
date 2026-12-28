import { currentStep, type StopReason, WORKOUTS } from "@kaizen/core";
import { router, Stack, usePreventRemove } from "expo-router";
import { useKeepAwake } from "expo-keep-awake";
import { useState } from "react";
import { Alert, PermissionsAndroid, Text, View } from "react-native";

import { db } from "../db/database";
import { lastSetFor, saveWarningSign } from "../db/repositories";
import { newId, today } from "../device";
import { attempt } from "../safety/attempt";
import { Emergency } from "../safety/Emergency";
import { PainForm } from "../safety/PainForm";
import { StopOptions } from "../safety/StopOptions";
import { Button } from "../ui/Button";
import { usePressGuard } from "../ui/usePressGuard";
import { SetScreen } from "../workout/SetScreen";
import { useWorkout } from "../workout/useWorkout";

const SKIP_FROM_PAIN_LEVEL = 4;

type Overlay = "stop" | "pain" | "pain-after-stop" | null;

export default function Workout() {
  useKeepAwake();
  const { session, rest, begin, log, skip, stop } = useWorkout();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [emergency, setEmergency] = useState(false);
  const [stoppedAt, setStoppedAt] = useState<string | null>(null);
  const step = session && session.finishedAt === null ? currentStep(session) : null;
  // Rest and set screens have buttons in the same place, so a double tap must not reach the next one.
  const guard = usePressGuard(`${overlay}-${rest.isResting}-${step?.exerciseIndex}-${step?.setIndex}`);
  usePreventRemove(overlay !== null, () => setOverlay(null));
  const close = () => router.back();

  function warningSign() {
    setOverlay(null);
    setEmergency(true);
    attempt(() => saveWarningSign(db, { id: newId(), day: today() }, Date.now()));
    attempt(() => stop("warning-sign"));
  }

  if (emergency) return <Emergency onClose={close} />;
  if (!session) return <FirstWorkout onStart={begin} />;
  // The workout is already over here: saying where it hurts is optional.
  if (overlay === "pain-after-stop") {
    return (
      <PainForm
        exerciseSlug={stoppedAt}
        onSaved={() => setOverlay(null)}
        onWarningSign={warningSign}
        onBack={() => setOverlay(null)}
      />
    );
  }

  const exercises = WORKOUTS[session.workout];
  if (!step) {
    return (
      <View className="flex-1 justify-center gap-6 bg-slate-900 p-6">
        <Stack.Screen options={{ title: `Treino ${session.workout}` }} />
        <Text className="text-center text-4xl font-bold text-emerald-400">
          {session.stopReason ? "Treino encerrado" : "Treino concluído"}
        </Text>
        <Text className="text-center text-xl text-slate-300">
          {session.sets.length} {session.sets.length === 1 ? "série registrada" : "séries registradas"}
        </Text>
        <Button label="Pronto" variant="primary" onPress={close} />
      </View>
    );
  }

  const exercise = exercises[step.exerciseIndex]!;

  function select(reason: StopReason) {
    if (reason === "warning-sign") return warningSign();
    setStoppedAt(exercise.slug);
    stop(reason);
    setOverlay(reason === "pain" ? "pain-after-stop" : null);
  }

  function painSaved(level: number) {
    setOverlay(null);
    if (level < SKIP_FROM_PAIN_LEVEL) return;
    Alert.alert("Melhor pular este exercício", "Essa dor é forte o bastante para não insistir.", [
      { text: "Continuar", style: "cancel" },
      { text: "Pular exercício", onPress: skip },
    ]);
  }

  function confirmSkip() {
    Alert.alert("Pular exercício?", exercise.name, [
      { text: "Voltar", style: "cancel" },
      { text: "Pular", onPress: skip },
    ]);
  }

  if (overlay === "stop") return <StopOptions onSelect={select} onBack={() => setOverlay(null)} />;
  if (overlay) {
    return <PainForm exerciseSlug={exercise.slug} onSaved={painSaved} onWarningSign={warningSign} onBack={() => setOverlay(null)} />;
  }

  if (rest.isResting) {
    return (
      <View className="flex-1 justify-between gap-6 bg-slate-900 p-6">
        <Stack.Screen options={{ title: "Descanso" }} />
        <View className="flex-1 justify-center gap-4">
          <Text className="text-center text-8xl font-bold text-emerald-400">{rest.remaining}</Text>
          <Text className="text-center text-lg text-slate-400">A seguir</Text>
          <Text className="text-center text-2xl font-semibold text-slate-50">
            {exercise.name} · série {step.setIndex + 1}
          </Text>
        </View>
        <View className="flex-row gap-3">
          <Button label="-15s" className="flex-1" onPress={() => rest.adjust(-15)} />
          <Button label="+15s" className="flex-1" onPress={() => rest.adjust(15)} />
        </View>
        <Button label="Pular" variant="primary" onPress={guard(rest.skip)} />
        <Button label="Parar" onPress={() => setOverlay("stop")} />
      </View>
    );
  }

  return (
    <>
      <Stack.Screen options={{ title: `Treino ${session.workout}` }} />
      <SetScreen
        key={`${step.exerciseIndex}-${step.setIndex}`}
        exercise={exercise}
        position={`${step.exerciseIndex + 1} de ${exercises.length}`}
        setNumber={step.setIndex + 1}
        previous={lastSetFor(db, exercise.slug)}
        onLog={guard(log)}
        onSkip={confirmSkip}
        onPain={() => setOverlay("pain")}
        onStop={() => setOverlay("stop")}
      />
    </>
  );
}

function FirstWorkout({ onStart }: { onStart: () => void }) {
  async function start() {
    // The workout works either way: without it, the rest only shows on screen.
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => null);
    onStart();
  }

  return (
    <View className="flex-1 justify-center gap-6 bg-slate-900 p-6">
      <Stack.Screen options={{ title: "Primeiro treino" }} />
      <Text className="text-3xl font-bold text-slate-50">Antes de começar</Text>
      <Text className="text-xl text-slate-200">
        Comece leve: pare quando ainda sobrarem 3 ou 4 repetições. Confira se a barra e o TRX suportam seu peso.
      </Text>
      <Button label="Começar" variant="primary" onPress={start} />
    </View>
  );
}
