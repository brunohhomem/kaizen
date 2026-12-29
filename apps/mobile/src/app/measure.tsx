import { parseDecimal } from "@kaizen/core";
import { router } from "expo-router";
import { useState } from "react";
import { Alert, Text, TextInput, View } from "react-native";

import { db } from "../db/database";
import { listMeasurements, saveMeasurement } from "../db/repositories";
import { newId, today } from "../device";
import { type Field, FIELDS, formatValue, LABELS, unitOf, weekdayName } from "../measurements/fields";
import { Button } from "../ui/Button";
import { KeyboardScroll } from "../ui/KeyboardScroll";

const USUAL: Partial<Record<Field, [number, number]>> = { weightKg: [40, 250], waistCm: [50, 200] };

/** The right side of the body is on the left of the screen. */
const OPTIONAL: { fields: [Field, Field]; hint: string }[] = [
  { fields: ["hipCm", "chestCm"], hint: "Quadril na parte mais larga; peito na altura dos mamilos" },
  { fields: ["armRightCm", "armLeftCm"], hint: "No meio do braço, relaxado" },
  { fields: ["forearmRightCm", "forearmLeftCm"], hint: "Na parte mais larga" },
  { fields: ["thighRightCm", "thighLeftCm"], hint: "No meio da coxa" },
];

const required = (field: Field) => field === "weightKg" || field === "waistCm";

export default function Measure() {
  const [existing] = useState(() => listMeasurements(db).find((m) => m.day === today()));
  const [day] = useState(() => existing?.day ?? today());
  const [texts, setTexts] = useState(
    () =>
      Object.fromEntries(FIELDS.map((f) => [f, existing?.[f]?.toString().replace(".", ",") ?? ""])) as Record<
        Field,
        string
      >,
  );

  const isInvalid = (field: Field) =>
    texts[field].trim() === "" ? required(field) : (parseDecimal(texts[field]) ?? 0) <= 0;

  function save() {
    const values = Object.fromEntries(FIELDS.map((f) => [f, parseDecimal(texts[f])])) as Record<Field, number | null>;
    const { weightKg, waistCm } = values;
    if (weightKg === null || waistCm === null) return;
    const store = () => {
      saveMeasurement(db, { ...values, id: existing?.id ?? newId(), day, weightKg, waistCm }, Date.now());
      router.back();
    };

    const unusual = FIELDS.filter((f) => {
      const usual = USUAL[f];
      return usual && (values[f]! < usual[0] || values[f]! > usual[1]);
    });
    if (unusual.length === 0) return store();
    Alert.alert(
      "Confira os números",
      unusual.map((f) => `${LABELS[f]}: ${formatValue(values[f]!)} ${unitOf(f)}`).join("\n"),
      [
        { text: "Corrigir", style: "cancel" },
        { text: "Está certo", onPress: store },
      ],
    );
  }

  const input = (field: Field, large: boolean) => (
    <NumberField
      key={field}
      field={field}
      large={large}
      text={texts[field]}
      invalid={texts[field].trim() !== "" && isInvalid(field)}
      onChange={(text) => setTexts((all) => ({ ...all, [field]: text }))}
    />
  );

  return (
    <KeyboardScroll>
      <Button label="Cancelar" variant="plain" className="self-start px-0" onPress={() => router.back()} />
      <Text className="font-display text-[32px] leading-[36px] tracking-[-1px] text-chalk">
        Medidas de {weekdayName(day)}
      </Text>
      <View className="gap-1.5">
        {input("weightKg", true)}
        <Hint text="De manhã, antes de comer" />
      </View>
      <View className="gap-1.5">
        {input("waistCm", true)}
        <Hint text="Na altura do umbigo, sem prender a barriga" />
      </View>

      <Text className="font-strong text-[16px] text-muted">Opcionais</Text>
      {OPTIONAL.map(({ fields, hint }) => (
        <View key={hint + fields[0]} className="gap-1.5">
          <View className="flex-row gap-3">{fields.map((f) => input(f, false))}</View>
          <Hint text={hint} />
        </View>
      ))}

      <Button
        label={existing ? "Atualizar medidas de hoje" : "Salvar"}
        variant="primary"
        disabled={FIELDS.some(isInvalid)}
        onPress={save}
      />
    </KeyboardScroll>
  );
}

const Hint = ({ text }: { text: string }) => <Text className="font-body text-[14px] text-muted">{text}</Text>;

type FieldProps = { field: Field; large: boolean; text: string; invalid: boolean; onChange: (text: string) => void };

function NumberField({ field, large, text, invalid, onChange }: FieldProps) {
  const [focused, setFocused] = useState(false);
  const unit = unitOf(field);
  return (
    <View className={`gap-1.5 ${large ? "" : "flex-1"}`}>
      <Text className="font-strong text-[16px] text-chalk">{LABELS[field]}</Text>
      <View
        className={`flex-row items-center rounded-2xl border-2 bg-card px-3.5 ${focused ? "border-plate" : "border-outline"}`}
      >
        <TextInput
          accessibilityLabel={`${LABELS[field]} em ${unit}`}
          className={`flex-1 font-heavy text-chalk ${large ? "min-h-16 text-[30px]" : "min-h-[50px] text-[19px]"}`}
          keyboardType="decimal-pad"
          value={text}
          onChangeText={onChange}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
        <Text className="font-body text-[16px] text-muted">{unit}</Text>
      </View>
      {invalid && <Text className="font-body text-[14px] text-pain">Digite só o número, como 80,5</Text>}
    </View>
  );
}
