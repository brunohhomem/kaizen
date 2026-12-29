import { formatDistance, formatPace } from "@kaizen/core";
import { Text, View } from "react-native";

const two = (n: number) => String(n).padStart(2, "0");

/** 125 becomes "2:05", and 3725 becomes "1:02:05". */
function clock(seconds: number): string {
  const s = Math.floor(seconds);
  const minutes = Math.floor(s / 60) % 60;
  const hours = Math.floor(s / 3600);
  return hours > 0 ? `${hours}:${two(minutes)}:${two(s % 60)}` : `${minutes}:${two(s % 60)}`;
}

export function WalkNumbers({ seconds, meters }: { seconds: number; meters: number | null }) {
  return (
    <View className="items-center gap-1">
      <Text
        accessibilityRole="timer"
        adjustsFontSizeToFit
        numberOfLines={1}
        className="font-display text-[72px] leading-[84px] text-chalk"
        style={{ fontVariant: ["tabular-nums"] }}
      >
        {clock(seconds)}
      </Text>
      {meters !== null && (
        <View className="flex-row gap-6">
          <Text className="font-heavy text-[20px] text-chalk">{formatDistance(meters)}</Text>
          <Text className="font-strong text-[20px] text-muted">{formatPace(meters, seconds) ?? "– /km"}</Text>
        </View>
      )}
    </View>
  );
}
