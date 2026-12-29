import { weekDays } from "@kaizen/core";
import { Text, View } from "react-native";

import { colors } from "../../theme";
import { Check } from "../ui/icons";

const NAMES = ["seg", "ter", "qua", "qui", "sex", "sáb", "dom"];

export function WeekStrip({ day, trained, goal }: { day: string; trained: string[]; goal: number }) {
  return (
    <View className="gap-3">
      <View className="flex-row gap-1.5">
        {weekDays(day).map((d, i) => {
          const isToday = d === day;
          const isTrained = trained.includes(d);
          return (
            <View
              key={d}
              accessible
              accessibilityLabel={`${NAMES[i]} ${Number(d.slice(8))}${isToday ? ", hoje" : ""}${isTrained ? ", treino feito" : ""}`}
              className={`flex-1 items-center rounded-xl py-2 ${isToday ? "bg-plate" : ""}`}
            >
              <Text className={`font-strong text-[13px] ${isToday ? "text-ink" : "text-muted"}`}>{NAMES[i]}</Text>
              <Text className={`font-heavy text-[18px] ${isToday ? "text-ink" : "text-chalk"}`}>{Number(d.slice(8))}</Text>
              <View className="h-4 justify-center">
                {isTrained && <Check size={14} color={isToday ? colors.ink : colors.chalk} />}
              </View>
            </View>
          );
        })}
      </View>
      <Text className="font-strong text-[16px] text-chalk">
        Treinos da semana: {trained.length} de {goal}
      </Text>
    </View>
  );
}
