import {
  aggregateGroupByPeriod,
  getGrantedPermissions,
  getSdkStatus,
  initialize,
  type Permission,
  requestPermission,
  SdkAvailabilityStatus,
} from "react-native-health-connect";

import { today } from "../device";
import { type DailySteps, toDailySteps } from "./days";

export type StepsStatus = "unavailable" | "denied" | "granted";

const READ_STEPS: Permission = { accessType: "read", recordType: "Steps" };

const canReadSteps = (granted: { accessType: string; recordType: string }[]): StepsStatus =>
  granted.some((p) => p.accessType === "read" && p.recordType === "Steps") ? "granted" : "denied";

async function available(): Promise<boolean> {
  return (await getSdkStatus()) === SdkAvailabilityStatus.SDK_AVAILABLE && (await initialize());
}

/** Never opens a dialog. */
export async function stepsStatus(): Promise<StepsStatus> {
  return (await available()) ? canReadSteps(await getGrantedPermissions()) : "unavailable";
}

/** Opens the system dialog. After two refusals the system answers without showing it. */
export async function requestSteps(): Promise<StepsStatus> {
  return (await available()) ? canReadSteps(await requestPermission([READ_STEPS])) : "unavailable";
}

/** Totals per local day, today included. The system already removes steps counted twice. */
export async function readDailySteps(days: number): Promise<DailySteps[]> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  start.setDate(start.getDate() - (days - 1));
  const groups = await aggregateGroupByPeriod({
    recordType: "Steps",
    timeRangeFilter: { operator: "between", startTime: start.toISOString(), endTime: new Date().toISOString() },
    timeRangeSlicer: { period: "DAYS", length: 1 },
  });
  return toDailySteps(groups, today(), days);
}
