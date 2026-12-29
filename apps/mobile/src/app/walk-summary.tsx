import { router, Stack, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { MinutesEditor } from "../cardio/MinutesEditor";
import { db } from "../db/database";
import { cardioByDay, saveCardio } from "../db/repositories";
import { deleteWalk, getWalk, walkRoute } from "../db/walks";
import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";
import { RouteMap } from "../walk/RouteMap";
import { WalkNumbers } from "../walk/WalkNumbers";

function load(id: string) {
  const walk = getWalk(db, id);
  const entry = walk && cardioByDay(db, walk.day).find((c) => c.id === id);
  return entry ? { entry, route: walkRoute(db, id) } : null;
}

export default function WalkSummary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [data, setData] = useState(() => load(id));
  const [editing, setEditing] = useState(false);

  if (!data) {
    return (
      <View className="flex-1 justify-center gap-5 bg-ink px-5">
        <Text className="text-center font-body text-[17px] text-muted">Esta caminhada não existe mais.</Text>
        <Button label="Voltar" onPress={() => router.back()} />
      </View>
    );
  }
  const { entry, route } = data;

  function confirmDelete() {
    Alert.alert("Apagar a caminhada?", "O trajeto também é apagado e não volta.", [
      { text: "Cancelar", style: "cancel" },
      {
        text: "Apagar",
        style: "destructive",
        onPress: () => {
          deleteWalk(db, id, Date.now());
          router.back();
        },
      },
    ]);
  }

  return (
    <KeyboardScroll>
      <Stack.Screen options={{ title: "Caminhada" }} />
      <WalkNumbers seconds={(entry.minutes ?? 0) * 60} meters={entry.distanceM} />
      {route.some((fixes) => fixes.length > 0) && (
        <View className="h-[340px]">
          <RouteMap route={route} follow={false} />
        </View>
      )}
      {editing ? (
        <MinutesEditor
          title="Corrigir os minutos"
          initial={entry.minutes}
          onSave={(minutes) => {
            saveCardio(db, { ...entry, minutes }, Date.now());
            setData(load(id));
            setEditing(false);
          }}
          onBack={() => setEditing(false)}
        />
      ) : (
        <View className="gap-3">
          <Button label="Pronto" variant="primary" onPress={() => router.back()} />
          <Button label="Corrigir os minutos" onPress={() => setEditing(true)} />
          <Button label="Apagar" variant="outline" onPress={confirmDelete} />
        </View>
      )}
    </KeyboardScroll>
  );
}
