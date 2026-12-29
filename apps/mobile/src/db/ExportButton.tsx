import { File, Paths } from "expo-file-system";
import { shareAsync } from "expo-sharing";
import { useState } from "react";
import { Alert, Text, View } from "react-native";

import { today } from "../device";
import { Button } from "../ui/Button";
import { Row } from "../ui/Row";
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
    <View>
      <Row title="Seus dados" detail="Desinstalar o app apaga tudo">
        <Button label="Exportar" variant="compact" disabled={busy} onPress={share} />
      </Row>
      <Text className="font-body text-[16px] text-muted">
        Exporte de vez em quando e guarde o arquivo num lugar seu, como o Google Drive.
      </Text>
    </View>
  );
}
