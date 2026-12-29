import { Pressable, Text, View } from "react-native";

const SIZES = {
  large: { button: "h-[68px] w-[68px]", sign: "text-[36px]", value: "text-[84px] leading-[92px]" },
  small: { button: "h-[52px] w-[52px]", sign: "text-[28px]", value: "text-[28px] leading-[34px]" },
};

type Props = {
  value: string;
  unit: string;
  onMinus: () => void;
  onPlus: () => void;
  minusLabel: string;
  plusLabel: string;
  size?: keyof typeof SIZES;
};

export function Stepper({ value, unit, onMinus, onPlus, minusLabel, plusLabel, size = "large" }: Props) {
  const style = SIZES[size];
  const button = (sign: string, label: string, onPress: () => void) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      className={`items-center justify-center rounded-2xl bg-control active:opacity-70 ${style.button}`}
    >
      <Text maxFontSizeMultiplier={1.2} className={`-mt-2 font-strong text-chalk ${style.sign}`}>
        {sign}
      </Text>
    </Pressable>
  );
  return (
    <View className="flex-row items-center gap-3">
      {button("−", minusLabel, onMinus)}
      <View className="flex-1 items-center" accessibilityLiveRegion="polite">
        <Text
          adjustsFontSizeToFit
          numberOfLines={1}
          className={`font-display text-chalk ${style.value}`}
          style={{ fontVariant: ["tabular-nums"] }}
        >
          {value}
        </Text>
        {unit !== "" && <Text className="text-center font-strong text-[15px] text-muted">{unit}</Text>}
      </View>
      {button("+", plusLabel, onPlus)}
    </View>
  );
}
