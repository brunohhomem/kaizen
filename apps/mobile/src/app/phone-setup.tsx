import { Stack } from "expo-router";
import { useEffect, useState } from "react";
import { AppState, Linking, PermissionsAndroid, ScrollView, Text, View } from "react-native";

import * as RestTimer from "../../modules/rest-timer";
import { ExportButton } from "../db/ExportButton";
import { useRest } from "../rest/useRest";
import { readDailySteps, requestSteps } from "../steps/healthConnect";
import { Button } from "../ui/Button";

const NOTIFICATIONS = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
const TEST_SECONDS = [20, 60, 90, 180];

const formatDelay = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;

export default function PhoneSetup() {
  const rest = useRest();
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [exact, setExact] = useState(true);
  const [steps, setSteps] = useState("");
  const [delays, setDelays] = useState<number[]>([]);

  // Settings change and alerts fire while the app is in the background, so read again on return.
  useEffect(() => {
    const refresh = () => {
      PermissionsAndroid.check(NOTIFICATIONS).then(setAllowed);
      setExact(RestTimer.canScheduleExact());
      setDelays(RestTimer.recentDelays());
    };
    refresh();
    const subscription = AppState.addEventListener("change", refresh);
    return () => subscription.remove();
  }, [rest.isResting]);

  async function connectSteps() {
    try {
      const status = await requestSteps();
      const days = status === "granted" ? await readDailySteps(7) : [];
      setSteps([status, ...days.map((d) => `${d.day}: ${d.steps}`)].join("\n"));
    } catch (error) {
      setSteps(String(error));
    }
  }

  async function askPermission() {
    const result = await PermissionsAndroid.request(NOTIFICATIONS);
    setAllowed(result === PermissionsAndroid.RESULTS.GRANTED);
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) Linking.openSettings();
  }

  return (
    <ScrollView className="flex-1 bg-slate-900" contentContainerClassName="gap-8 p-6 pb-16">
      <Stack.Screen options={{ title: "Preparar o celular" }} />

      <View className="gap-3">
        <Text className="text-xl font-bold text-slate-50">1. Notificações</Text>
        {allowed ? (
          <Text className="text-base text-emerald-400">Permitidas</Text>
        ) : (
          <Button label="Permitir notificações" variant="primary" onPress={askPermission} />
        )}
        {!exact && (
          <Text className="text-base text-amber-300">
            O sistema não liberou alarmes exatos. O aviso pode atrasar.
          </Text>
        )}
      </View>

      <View className="gap-3">
        <Text className="text-xl font-bold text-slate-50">2. Xiaomi, POCO e Redmi</Text>
        <Text className="text-base text-slate-300">
          O sistema fecha apps em segundo plano. Nas configurações do Kaizen:{"\n"}
          • ligue "Início automático";{"\n"}
          • em "Economia de bateria", escolha "Sem restrições".
        </Text>
        <Button label="Abrir configurações do app" onPress={() => Linking.openSettings()} />
      </View>

      <View className="gap-3">
        <Text className="text-xl font-bold text-slate-50">3. Testar o descanso</Text>
        <Text className="text-base text-slate-300">
          Toque num tempo, apague a tela e espere o aviso. Confira se o celular não está no silencioso.
        </Text>
        {rest.isResting ? (
          <>
            <Text className="text-center text-6xl font-bold text-emerald-400">{rest.remaining}</Text>
            <Button label="Cancelar" onPress={rest.skip} />
          </>
        ) : (
          <View className="flex-row gap-3">
            {TEST_SECONDS.map((seconds) => (
              <Button
                key={seconds}
                className="flex-1"
                label={`${seconds} s`}
                onPress={() => rest.start(seconds, `Teste de ${seconds} s`)}
              />
            ))}
          </View>
        )}
        <Text className="text-base text-slate-300">
          {delays.length === 0
            ? "Os atrasos medidos aparecem aqui."
            : `Atraso dos últimos avisos: ${delays.map(formatDelay).join(" · ")}`}
        </Text>
      </View>

      <View className="gap-3">
        <Button label="Conectar passos" onPress={connectSteps} />
        <Text className="text-base text-slate-300">{steps}</Text>
      </View>

      <ExportButton />
    </ScrollView>
  );
}
