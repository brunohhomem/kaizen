import type { ReactNode } from "react";
import { Text, View } from "react-native";

/** A line with a title, a detail and something at the end, such as a compact button. */
export function Row({ title, detail, children }: { title: string; detail?: string; children?: ReactNode }) {
  return (
    <View className="min-h-[72px] flex-row items-center justify-between gap-3.5 border-t border-line py-3">
      <View className="flex-1 gap-0.5">
        <Text className="font-strong text-[17px] text-chalk">{title}</Text>
        {detail !== undefined && <Text className="font-body text-[15px] text-muted">{detail}</Text>}
      </View>
      {children}
    </View>
  );
}
