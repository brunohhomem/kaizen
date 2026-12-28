import { useHeaderHeight } from "expo-router/react-navigation";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView } from "react-native";

/** Scrolling screen that keeps its fields and buttons above the keyboard. */
export function KeyboardScroll(props: { children: ReactNode; contentContainerClassName: string }) {
  return (
    <KeyboardAvoidingView
      behavior="padding"
      keyboardVerticalOffset={useHeaderHeight()}
      // NativeWind ignores className on this component.
      style={{ flex: 1, backgroundColor: "#0f172a" }}
    >
      <ScrollView keyboardShouldPersistTaps="handled" {...props} />
    </KeyboardAvoidingView>
  );
}
