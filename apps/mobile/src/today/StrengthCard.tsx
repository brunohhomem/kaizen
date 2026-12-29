import { type Session, type WorkoutKey, WORKOUTS } from "@kaizen/core";
import { Text, View } from "react-native";

import { Button } from "../ui/Button";
import { strengthState } from "./strengthState";

type Props = {
  open: Session | null;
  next: WorkoutKey;
  doneToday: boolean;
  suggestRest: boolean;
  onStart: () => void;
};

function exerciseNames(workout: WorkoutKey): string {
  const names = WORKOUTS[workout].map(({ name }, i) => (i === 0 ? name : name[0]!.toLowerCase() + name.slice(1)));
  return `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}

export function StrengthCard({ onStart, ...state }: Props) {
  const { title, text, button } = strengthState(state);
  const done = !state.open && state.doneToday;
  return (
    <View className="gap-[18px] rounded-3xl bg-card p-[22px]">
      <View className="gap-2">
        <Text className={`font-display tracking-[-1px] text-chalk ${title.length > 10 ? "text-[28px]" : "text-[38px]"}`}>
          {title}
        </Text>
        <Text className="font-body text-[16px] text-muted">{text}</Text>
      </View>
      {!state.open && !done && (
        <Text className="font-body text-[16px] leading-6 text-muted">{exerciseNames(state.next)}</Text>
      )}
      <Button label={button} variant={done ? "secondary" : "primary"} onPress={onStart} />
    </View>
  );
}
