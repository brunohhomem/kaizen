import { formatDistance } from "@kaizen/core";
import { Pressable, Text } from "react-native";

import { colors } from "../../theme";
import type { Cardio } from "../db/repositories";
import { Check } from "../ui/icons";

export const walkLabel = ({ minutes, distanceM }: Cardio) =>
  distanceM === null ? `${minutes} min` : `${minutes} min · ${formatDistance(distanceM)}`;

export function DoneItem({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${label}. Toque para ver, mudar ou apagar`}
      onPress={onPress}
      className="min-h-14 flex-row items-center gap-3 rounded-[18px] bg-chalk px-4 active:opacity-70"
    >
      <Check size={20} color={colors.ink} />
      <Text className="flex-1 font-heavy text-[18px] text-ink">{label}</Text>
    </Pressable>
  );
}
