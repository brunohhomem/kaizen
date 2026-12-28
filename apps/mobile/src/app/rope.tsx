import { completedRounds, INITIAL_ROPE, LEG_REGIONS, ropeAt, type StopReason } from "@kaizen/core";
import { useKeepAwake } from "expo-keep-awake";
import { router, Stack } from "expo-router";
import { useEffect, useState } from "react";
import { Text, Vibration, View } from "react-native";

import { db } from "../db/database";
import { saveCardio } from "../db/repositories";
import { newId, today } from "../device";
import { Emergency } from "../safety/Emergency";
import { PainForm } from "../safety/PainForm";
import { StopOptions } from "../safety/StopOptions";
import { Button } from "../ui/Button";

const PREPARE_SECONDS = 10;
const PHASES = {
  prepare: { label: "Prepare-se", color: "bg-slate-900" },
  work: { label: "Pule", color: "bg-emerald-700" },
  rest: { label: "Descanse", color: "bg-sky-800" },
};

type Stage = "ready" | "running" | "stopping" | "ask-pain" | "leg-pain" | "any-pain" | "emergency";

export default function Rope() {
  useKeepAwake();
  const [stage, setStage] = useState<Stage>("ready");
  const [startsAt, setStartsAt] = useState(0);
  const [now, setNow] = useState(0);

  // The clock keeps running while the user picks a reason to stop.
  const active = stage === "running" || stage === "stopping";
  const elapsed = (now - startsAt) / 1000;
  const moment = elapsed < 0 ? null : ropeAt(INITIAL_ROPE, elapsed);
  const phase = moment?.phase ?? "prepare";

  useEffect(() => {
    if (!active) return;
    const interval = setInterval(() => setNow(Date.now()), 200);
    return () => clearInterval(interval);
  }, [active]);

  useEffect(() => {
    if (active && phase !== "prepare") Vibration.vibrate(phase === "work" ? 600 : 250);
  }, [active, phase, moment?.round]);

  useEffect(() => {
    if (active && phase === "done") end("ask-pain");
  });

  function start() {
    const time = Date.now();
    setNow(time);
    setStartsAt(time + PREPARE_SECONDS * 1000);
    setStage("running");
  }

  function end(next: Stage) {
    const rounds = elapsed < 0 ? 0 : completedRounds(INITIAL_ROPE, elapsed);
    if (rounds > 0) {
      saveCardio(db, { id: newId(), day: today(), kind: "rope", minutes: null, rounds, source: "manual" }, Date.now());
    }
    setStage(next);
  }

  function select(reason: StopReason) {
    end(reason === "warning-sign" ? "emergency" : reason === "pain" ? "any-pain" : "ask-pain");
  }

  const close = () => router.back();

  switch (stage) {
    case "emergency":
      return <Emergency onClose={close} />;
    case "stopping":
      return <StopOptions onSelect={select} onBack={() => setStage("running")} />;
    case "any-pain":
      return <PainForm exerciseSlug="rope" onSaved={close} onBack={close} />;
    case "leg-pain":
      return (
        <PainForm regions={LEG_REGIONS} exerciseSlug="rope" onSaved={close} onBack={() => setStage("ask-pain")} />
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
        <View className={`flex-1 justify-between p-6 ${phase === "done" ? "bg-slate-900" : PHASES[phase].color}`}>
          <Stack.Screen options={{ title: "Corda" }} />
          <View className="flex-1 justify-center gap-4">
            <Text className="text-center text-4xl font-bold text-white">
              {phase === "done" ? "Pronto" : PHASES[phase].label}
            </Text>
            <Text className="text-center text-9xl font-bold text-white">
              {moment ? moment.remaining : Math.ceil(-elapsed)}
            </Text>
            <Text className="text-center text-xl text-white">
              Tiro {moment?.round ?? 1} de {INITIAL_ROPE.rounds}
            </Text>
          </View>
          <Button label="Parar" onPress={() => setStage("stopping")} />
        </View>
      );
  }
}
