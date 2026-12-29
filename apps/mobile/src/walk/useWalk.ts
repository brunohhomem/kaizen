import { type Fix, walkDistance, walkSeconds } from "@kaizen/core";
import { useEffect, useMemo, useState } from "react";
import { AppState } from "react-native";

import { db } from "../db/database";
import { closeForgottenWalk, finishWalk, openWalk, pauseWalk, resumeWalk, startWalk, touchWalk, walkRoute } from "../db/walks";
import { newId, today } from "../device";
import { startTracking, stopTracking, type TrackingMode } from "./tracker";

const READ_MS = 3000;
const TOUCH_MS = 15_000;

function read() {
  closeForgottenWalk(db, Date.now());
  const walk = openWalk(db);
  return { walk, route: walk ? walkRoute(db, walk.id) : [] };
}

const pointCount = (route: Fix[][]) => route.reduce((sum, fixes) => sum + fixes.length, 0);

/** The walk in progress. Times come from the clock and points from the database, never from this screen. */
export function useWalk() {
  const [{ walk, route }, setState] = useState(read);
  const [mode, setMode] = useState<TrackingMode>("gps");
  const [now, setNow] = useState(Date.now);
  const walking = walk?.segments.some((s) => s.endedAt === null) ?? false;

  function reload() {
    const next = read();
    // Same points, same array: the map only redraws when the route grows.
    setState((old) => (pointCount(old.route) === pointCount(next.route) ? { ...next, route: old.route } : next));
    setNow(Date.now());
  }

  useEffect(() => {
    if (!walking) return;
    const clock = setInterval(() => setNow(Date.now()), 1000);
    const reader = setInterval(reload, READ_MS);
    const touch = setInterval(() => touchWalk(db, Date.now()), TOUCH_MS);
    // Covers a quick restart of the app, and a permission given in the settings.
    const track = () => void startTracking({ ask: false }).then(setMode);
    track();
    const subscription = AppState.addEventListener("change", (state) => {
      if (state === "active") {
        reload();
        track();
      } else touchWalk(db, Date.now());
    });
    return () => {
      clearInterval(clock);
      clearInterval(reader);
      clearInterval(touch);
      subscription.remove();
    };
  }, [walking]);

  const askForGps = () => void startTracking({ ask: true }).then(setMode);

  return {
    walk,
    route,
    mode,
    paused: walk !== null && !walking,
    seconds: walk ? walkSeconds(walk.segments, now) : 0,
    meters: useMemo(() => walkDistance(route), [route]),
    askForGps,
    start() {
      startWalk(db, { id: newId(), segmentId: newId(), day: today(), now: Date.now() });
      reload();
      askForGps();
    },
    pause() {
      if (!walk) return;
      pauseWalk(db, walk.id, Date.now(), Date.now());
      void stopTracking();
      reload();
    },
    resume() {
      if (!walk) return;
      resumeWalk(db, walk.id, newId(), Date.now());
      reload();
    },
    finish() {
      if (walk) finishWalk(db, walk.id, Date.now());
      void stopTracking();
    },
  };
}
