import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { today } from "../device";
import { Button } from "../ui/Button";
import { db } from "./database";
import { exportData } from "./export";

export function ExportButton() {
  const [busy, setBusy] = useState(false);

  async function share() {
    setBusy(true);
    try {
      const file = new File(Paths.cache, `kaizen-${today()}.json`);
      file.create({ overwrite: true });
      await file.write(JSON.stringify(exportData(db, Date.now())));
      await shareAsync(file.uri, { mimeType: "application/json", dialogTitle: "Exportar dados" });
    } catch (error) {
      console.warn("export", error);
      Alert.alert("Não foi possível exportar", "Seus dados continuam no app. Tente de novo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <View className="gap-3">
      <Text className="text-xl font-bold text-slate-50">4. Guardar uma cópia</Text>
      <Text className="text-base text-amber-300">Desinstalar o app apaga seus dados.</Text>
      <Text className="text-base text-slate-300">
        Exporte de vez em quando e guarde o arquivo num lugar seu, como o Google Drive.
      </Text>
      <Button label="Exportar dados" disabled={busy} onPress={share} />
    </View>
  );
}
