import { useHeaderHeight } from "expo-router/react-navigation";
import type { ReactNode } from "react";
import { KeyboardAvoidingView, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** Scrolling screen that keeps its fields and buttons above the keyboard, and its top below the status bar. */
export function KeyboardScroll({ children }: { children: ReactNode }) {
  const header = useHeaderHeight();
  const { top } = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior="padding" keyboardVerticalOffset={header} className="flex-1 bg-ink">
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerClassName="grow gap-6 px-5 pb-6"
        contentContainerStyle={{ paddingTop: header > 0 ? 24 : top + 20 }}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
