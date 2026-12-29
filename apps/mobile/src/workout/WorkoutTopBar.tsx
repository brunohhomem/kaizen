import { Pressable, Text, View } from "react-native";

type Props = { index: number; total: number; onStop: () => void; onSkip: () => void };

/** `index` starts at 0. White is done, yellow is now and gray is next. */
export function WorkoutTopBar({ index, total, onStop, onSkip }: Props) {
  return (
    <View className="gap-3">
      <View className="flex-row items-center">
        <BarLink label="Parar" onPress={onStop} />
        <Text className="font-strong text-[16px] text-chalk">
          {index + 1} de {total}
        </Text>
        <BarLink label="Pular" right onPress={onSkip} />
      </View>
      <View className="flex-row gap-1.5">
        {Array.from({ length: total }, (_, i) => (
          <View key={i} className={`h-1.5 flex-1 rounded-full ${i < index ? "bg-chalk" : i === index ? "bg-plate" : "bg-line"}`} />
        ))}
      </View>
    </View>
  );
}

function BarLink({ label, right = false, onPress }: { label: string; right?: boolean; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-12 flex-1 justify-center active:opacity-70 ${right ? "items-end" : "items-start"}`}
    >
      <Text className="font-strong text-[16px] text-muted">{label}</Text>
    </Pressable>
  );
}
