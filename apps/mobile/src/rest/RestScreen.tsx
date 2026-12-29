import type { ReactNode } from "react";
import { Text, useWindowDimensions, View } from "react-native";

import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";
import { RestRing } from "./RestRing";

const RING_SIZE = 330;
const SIDE_MARGINS = 40;

type Props = {
  topBar: ReactNode;
  remaining: number;
  total: number;
  next: { title: string; detail: string };
  onAdjust: (deltaSeconds: number) => void;
};

export function RestScreen({ topBar, remaining, total, next, onAdjust }: Props) {
  const { width, height } = useWindowDimensions();
  return (
    <KeyboardScroll>
      {topBar}
      <View className="flex-1 items-center justify-center gap-6">
        <Text className="font-display text-[26px] tracking-[-0.8px] text-chalk">Descanso</Text>
        <RestRing remaining={remaining} total={total} size={Math.min(RING_SIZE, width - SIDE_MARGINS, height * 0.4)} />
        <View className="flex-row gap-3">
          <Button label="-15 s" className="flex-1" onPress={() => onAdjust(-15)} />
          <Button label="+15 s" className="flex-1" onPress={() => onAdjust(15)} />
        </View>
      </View>
      <View className="gap-1 rounded-[20px] bg-card px-5 py-[18px]">
        <Text className="font-body text-[15px] text-muted">Depois</Text>
        <Text className="font-heavy text-[20px] text-chalk">{next.title}</Text>
        <Text className="font-body text-[16px] text-muted">{next.detail}</Text>
      </View>
    </KeyboardScroll>
  );
}
