import { Text, View } from "react-native";
import Svg, { Path } from "react-native-svg";

import { colors } from "../../theme";
import { type Arc, formatClock, ringArcs } from "./ring";

const CENTER = 150;
const RADIUS = 118;
const STROKE = 34;
/** The time left stands out from the ring, like the moving piece of the symbol. */
const OFFSET = 9;

const polar = (degrees: number, radius: number) => {
  const radians = (degrees * Math.PI) / 180;
  return { x: radius * Math.sin(radians), y: -radius * Math.cos(radians) };
};

function arcPath({ from, to }: Arc, offset = 0): string {
  const shift = polar((from + to) / 2, offset);
  const at = (degrees: number) => {
    const p = polar(degrees, RADIUS);
    return `${(CENTER + shift.x + p.x).toFixed(2)} ${(CENTER + shift.y + p.y).toFixed(2)}`;
  };
  return `M${at(from)}A${RADIUS} ${RADIUS} 0 ${to - from > 180 ? 1 : 0} 1 ${at(to)}`;
}

export function RestRing({ remaining, total, size }: { remaining: number; total: number; size: number }) {
  const { left, done } = ringArcs(remaining, total);
  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <View className="absolute">
        <Svg width={size} height={size} viewBox="0 0 300 300" fill="none" strokeWidth={STROKE}>
          {done && <Path d={arcPath(done)} stroke={colors.chalk} />}
          {left && <Path d={arcPath(left, OFFSET)} stroke={colors.plate} />}
        </Svg>
      </View>
      <Text
        accessibilityRole="timer"
        maxFontSizeMultiplier={1.1}
        className="font-display tracking-[-2px] text-chalk"
        style={{ fontSize: size * 0.21, lineHeight: size * 0.25, fontVariant: ["tabular-nums"] }}
      >
        {formatClock(remaining)}
      </Text>
      <Text maxFontSizeMultiplier={1.1} className="font-strong text-[16px] text-muted">
        de {formatClock(total)}
      </Text>
    </View>
  );
}
