import { currentStep, logSet, startSession } from "@kaizen/core";
import { expect, test } from "vitest";

import { strengthState } from "../src/today/strengthState";

const idle = { open: null, next: "B" as const, doneToday: false, suggestRest: false };

test("a workout in progress comes first and counts its sets", () => {
  let open = startSession({ id: "w", workout: "A", day: "2026-12-28", now: 0 });
  for (let i = 0; i < 3; i++) {
    open = logSet(open, { id: `s${i}`, ...currentStep(open)!, amount: 10, loadKg: null, effort: "2-3", loggedAt: i });
  }
  expect(strengthState({ open, next: "A", doneToday: true, suggestRest: true })).toEqual({
    title: "Treino A em andamento",
    text: "3 de 12 séries feitas",
    button: "Continuar treino",
  });
});

test("after training today, another workout is still possible", () => {
  expect(strengthState({ ...idle, doneToday: true })).toEqual({
    title: "Treino de hoje feito",
    text: "O próximo é o treino B.",
    button: "Treinar de novo",
  });
});

test("after two days in a row it suggests rest and keeps the start button", () => {
  expect(strengthState({ ...idle, suggestRest: true })).toEqual({
    title: "Que tal descansar hoje?",
    text: "Você treinou ontem e anteontem. O próximo é o treino B.",
    button: "Começar treino",
  });
});

test("any other day offers the next workout", () => {
  expect(strengthState(idle)).toEqual({
    title: "Treino B",
    text: "Corpo todo, 6 exercícios, uns 35 min",
    button: "Começar treino",
  });
});
