import { addDays, LEG_REGIONS, nextWorkout, recentLegPain, suggestRest, weekDays } from "@kaizen/core";
import { router, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Text, View } from "react-native";

import { CardioCard } from "../../cardio/CardioCard";
import { db } from "../../db/database";
import { cardioByDay, lastFinishedWorkout, lastPainDay } from "../../db/repositories";
import { getGoals, trainedDays } from "../../db/routine";
import { openWalk } from "../../db/walks";
import { today } from "../../device";
import { useSteps } from "../../steps/useSteps";
import { StepsCard } from "../../today/StepsCard";
import { StrengthCard } from "../../today/StrengthCard";
import { WeekStrip } from "../../today/WeekStrip";
import { Symbol } from "../../ui/icons";
import { KeyboardScroll } from "../../ui/KeyboardScroll";
import { closeForgotten } from "../../walk/tracker";
import { resumeSession } from "../../workout/workoutFlow";

function load() {
  const day = today();
  // First, because closing a forgotten workout changes which one comes next.
  const open = resumeSession(db, Date.now());
  closeForgotten();
  const week = weekDays(day);
  // Two days more, because the rest suggestion on a Monday looks at the weekend.
  const trained = trainedDays(db, addDays(week[0]!, -2), week[6]!);
  return {
    day,
    open,
    goals: getGoals(db),
    next: nextWorkout(lastFinishedWorkout(db)),
    trainedThisWeek: trained.filter((d) => d >= week[0]!),
    doneToday: trained.includes(day),
    suggestRest: suggestRest(trained, day),
    walkOpen: openWalk(db) !== null,
    cardio: cardioByDay(db, day),
    legPain: recentLegPain(lastPainDay(db, LEG_REGIONS), day),
  };
}

export default function Today() {
  const [state, setState] = useState(load);
  const steps = useSteps(state.day);
  // Focus does not change when the app comes back from the background, so the next day needs both.
  useFocusEffect(
    useCallback(() => {
      const reload = () => setState(load());
      reload();
      const subscription = AppState.addEventListener("change", (s) => s === "active" && reload());
      return () => subscription.remove();
    }, []),
  );

  return (
    <KeyboardScroll>
      <View className="flex-row items-center gap-2.5">
        <Symbol size={34} />
        <Text className="font-display text-[22px] tracking-[-0.5px] text-chalk">Kaizen</Text>
      </View>
      <WeekStrip day={state.day} trained={state.trainedThisWeek} goal={state.goals.workoutsPerWeek} />
      <StrengthCard
        open={state.open}
        next={state.next}
        doneToday={state.doneToday}
        suggestRest={state.suggestRest}
        onStart={() => router.push("/workout")}
      />
      <StepsCard status={steps.status} steps={steps.steps} goal={state.goals.stepsPerDay} onConnect={steps.connect} />
      <CardioCard
        key={state.day}
        cardio={state.cardio}
        walkOpen={state.walkOpen}
        legPain={state.legPain}
        onChange={() => setState(load())}
      />
    </KeyboardScroll>
  );
}
