import * as Notifications from "expo-notifications";

const ID = "weekly-measurement";

/** Sunday at 8:00. The fixed identifier makes every call replace the previous schedule. */
export async function scheduleWeeklyReminder(): Promise<void> {
  try {
    await Notifications.setNotificationChannelAsync(ID, {
      name: "Lembrete de medidas",
      importance: Notifications.AndroidImportance.DEFAULT,
    });
    await Notifications.scheduleNotificationAsync({
      identifier: ID,
      content: { title: "Hora das medidas da semana", body: "Peso e cintura levam um minuto." },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
        channelId: ID,
        weekday: 1,
        hour: 8,
        minute: 0,
      },
    });
  } catch (error) {
    console.warn("weekly reminder", error);
  }
}
