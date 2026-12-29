import { Tabs } from "expo-router/js-tabs";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, fonts } from "../../../theme";
import { TabIcon } from "../../ui/icons";

const BAR_HEIGHT = 76;

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.ink },
        tabBarActiveTintColor: colors.plate,
        tabBarInactiveTintColor: colors.muted,
        tabBarHideOnKeyboard: true,
        tabBarLabelStyle: { fontFamily: fonts.strong, fontSize: 13 },
        tabBarStyle: {
          height: BAR_HEIGHT + bottom,
          paddingTop: 10,
          backgroundColor: colors.ink,
          borderTopColor: colors.line,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ title: "Hoje", tabBarIcon: ({ color }) => <TabIcon name="today" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="measurements"
        options={{ title: "Medidas", tabBarIcon: ({ color }) => <TabIcon name="measurements" color={String(color)} /> }}
      />
      <Tabs.Screen
        name="settings"
        options={{ title: "Ajustes", tabBarIcon: ({ color }) => <TabIcon name="settings" color={String(color)} /> }}
      />
    </Tabs>
  );
}
