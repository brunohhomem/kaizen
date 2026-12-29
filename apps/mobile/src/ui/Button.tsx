import { Pressable, Text } from "react-native";

const VARIANTS = {
  primary: { box: "min-h-16 bg-plate", text: "font-heavy text-[20px] text-ink" },
  secondary: { box: "min-h-14 bg-control", text: "font-strong text-[18px] text-chalk" },
  outline: { box: "min-h-14 border-2 border-pain", text: "font-strong text-[18px] text-pain" },
  plain: { box: "min-h-14", text: "font-strong text-[17px] text-muted" },
  /** Text only, lined up with the titles, at the top of a screen. */
  link: { box: "min-h-12 self-start", text: "font-strong text-[16px] text-muted" },
  /** For the end of a line, next to its text. */
  compact: { box: "min-h-12 bg-control", text: "font-strong text-[16px] text-chalk" },
};

type Props = {
  label: string;
  onPress: () => void;
  variant?: keyof typeof VARIANTS;
  disabled?: boolean;
  className?: string;
};

export function Button({ label, onPress, variant = "secondary", disabled = false, className = "" }: Props) {
  const { box, text } = VARIANTS[variant];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      className={`items-center justify-center rounded-2xl ${variant === "link" ? "" : "px-4"} active:opacity-70 ${box} ${
        disabled ? "opacity-40" : ""
      } ${className}`}
    >
      <Text className={`text-center ${text}`}>{label}</Text>
    </Pressable>
  );
}
