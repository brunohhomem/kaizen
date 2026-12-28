import { Pressable, Text } from "react-native";

const VARIANTS = {
  primary: { box: "bg-emerald-400", text: "text-slate-900" },
  secondary: { box: "bg-slate-700", text: "text-slate-50" },
  danger: { box: "bg-red-700", text: "text-white" },
  light: { box: "bg-white", text: "text-red-800" },
  plain: { box: "", text: "text-slate-200" },
};

type Props = {
  label: string;
  onPress: () => void;
  onLongPress?: () => void;
  variant?: keyof typeof VARIANTS;
  disabled?: boolean;
  className?: string;
};

/** At least 56 dp tall, so it is easy to hit during a workout. */
export function Button({ label, onPress, onLongPress, variant = "secondary", disabled = false, className = "" }: Props) {
  const { box, text } = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      className={`min-h-14 items-center justify-center rounded-2xl px-4 active:opacity-70 ${box} ${
        disabled ? "opacity-40" : ""
      } ${className}`}
    >
      <Text className={`text-center text-lg font-semibold ${text}`}>{label}</Text>
    </Pressable>
  );
}
