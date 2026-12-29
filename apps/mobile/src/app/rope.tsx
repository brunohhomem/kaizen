import {
  completedRounds,
  INITIAL_ROPE,
  LEG_REGIONS,
  pauseRope,
  resumeRope,
  ropeAt,
  ropeElapsed,
  type RopeRun,
  type StopReason,
} from "@kaizen/core";
import { useKeepAwake } from "expo-keep-awake";
import { router, Stack, usePreventRemove } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Pressable, Text, Vibration, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors } from "../../theme";
import { db } from "../db/database";
import { saveCardio } from "../db/repositories";
import { newId, today } from "../device";
import { PainForm } from "../safety/PainForm";
import { StopOptions } from "../safety/StopOptions";
import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";

const PREPARE_SECONDS = 10;
const { rounds: ROUNDS, workSeconds: WORK, restSeconds: REST } = INITIAL_ROPE;
const PHASES = { prepare: "Prepare-se", work: "Pule", rest: "Respire", done: "Pronto" };

type Stage = "ready" | "running" | "stopping" | "ask-pain" | "leg-pain" | "any-pain";

export default function Rope() {
  useKeepAwake();
  const { bottom } = useSafeAreaInsets();
  const [stage, setStage] = useState<Stage>("ready");
  const [day] = useState(today);
  const [run, setRun] = useState<RopeRun>({ startsAt: 0, pausedAt: null });
  const [now, setNow] = useState(0);

  const running = stage === "running";
  const elapsed = ropeElapsed(run, now);
  const moment = elapsed < 0 ? null : ropeAt(INITIAL_ROPE, elapsed);
  const phase = moment?.phase ?? "prepare";

  useEffect(() => {
    if (!running) return;
    const interval = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(interval);
  }, [running]);

  useEffect(() => {
    if (running && phase !== "prepare") Vibration.vibrate(phase === "work" ? 600 : 250);
  }, [running, phase, moment?.round]);

  // Only while running: the stop menu must never be replaced under the user's finger.
  useEffect(() => {
    if (running && phase === "done") end("ask-pain");
  });

  // Back opens the stop menu, and from the menu it returns to the rope. Rounds are never lost.
  usePreventRemove(running || stage === "stopping", () => (running ? pause() : resume()));

  function start() {
    const time = Date.now();
    setNow(time);
    setRun({ startsAt: time + PREPARE_SECONDS * 1000, pausedAt: null });
    setStage("running");
  }

  function pause() {
    setRun(pauseRope(run, Date.now()));
    setStage("stopping");
  }

  function resume() {
    const time = Date.now();
    setNow(time);
    setRun(resumeRope(run, time));
    setStage("running");
  }

  function end(next: Stage) {
    setStage(next);
    const rounds = elapsed < 0 ? 0 : completedRounds(INITIAL_ROPE, elapsed);
    if (rounds > 0) {
      saveCardio(db, { id: newId(), day, kind: "rope", minutes: null, rounds, distanceM: null, source: "manual" }, Date.now());
    }
  }

  function select(reason: StopReason) {
    end(reason === "pain" ? "any-pain" : "ask-pain");
  }

  const close = () => router.back();

  const jumping = running && phase === "work";
  return (
    <>
      <StatusBar style={jumping ? "dark" : "light"} />
      <Stack.Screen
        options={{ contentStyle: { backgroundColor: jumping ? colors.plate : colors.ink, paddingBottom: bottom } }}
      />
      {screen()}
    </>
  );

  function screen() {
    switch (stage) {
      case "stopping":
        return <StopOptions onSelect={select} onBack={resume} />;
      case "any-pain":
        return <PainForm exerciseSlug="rope" onSaved={close} onBack={close} />;
      case "leg-pain":
        return (
          <PainForm
            regions={LEG_REGIONS}
            exerciseSlug="rope"
            onSaved={close}
            onBack={() => setStage("ask-pain")}
          />
        );
      case "ask-pain":
        return (
          <KeyboardScroll>
            <View className="flex-1 justify-center gap-5">
              <Text className="font-display text-[30px] leading-[36px] tracking-[-1px] text-chalk">
                Sentiu dor em pé, tornozelo, canela, panturrilha ou joelho?
              </Text>
              <Button label="Não" variant="primary" onPress={close} />
              <Button label="Sim" onPress={() => setStage("leg-pain")} />
            </View>
          </KeyboardScroll>
        );
      case "ready":
        return (
          <KeyboardScroll>
            <Button label="Voltar" variant="plain" className="self-start px-0" onPress={close} />
            <View className="flex-1 justify-center gap-5">
              <Text className="font-display text-[38px] tracking-[-1px] text-chalk">{ROUNDS} tiros</Text>
              <Text className="font-body text-[17px] leading-6 text-muted">
                {WORK} s pulando, {REST} s de pausa. Pulos baixos, joelhos soltos.
              </Text>
              <Button label="Começar" variant="primary" onPress={start} />
            </View>
          </KeyboardScroll>
        );
      case "running":
        return (
          <Running
            phase={phase}
            round={moment?.round ?? 0}
            seconds={moment ? moment.remaining : Math.ceil(-elapsed)}
            onStop={pause}
          />
        );
    }
  }
}

type RunningProps = { phase: keyof typeof PHASES; round: number; seconds: number; onStop: () => void };

/** Yellow while jumping and dark otherwise, so the phase is clear from the corner of the eye. */
function Running({ phase, round, seconds, onStop }: RunningProps) {
  const { top } = useSafeAreaInsets();
  const jumping = phase === "work";
  const text = jumping ? "text-ink" : "text-chalk";
  const progress = {
    prepare: { now: `${ROUNDS} tiros de ${WORK} s`, next: "Pulos baixos, joelhos soltos" },
    work: { now: `Tiro ${round} de ${ROUNDS}`, next: round < ROUNDS ? `Depois, ${REST} s de pausa` : "Último tiro" },
    rest: { now: `${round} de ${ROUNDS} tiros feitos`, next: `Depois, ${WORK} s de corda` },
    done: { now: `${ROUNDS} de ${ROUNDS} tiros feitos`, next: "" },
  }[phase];
  const bar = (i: number) => {
    if (jumping) return `border-[3px] border-ink ${i < round ? "bg-ink" : ""}`;
    return i < round ? "bg-chalk" : "bg-line";
  };

  return (
    <View className={`flex-1 justify-between px-5 pb-7 ${jumping ? "bg-plate" : "bg-ink"}`} style={{ paddingTop: top + 8 }}>
      <View className="flex-row items-center">
        <Pressable accessibilityRole="button" onPress={onStop} className="min-h-12 flex-1 justify-center active:opacity-70">
          <Text className={`font-strong text-[17px] ${jumping ? "text-ink" : "text-muted"}`}>Parar</Text>
        </Pressable>
        <Text className={`font-strong text-[17px] ${text}`}>Corda</Text>
        <View className="flex-1" />
      </View>
      <View className="items-center">
        <Text adjustsFontSizeToFit numberOfLines={1} className={`font-display text-[50px] tracking-[-1.5px] ${text}`}>
          {PHASES[phase]}
        </Text>
        <Text
          accessibilityRole="timer"
          adjustsFontSizeToFit
          numberOfLines={1}
          maxFontSizeMultiplier={1}
          className={`font-display text-[200px] leading-[210px] tracking-[-10px] ${text}`}
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {seconds}
        </Text>
        <Text className={`font-strong text-[20px] ${text}`}>segundos</Text>
      </View>
      <View className="gap-[18px]">
        <Text className={`text-center font-heavy text-[20px] ${text}`}>{progress.now}</Text>
        <View className="flex-row gap-2">
          {Array.from({ length: ROUNDS }, (_, i) => (
            <View key={i} className={`h-3.5 flex-1 rounded-full ${bar(i)}`} />
          ))}
        </View>
        <Text className={`text-center font-strong text-[17px] ${jumping ? "text-ink" : "text-muted"}`}>{progress.next}</Text>
      </View>
    </View>
  );
}
