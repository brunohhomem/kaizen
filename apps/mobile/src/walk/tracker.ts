import * as Location from "expo-location";
import { PermissionsAndroid } from "react-native";

import { colors } from "../../theme";
import { db } from "../db/database";
import { closeForgottenWalk, openWalk } from "../db/walks";

export const LOCATION_TASK = "walk-location";

/** "timer" counts only the time: no permission, no precise location or location turned off. */
export type TrackingMode = "gps" | "timer";

export const isWalking = () => openWalk(db)?.segments.some((s) => s.endedAt === null) ?? false;

/** Ends a walk without activity for 12 h, and turns off its GPS. */
export function closeForgotten(): void {
  const before = openWalk(db);
  closeForgottenWalk(db, Date.now());
  if (before && !openWalk(db)) void stopTracking();
}

/** Starts the GPS with a fixed notification, which keeps it running with the screen off. */
export async function startTracking({ ask }: { ask: boolean }): Promise<TrackingMode> {
  try {
    const permission = ask
      ? await Location.requestForegroundPermissionsAsync()
      : await Location.getForegroundPermissionsAsync();
    // An approximate location is off by up to 3 km, so it cannot measure a walk.
    if (!permission.granted || permission.android?.accuracy !== "fine") return "timer";
    if (ask) await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    if (!(await Location.hasServicesEnabledAsync())) return "timer";
    if (!isWalking()) return "gps";
    await Location.startLocationUpdatesAsync(LOCATION_TASK, {
      accuracy: Location.Accuracy.BestForNavigation,
      timeInterval: 3000,
      distanceInterval: 5,
      foregroundService: {
        notificationTitle: "Caminhada em andamento",
        notificationBody: "Toque para voltar ao Kaizen",
        notificationColor: colors.plate,
      },
    });
    // The walk may have been paused while the system was starting the GPS.
    if (!isWalking()) await stopTracking();
    return "gps";
  } catch (error) {
    console.warn("walk gps", error);
    return "timer";
  }
}

export async function stopTracking(): Promise<void> {
  try {
    if (await Location.hasStartedLocationUpdatesAsync(LOCATION_TASK)) {
      await Location.stopLocationUpdatesAsync(LOCATION_TASK);
    }
  } catch (error) {
    console.warn("walk gps", error);
  }
}
