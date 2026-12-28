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
import { useEffect, useState } from "react";
import { Text, Vibration, View } from "react-native";

import { db } from "../db/database";
import { saveCardio, saveWarningSign } from "../db/repositories";
import { newId, today } from "../device";
import { attempt } from "../safety/attempt";
import { Emergency } from "../safety/Emergency";
import { PainForm } from "../safety/PainForm";
import { StopOptions } from "../safety/StopOptions";
import { WarningSignButton } from "../safety/WarningSignButton";
import { Button } from "../ui/Button";

const PREPARE_SECONDS = 10;
const PHASES = {
  prepare: { label: "Prepare-se", color: "bg-slate-900" },
  work: { label: "Pule", color: "bg-emerald-700" },
  rest: { label: "Descanse", color: "bg-sky-800" },
  done: { label: "Pronto", color: "bg-slate-900" },
};

type Stage = "ready" | "running" | "stopping" | "ask-pain" | "leg-pain" | "any-pain" | "emergency";

export default function Rope() {
  useKeepAwake();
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
      saveCardio(db, { id: newId(), day, kind: "rope", minutes: null, rounds, source: "manual" }, Date.now());
    }
  }

  function warningSign() {
    setStage("emergency");
    attempt(() => saveWarningSign(db, { id: newId(), day: today() }, Date.now()));
  }

  function select(reason: StopReason) {
    if (reason === "warning-sign") {
      warningSign();
      attempt(() => end("emergency"));
    } else {
      end(reason === "pain" ? "any-pain" : "ask-pain");
    }
  }

  const close = () => router.back();

  switch (stage) {
    case "emergency":
      return <Emergency onClose={close} />;
    case "stopping":
      return <StopOptions onSelect={select} onBack={resume} />;
    case "any-pain":
      return <PainForm exerciseSlug="rope" onSaved={close} onWarningSign={warningSign} onBack={close} />;
    case "leg-pain":
      return (
        <PainForm
          regions={LEG_REGIONS}
          exerciseSlug="rope"
          onSaved={close}
          onWarningSign={warningSign}
          onBack={() => setStage("ask-pain")}
        />
      );
    case "ask-pain":
      return (
        <View className="flex-1 justify-center gap-6 bg-slate-900 p-6">
          <Stack.Screen options={{ title: "Corda" }} />
          <Text className="text-2xl font-bold text-slate-50">
            Sentiu dor em pé, tornozelo, canela, panturrilha ou joelho?
          </Text>
          <Button label="Não" variant="primary" onPress={close} />
          <Button label="Sim" onPress={() => setStage("leg-pain")} />
          <WarningSignButton onPress={warningSign} />
        </View>
      );
    case "ready":
      return (
        <View className="flex-1 justify-center gap-6 bg-slate-900 p-6">
          <Stack.Screen options={{ title: "Corda" }} />
          <Text className="text-3xl font-bold text-slate-50">{INITIAL_ROPE.rounds} tiros</Text>
          <Text className="text-xl text-slate-300">
            {INITIAL_ROPE.workSeconds} s pulando, {INITIAL_ROPE.restSeconds} s de pausa. Pulos baixos, joelhos soltos.
          </Text>
          <Button label="Começar" variant="primary" onPress={start} />
        </View>
      );
    case "running":
      return (
        <View className={`flex-1 justify-between p-6 ${PHASES[phase].color}`}>
          <Stack.Screen options={{ title: "Corda" }} />
          <View className="flex-1 justify-center gap-4">
            <Text className="text-center text-4xl font-bold text-white">{PHASES[phase].label}</Text>
            <Text className="text-center text-9xl font-bold text-white">
              {moment ? moment.remaining : Math.ceil(-elapsed)}
            </Text>
            <Text className="text-center text-xl text-white">
              Tiro {moment?.round ?? 1} de {INITIAL_ROPE.rounds}
            </Text>
          </View>
          <Button label="Parar" onPress={pause} />
        </View>
      );
  }
}
