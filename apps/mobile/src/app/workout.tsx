import { currentStep, type StopReason, WORKOUTS } from "@kaizen/core";
import { router, usePreventRemove } from "expo-router";
import { useKeepAwake } from "expo-keep-awake";
import { useState } from "react";
import { Alert, PermissionsAndroid, Text, View } from "react-native";

import { db } from "../db/database";
import { lastSetFor } from "../db/repositories";
import { PainForm } from "../safety/PainForm";
import { RestScreen } from "../rest/RestScreen";
import { StopOptions } from "../safety/StopOptions";
import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";
import { usePressGuard } from "../ui/usePressGuard";
import { loadLabel } from "../workout/loadLabel";
import { SetScreen } from "../workout/SetScreen";
import { useWorkout } from "../workout/useWorkout";
import { WorkoutTopBar } from "../workout/WorkoutTopBar";

const SKIP_FROM_PAIN_LEVEL = 4;

type Overlay = "stop" | "pain" | "pain-after-stop" | null;

export default function Workout() {
  useKeepAwake();
  const { session, rest, begin, log, skip, stop } = useWorkout();
  const [overlay, setOverlay] = useState<Overlay>(null);
  const [stoppedAt, setStoppedAt] = useState<string | null>(null);
  const step = session && session.finishedAt === null ? currentStep(session) : null;
  // Rest and set screens have buttons in the same place, so a double tap must not reach the next one.
  const guard = usePressGuard(`${overlay}-${rest.isResting}-${step?.exerciseIndex}-${step?.setIndex}`);
  usePreventRemove(overlay !== null, () => setOverlay(null));
  const close = () => router.back();

  if (!session) return <FirstWorkout onStart={begin} />;
  // The workout is already over here: saying where it hurts is optional.
  if (overlay === "pain-after-stop") {
    return (
      <PainForm
        exerciseSlug={stoppedAt}
        onSaved={() => setOverlay(null)}
        onBack={() => setOverlay(null)}
      />
    );
  }

  const exercises = WORKOUTS[session.workout];
  if (!step) {
    return (
      <View className="flex-1 justify-center gap-5 bg-ink px-5 pb-6">
        <Text className="font-display text-[38px] leading-[42px] tracking-[-1px] text-chalk">
          {session.stopReason ? "Treino encerrado" : "Treino concluído"}
        </Text>
        <Text className="font-body text-[17px] text-muted">
          {session.sets.length} {session.sets.length === 1 ? "série registrada" : "séries registradas"}
        </Text>
        <Button label="Pronto" variant="primary" onPress={close} />
      </View>
    );
  }

  const exercise = exercises[step.exerciseIndex]!;

  function select(reason: StopReason) {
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
    return <PainForm exerciseSlug={exercise.slug} onSaved={painSaved} onBack={() => setOverlay(null)} />;
  }

  const previous = lastSetFor(db, exercise.slug);
  const topBar = (onSkip: () => void) => (
    <WorkoutTopBar
      index={step.exerciseIndex}
      total={exercises.length}
      onStop={() => setOverlay("stop")}
      onSkip={onSkip}
    />
  );

  if (rest.isResting) {
    const load =
      exercise.usesLoad && previous?.loadKg
        ? `, ${String(previous.loadKg).replace(".", ",")} ${loadLabel(exercise)}`
        : "";
    return (
      <RestScreen
        topBar={topBar(guard(rest.skip))}
        remaining={rest.remaining}
        total={rest.total}
        next={{ title: `Série ${step.setIndex + 1} de ${exercise.sets}`, detail: exercise.name + load }}
        onAdjust={rest.adjust}
      />
    );
  }

  return (
    <SetScreen
      key={`${step.exerciseIndex}-${step.setIndex}`}
      topBar={topBar(guard(confirmSkip))}
      exercise={exercise}
      setNumber={step.setIndex + 1}
      previous={previous}
      onLog={guard(log)}
      onPain={() => setOverlay("pain")}
    />
  );
}

function FirstWorkout({ onStart }: { onStart: () => void }) {
  async function start() {
    // The workout works either way: without it, the rest only shows on screen.
    await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS).catch(() => null);
    onStart();
  }

  return (
    <KeyboardScroll>
      <View className="flex-1 justify-center gap-5">
        <Text className="font-display text-[34px] leading-[38px] tracking-[-1px] text-chalk">Antes de começar</Text>
        <Text className="font-body text-[17px] leading-6 text-muted">
          Comece leve: pare quando ainda sobrarem 3 ou 4 repetições. Confira se a barra e o TRX suportam seu peso.
        </Text>
        <Button label="Começar" variant="primary" onPress={start} />
      </View>
    </KeyboardScroll>
  );
}
