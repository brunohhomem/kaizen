import Svg, { Circle, G, Path } from "react-native-svg";

import { colors } from "../../theme";

/** The Kaizen symbol: a weight plate with one piece moving forward. */
export function Symbol({ size }: { size: number }) {
  return (
    <Svg width={size} height={size} viewBox="23 23 62 62" accessibilityLabel="Kaizen">
      <G transform="translate(54 54) scale(0.88) translate(-54.6 -53.4)" fill="none" strokeWidth={13}>
        <Path d="M76.50 49.22A23 23 0 1 1 57.20 31.22" stroke={colors.chalk} />
        <Path d="M63.41 28.60A23 23 0 0 1 78.68 42.84" stroke={colors.plate} />
        <Circle cx={54} cy={54} r={5.5} fill={colors.chalk} strokeWidth={0} />
      </G>
    </Svg>
  );
}

export function Check({ size, color = colors.chalk }: { size: number; color?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 20 20">
      <Path
        d="M3 10.5l4.5 4.5L17 5.5"
        fill="none"
        stroke={color}
        strokeWidth={3}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  );
}

const TABS = {
  today: { path: "", circles: [[12, 12, 8.5], [12, 12, 0.6]] },
  measurements: { path: "M3 8h18v8H3zM8 8v3M12 8v4M16 8v3", circles: [] },
  settings: { path: "M4 7h9M19 7h1M4 17h1M11 17h9", circles: [[16, 7, 2.6], [8, 17, 2.6]] },
};

export function TabIcon({ name, color }: { name: keyof typeof TABS; color: string }) {
  const { path, circles } = TABS[name];
  return (
    <Svg width={24} height={24} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth={2.4} strokeLinecap="round">
      {path !== "" && <Path d={path} />}
      {circles.map(([cx, cy, r]) => (
        <Circle key={`${cx}-${r}`} cx={cx} cy={cy} r={r} />
      ))}
    </Svg>
  );
}
