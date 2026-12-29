import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";
import { AppState, Linking, PermissionsAndroid, Text, View } from "react-native";

import * as RestTimer from "../../../modules/rest-timer";
import { db } from "../../db/database";
import { ExportButton } from "../../db/ExportButton";
import { getGoals, type Goals, saveGoals } from "../../db/routine";
import { newId } from "../../device";
import { useRest } from "../../rest/useRest";
import { Button } from "../../ui/Button";
import { thousands } from "../../ui/format";
import { Check } from "../../ui/icons";
import { KeyboardScroll } from "../../ui/KeyboardScroll";
import { Row } from "../../ui/Row";
import { Stepper } from "../../ui/Stepper";

const NOTIFICATIONS = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
const LONGER_TESTS = [60, 90, 180];

const formatDelay = (ms: number) => `${(ms / 1000).toFixed(1).replace(".", ",")} s`;

export default function Settings() {
  const rest = useRest();
  const [goals, setGoals] = useState(() => getGoals(db));
  const [allowed, setAllowed] = useState<boolean | null>(null);
  const [exact, setExact] = useState(true);
  const [delays, setDelays] = useState<number[]>([]);

  // Settings change and alerts fire while the app is in the background, so read again on return.
  useFocusEffect(useCallback(() => {
    const refresh = () => {
      PermissionsAndroid.check(NOTIFICATIONS).then(setAllowed);
      setExact(RestTimer.canScheduleExact());
      setDelays(RestTimer.recentDelays());
    };
    refresh();
    const subscription = AppState.addEventListener("change", refresh);
    return () => subscription.remove();
  }, [rest.isResting]));

  function changeGoal(field: keyof Goals, by: number) {
    saveGoals(db, { ...goals, [field]: goals[field] + by }, newId, Date.now());
    setGoals(getGoals(db));
  }

  async function askPermission() {
    const result = await PermissionsAndroid.request(NOTIFICATIONS);
    setAllowed(result === PermissionsAndroid.RESULTS.GRANTED);
    if (result === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) Linking.openSettings();
  }

  const test = (seconds: number) => rest.start(seconds, `Teste de ${seconds} s`);

  return (
    <KeyboardScroll>
      <Text className="font-display text-[34px] tracking-[-1px] text-chalk">Ajustes</Text>

      <View className="gap-5 rounded-3xl bg-card p-5">
        <Text className="font-strong text-[18px] text-chalk">Metas</Text>
        <Stepper
          size="small"
          value={String(goals.workoutsPerWeek)}
          unit={goals.workoutsPerWeek === 1 ? "treino por semana" : "treinos por semana"}
          onMinus={() => changeGoal("workoutsPerWeek", -1)}
          onPlus={() => changeGoal("workoutsPerWeek", 1)}
          minusLabel="Menos treinos por semana"
          plusLabel="Mais treinos por semana"
        />
        <Stepper
          size="small"
          value={thousands(goals.stepsPerDay)}
          unit="passos por dia"
          onMinus={() => changeGoal("stepsPerDay", -1000)}
          onPlus={() => changeGoal("stepsPerDay", 1000)}
          minusLabel="Menos passos por dia"
          plusLabel="Mais passos por dia"
        />
      </View>

      <View>
        <Text className="pb-3 font-strong text-[18px] text-chalk">Preparar o celular</Text>
        <Row title="Notificações" detail={allowed ? "Permitidas" : "Avisam o fim do descanso"}>
          {allowed ? <Check size={26} /> : <Button label="Permitir" variant="compact" onPress={askPermission} />}
        </Row>
        {!exact && (
          <Text className="pb-4 font-body text-[16px] text-pain">
            O sistema não liberou alarmes exatos. O aviso pode atrasar.
          </Text>
        )}
        <Row title="Início automático" detail="Em Xiaomi, POCO e Redmi, ligue para o app">
          <Button label="Abrir" variant="compact" onPress={() => Linking.openSettings()} />
        </Row>
        <Row title="Bateria" detail="Em Economia de bateria, escolha sem restrições">
          <Button label="Abrir" variant="compact" onPress={() => Linking.openSettings()} />
        </Row>
      </View>

      <View className="gap-3.5 rounded-3xl bg-card p-5">
        <Text className="font-strong text-[17px] leading-6 text-chalk">Inicie, apague a tela e espere o aviso</Text>
        <Text className="font-body text-[16px] text-muted">Confira se o celular não está no silencioso.</Text>
        {rest.isResting ? (
          <>
            <Text className="text-center font-display text-[72px] text-chalk" style={{ fontVariant: ["tabular-nums"] }}>
              {rest.remaining}
            </Text>
            <Button label="Cancelar" onPress={rest.skip} />
          </>
        ) : (
          <>
            <Button label="Testar descanso de 20 s" variant="primary" onPress={() => test(20)} />
            <View className="flex-row gap-3">
              {LONGER_TESTS.map((seconds) => (
                <Button key={seconds} className="flex-1" label={`${seconds} s`} onPress={() => test(seconds)} />
              ))}
            </View>
          </>
        )}
        <Text className="font-body text-[16px] text-muted">
          {delays.length === 0
            ? "Os atrasos medidos aparecem aqui."
            : `Atraso dos últimos avisos: ${delays.map(formatDelay).join(" · ")}`}
        </Text>
      </View>

      <ExportButton />
    </KeyboardScroll>
  );
}
