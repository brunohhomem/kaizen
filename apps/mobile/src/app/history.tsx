import { router, Stack, useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Text, View } from "react-native";

import { DoneItem, walkLabel } from "../cardio/DoneItem";
import { db } from "../db/database";
import { type PastDay, pastDays } from "../db/history";
import { today } from "../device";
import { weekdayName } from "../measurements/fields";
import { thousands } from "../ui/format";

export default function History() {
  const [days, setDays] = useState(() => pastDays(db, today()));
  useFocusEffect(useCallback(() => setDays(pastDays(db, today())), []));

  return (
    <>
      <Stack.Screen options={{ title: "Dias anteriores" }} />
      <FlatList
        className="flex-1 bg-ink"
        contentContainerClassName="grow px-5 pb-6"
        data={days}
        keyExtractor={(d) => d.day}
        renderItem={({ item }) => <Day {...item} />}
        ListEmptyComponent={
          <Text className="pt-6 font-body text-[17px] text-muted">
            Os passos e as caminhadas de cada dia aparecem aqui.
          </Text>
        }
      />
    </>
  );
}

function Day({ day, steps, walks }: PastDay) {
  return (
    <View className="gap-3 border-t border-line py-4">
      <View className="flex-row flex-wrap items-baseline justify-between gap-x-3">
        <Text className="font-strong text-[17px] text-chalk">
          {weekdayName(day)}, {Number(day.slice(8))}/{Number(day.slice(5, 7))}
        </Text>
        <Text className="font-body text-[16px] text-muted">
          {steps === null ? "Sem dados de passos" : `${thousands(steps)} passos`}
        </Text>
      </View>
      {walks.map((walk) => (
        <DoneItem
          key={walk.id}
          label={`Caminhada, ${walkLabel(walk)}`}
          onPress={() => router.push({ pathname: "/walk-summary", params: { id: walk.id } })}
        />
      ))}
    </View>
  );
}
