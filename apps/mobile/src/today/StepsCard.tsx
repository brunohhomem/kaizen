import { Text, View } from "react-native";

import type { StepsStatus } from "../steps/healthConnect";
import { Button } from "../ui/Button";
import { thousands } from "../ui/format";

type Props = { status: StepsStatus | "loading"; steps: number | null; goal: number; onConnect: () => void };

export function StepsCard({ status, steps, goal, onConnect }: Props) {
  if (status === "unavailable") return null;
  return (
    <View className="gap-3">
      <Text className="font-strong text-[18px] text-chalk">Passos de hoje</Text>
      {status === "denied" ? (
        <Button label="Conectar passos" onPress={onConnect} />
      ) : steps !== null ? (
        <>
          <Text className="font-body text-[16px] text-muted">
            <Text className="font-heavy text-[20px] text-chalk">{thousands(steps)}</Text> de {thousands(goal)} passos
          </Text>
          <View className="h-3 overflow-hidden rounded-full bg-control">
            <View className="h-3 rounded-full bg-chalk" style={{ width: `${Math.min(100, (steps / goal) * 100)}%` }} />
          </View>
        </>
      ) : (
        <Text className="font-body text-[16px] text-muted">
          {status === "loading" ? "Lendo os passos" : "Sem passos hoje no Health Connect"}
        </Text>
      )}
    </View>
  );
}
