import * as Location from "expo-location";
import { router, Stack } from "expo-router";
import { useEffect, useRef } from "react";
import { Linking, Text, View } from "react-native";

import { Button } from "../ui/Button";
import { usePressGuard } from "../ui/usePressGuard";
import { RouteMap } from "../walk/RouteMap";
import { useWalk } from "../walk/useWalk";
import { WalkNumbers } from "../walk/WalkNumbers";

export default function WalkScreen() {
  const { walk, route, mode, paused, seconds, meters, askForGps, start, pause, resume, finish } = useWalk();
  const guard = usePressGuard(String(paused));

  // Opening this screen is the request to start. With a walk open, it only shows it.
  const opened = useRef(false);
  const finished = useRef(false);
  useEffect(() => {
    if (finished.current) return; // the summary is already opening
    if (walk) opened.current = true;
    else if (opened.current) router.back(); // it ended by itself, after 12 h without activity
    else start();
  });

  if (!walk) return <View className="flex-1 bg-ink" />;

  async function allowGps() {
    const { granted, canAskAgain } = await Location.getForegroundPermissionsAsync();
    if (granted && !(await Location.hasServicesEnabledAsync())) {
      await Linking.sendIntent("android.settings.LOCATION_SOURCE_SETTINGS");
    } else if (granted || canAskAgain) askForGps();
    else await Linking.openSettings();
  }

  function end() {
    finished.current = true;
    finish();
    router.replace({ pathname: "/walk-summary", params: { id: walk!.id } });
  }

  const hasRoute = route.some((fixes) => fixes.length > 0);
  return (
    <View className="flex-1 gap-5 bg-ink px-5 pb-5">
      <Stack.Screen options={{ title: paused ? "Caminhada pausada" : "Caminhada" }} />
      <WalkNumbers seconds={seconds} meters={hasRoute ? meters : null} />

      <View className="flex-1 justify-center">
        {hasRoute ? (
          <RouteMap route={route} follow />
        ) : mode === "gps" ? (
          <Text className="text-center font-body text-[17px] text-muted">
            {paused ? "Pausada. O tempo não está contando." : "Procurando o sinal do GPS. O tempo já está contando."}
          </Text>
        ) : (
          <View className="gap-4">
            <Text className="text-center font-strong text-[18px] text-chalk">Sem GPS: contando só o tempo</Text>
            <Text className="text-center font-body text-[16px] text-muted">
              Para ver a distância e o trajeto, ligue a localização do celular e permita a localização precisa.
            </Text>
            <Button label="Ligar a localização" onPress={allowGps} />
          </View>
        )}
      </View>

      <View className="gap-3">
        <Button label={paused ? "Continuar" : "Pausar"} onPress={guard(paused ? resume : pause)} />
        <Button label="Terminar" variant="primary" onPress={guard(end)} />
      </View>
    </View>
  );
}
