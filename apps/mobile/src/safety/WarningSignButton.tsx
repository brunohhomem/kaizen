import { Button } from "../ui/Button";

/** Offered wherever the user reports pain or stops, because chest pain is easily reported as just "pain". */
export function WarningSignButton({ onPress }: { onPress: () => void }) {
  return (
    <Button
      variant="danger"
      className="py-3"
      label="Dor ou aperto no peito, tontura forte, desmaio ou falta de ar fora do normal"
      onPress={onPress}
    />
  );
}
