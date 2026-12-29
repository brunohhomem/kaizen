import { useState } from "react";
import { View } from "react-native";
import Svg, { Circle, Path, Text as SvgText } from "react-native-svg";

import { colors, fonts } from "../../theme";
import { chartPoints } from "./chart";
import { formatValue } from "./fields";

const HEIGHT = 150;
const SIDE = 24;
const TOP = 16;
const PLOT_HEIGHT = 96;

const shortDate = (day: string) => `${Number(day.slice(8))}/${Number(day.slice(5, 7))}`;

export function WeightChart({ values }: { values: { day: string; value: number }[] }) {
  const [width, setWidth] = useState(0);
  const points = width > 0 ? chartPoints(values, width - 2 * SIDE, PLOT_HEIGHT) : [];
  const first = values[0]!;
  const last = values.at(-1)!;
  return (
    <View
      accessible
      accessibilityLabel={`Gráfico do peso: de ${formatValue(first.value)} a ${formatValue(last.value)} kg`}
      style={{ height: HEIGHT }}
      onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
    >
      <Svg width={width} height={HEIGHT}>
        <Path
          d={points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x + SIDE} ${p.y + TOP}`).join("")}
          fill="none"
          stroke={colors.chalk}
          strokeWidth={4}
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        {points.map((p, i) => {
          const isLast = i === points.length - 1;
          return (
            <Circle
              key={p.day}
              cx={p.x + SIDE}
              cy={p.y + TOP}
              r={isLast ? 9 : 6}
              fill={isLast ? colors.plate : colors.chalk}
            />
          );
        })}
        {/* Only the ends, because the dates between them could overlap. */}
        {points.length > 0 &&
          [points[0]!, points.at(-1)!].map((p, i) => (
            <SvgText
              key={i}
              x={p.x + SIDE}
              y={HEIGHT - 6}
              textAnchor="middle"
              fontSize={13}
              fontFamily={fonts.strong}
              fill={colors.muted}
            >
              {shortDate(p.day)}
            </SvgText>
          ))}
      </Svg>
    </View>
  );
}
