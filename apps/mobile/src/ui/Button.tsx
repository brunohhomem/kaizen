import { Pressable, Text } from "react-native";

type Props = { label: string; onPress: () => void; variant?: "primary" | "secondary"; className?: string };

/** 56 dp tall, so it is easy to hit during a workout. */
export function Button({ label, onPress, variant = "secondary", className = "" }: Props) {
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      className={`min-h-14 items-center justify-center rounded-2xl px-4 active:opacity-70 ${
        primary ? "bg-emerald-400" : "bg-slate-700"
      } ${className}`}
    >
      <Text className={`text-center text-lg font-semibold ${primary ? "text-slate-900" : "text-slate-50"}`}>
        {label}
      </Text>
    </Pressable>
  );
}
