import type { LocationObject } from "expo-location";
import { defineTask } from "expo-task-manager";

import { db } from "../db/database";
import { addFixes, openWalk, recoverWalk } from "../db/walks";
import { newId } from "../device";
import { isWalking, LOCATION_TASK, stopTracking } from "./tracker";

defineTask<{ locations: LocationObject[] }>(LOCATION_TASK, async ({ data, error }) => {
  if (error) return console.warn("walk gps", error.message);
  const segment = openWalk(db)?.segments.find((s) => s.endedAt === null);
  if (!segment) return stopTracking();
  const fixes = data.locations.map(({ timestamp, coords }) => ({
    at: Math.round(timestamp), lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy,
  }));
  addFixes(db, segment.id, fixes, newId, Date.now());
});

// This file runs once per process, so this is where a walk interrupted by the system is found.
recoverWalk(db, Date.now());
if (!isWalking()) void stopTracking();
