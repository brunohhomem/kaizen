# Rotina flexível, caminhada com GPS e visual: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Deixar treinar e caminhar em qualquer dia, com metas, passos, GPS e mapa, já no visual aprovado.

**Architecture:** Regras puras em `packages/core` (semana, distância, tempo da caminhada). O SQLite ganha uma migração com metas, passos por dia, trechos e pontos da caminhada. Adaptadores pequenos falam com o Health Connect e o GPS; as telas só leem estado e chamam funções.

**Tech Stack:** Expo SDK 58, React Native 0.88.2, `react-native-svg`, `expo-font`, `expo-build-properties`, `expo-location`, `expo-task-manager`, `react-native-health-connect@^5.2.0`, `@maplibre/maplibre-react-native@^11.5.2`.

**Spec:** `docs/superpowers/specs/2026-12-29-rotina-flexivel-design.md`.
**Visual:** `docs/design/DESIGN.md`, imagens em `docs/design/telas/` e `docs/superpowers/plans/2026-12-29-visual.md`, chamado aqui de **plano visual**. Onde os dois planos discordam, vale este.

## Global Constraints

- As regras do `CLAUDE.md` valem em toda tarefa. Branch: `rotina-flexivel`.
- **Nenhum build nem update na nuvem do Expo.** Só o Kaizen Dev, por `pnpm --filter mobile build:dev`.
- Não instalar programas no computador. Não fazer merge na `main`.
- O app nunca bloqueia treino, corda ou caminhada; no máximo sugere descanso.
- Metas: treinos por semana 4 (1 a 7); passos por dia 8.000 (1.000 a 30.000, de 1.000 em 1.000). Semana de segunda a domingo.
- Gravar treino ou caminhada nunca depende de internet.
- Cores e fontes só por tokens de `apps/mobile/theme.js`. Preservar `usePressGuard`, `usePreventRemove`, `dangerouslySingular`, `useKeepAwake`, `KeyboardScroll` e a retomada de sessão e descanso.
- O repositório é público: testes usam coordenadas perto de (0, 0). Nenhuma captura de tela com mapa ou dado real entra no git.
- Commits terminam com a linha `Co-Authored-By` da sessão.

**Parar somente se:** precisar do usuário no celular; a leitura de passos falhar na Task 1; o GPS exigir localização "o tempo todo"; ou o aceite falhar após 2 abordagens.

## Review Focus

1. **App encerrado no meio da caminhada e reaberto horas depois:** o intervalo não vira tempo nem distância (Task 5).
2. **GPS parado no sofá ou com salto de 300 m:** a distância não cresce (Task 5).
3. **Caminhada que passa da meia-noite:** pertence ao dia em que começou, e não some (Task 5).
4. **Permissão negada**, de localização ou de passos: o app segue usável, sem erro nem pedido em laço (Tasks 4 e 6).
5. **Banco da versão 1.1.0:** a migração mantém treinos e medidas antigas (Task 3).

---

### Task 1: Base nativa e prova dos passos

**Files:** Create: `apps/mobile/src/steps/healthConnect.ts` · Modify: `apps/mobile/{package.json,app.json}`, `apps/mobile/src/app/phone-setup.tsx` · Move: fontes e ícones, como na Task 1 do plano visual

**Interfaces:** Produces:

```ts
type StepsStatus = "unavailable" | "denied" | "granted";
stepsStatus(): Promise<StepsStatus>;            // nunca abre diálogo
requestSteps(): Promise<StepsStatus>;           // abre o diálogo do sistema
readDailySteps(days: number): Promise<{ day: string; steps: number }[]>; // inclui hoje; dia local
```

- [ ] **Step 1:** Commit dos documentos: `docs/design/`, plano visual e este plano. Antes, abrir cada imagem e o `prototipo.html` e confirmar que não há dado pessoal.
- [ ] **Step 2:** Em `apps/mobile`: `npx expo install react-native-svg expo-font expo-build-properties expo-location expo-task-manager react-native-health-connect@^5.2.0 @maplibre/maplibre-react-native@^11.5.2`. Subir `version` para `1.2.0`.
- [ ] **Step 3:** No `app.json`: ícones, fontes e notificação como no plano visual, Task 1, Step 3; `expo-build-properties` com `android.minSdkVersion: 26`, exigido pelo Health Connect; `expo-location` com `isAndroidForegroundServiceEnabled: true` e `isAndroidBackgroundLocationEnabled: false`; plugins do Health Connect e do MapLibre; permissão `android.permission.health.READ_STEPS`, e nenhuma outra de saúde. Trocar também `rest_timer_icon.xml`.
- [ ] **Step 4:** Implementar `healthConnect.ts` com `aggregateGroupByPeriod` de `Steps`, por dia. Dias sem dado voltam com 0. Pôr em `phone-setup.tsx` um botão provisório "Conectar passos", que mostra os últimos 7 dias; ele sai na Task 4.
- [ ] **Step 5:** Ler no código instalado do `expo-location` se `startLocationUpdatesAsync` com `foregroundService` dispensa `ACCESS_BACKGROUND_LOCATION`. Se não dispensar, usar a sessão de `expo-location/next`. Anotar a escolha na Task 6.
- [ ] **Step 6:** `pnpm test`, `pnpm typecheck`, `check:bundle`, `npx expo-doctor`, depois `pnpm --filter mobile build:dev` e `adb install -r`. Expected: `BUILD SUCCESSFUL`, app abre.
- [ ] **Step 7 (usuário):** tocar em "Conectar passos", permitir e comparar com o Health Connect. Expected: total de hoje e de ontem iguais. **Se falhar, parar.**
- [ ] **Step 8:** Commit `build(mobile): start 1.2.0 with maps, location and health connect`.

### Task 2: Remover o sinal de alerta e o 192

**Files:** Delete: `src/safety/{Emergency,WarningSignButton}.tsx`, `src/safety/attempt.ts` · Modify: `src/safety/{PainForm,StopOptions}.tsx`, `src/app/{index,workout,rope}.tsx`, `src/db/repositories.ts`, `packages/core/src/session.ts` · Test: `test/review-fixes.test.ts`

**Interfaces:** Produces: `StopReason = "time" | "tired" | "pain"`; `PainForm` sem `onWarningSign`.

- [ ] **Step 1:** Remover o teste "a warning sign is recorded even with no sets done" e os imports. Acrescentar: parar um treino sem séries não deixa sessão aberta (`findOpenSession(db)` é `null`).
- [ ] **Step 2:** Remover o tipo, as funções `saveWarningSign` e `hasWarningSign`, os componentes e os estados `emergency` e `warning`. "Sinto dor", o alerta de nível 4 ou mais e "Parar" continuam.
- [ ] **Step 3:** Run: `grep -rniE "warning.?sign|emergency|attempt\(|SAMU|192" apps/mobile/src apps/mobile/test packages/core/src`. Expected: vazio. `pnpm test` e `pnpm typecheck`: PASS.
- [ ] **Step 4:** Commit `feat(mobile): remove the warning sign flow`.

### Task 3: Semana, metas, passos e medidas nos dados

**Files:** Create: `packages/core/src/week.ts`, `packages/core/test/week.test.ts`, `apps/mobile/src/db/routine.ts`, `apps/mobile/test/routine.test.ts` · Modify: `packages/core/src/{index,schedule}.ts`, `apps/mobile/src/db/{schema,repositories,export}.ts`, testes existentes. Seguir a pasta de testes que `packages/core` já usa, se for outra

**Interfaces:** Produces:

```ts
// core/week.ts
weekDays(day: string): string[];                                   // 7 dias, de segunda a domingo
suggestRest(trainedDays: readonly string[], today: string): boolean;
// db/routine.ts
type Goals = { workoutsPerWeek: number; stepsPerDay: number };
DEFAULT_GOALS: Goals;                                              // { workoutsPerWeek: 4, stepsPerDay: 8000 }
getGoals(db: Db): Goals;
saveGoals(db: Db, g: Goals, newId: () => string, now: number): void; // limita às faixas
trainedDays(db: Db, from: string, to: string): string[];           // distintos, em ordem; mesmo critério de finishedWorkoutOn
saveDailySteps(db: Db, days: { day: string; steps: number }[], newId: () => string, now: number): void;
stepsOn(db: Db, day: string): number | null;
```

`Measurement` troca `armCm` e `thighCm` por `armRightCm`, `armLeftCm`, `forearmRightCm`, `forearmLeftCm`, `thighRightCm`, `thighLeftCm`, todos `number | null`.

- [ ] **Step 1: Testes que falham**

```ts
test("the week runs from Monday to Sunday, across the year", () => {
  const week = ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"];
  expect(weekDays("2026-12-28")).toEqual(week);
  expect(weekDays("2027-01-03")).toEqual(week);
});
test("suggests rest only after two days in a row, and not after training today", () => {
  expect(suggestRest(["2026-12-28", "2026-12-29"], "2026-12-30")).toBe(true);
  expect(suggestRest(["2026-12-29"], "2026-12-30")).toBe(false);
  expect(suggestRest(["2026-12-27", "2026-12-28"], "2026-12-30")).toBe(false);
  expect(suggestRest(["2026-12-28", "2026-12-29", "2026-12-30"], "2026-12-30")).toBe(false);
});
test("goals have defaults, are saved once per key and stay in range", () => {
  expect(getGoals(db)).toEqual({ workoutsPerWeek: 4, stepsPerDay: 8000 });
  saveGoals(db, { workoutsPerWeek: 9, stepsPerDay: 500 }, newId, 1);
  saveGoals(db, { workoutsPerWeek: 0, stepsPerDay: 99000 }, newId, 2);
  expect(getGoals(db)).toEqual({ workoutsPerWeek: 1, stepsPerDay: 30000 });
  expect(db.all("SELECT 1 FROM setting", [])).toHaveLength(2);
});
test("a new reading replaces the steps of the day", () => {
  expect(stepsOn(db, "2026-12-29")).toBeNull();
  saveDailySteps(db, [{ day: "2026-12-29", steps: 100 }], newId, 1);
  saveDailySteps(db, [{ day: "2026-12-29", steps: 250 }], newId, 2);
  expect(stepsOn(db, "2026-12-29")).toBe(250);
});
```

  Mais três: `trainedDays` com dois treinos no mesmo dia devolve o dia uma vez, e um treino sem séries não conta; um banco parado na versão 1, com um treino e uma medida com `arm_cm = 30`, mantém ambos após `migrate`; medida com os seis campos novos vai e volta igual.
- [ ] **Step 2:** `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Migração 2, sem editar a 1: tabelas `setting (key UNIQUE, value INTEGER)` e `daily_steps (day UNIQUE, steps INTEGER)`, com `id`, `updated_at` e `deleted_at`; seis colunas `REAL` em `measurement`, como `arm_right_cm`. `arm_cm` e `thigh_cm` ficam sem uso. As tabelas da Task 5 entram **nesta mesma migração**:

```sql
ALTER TABLE cardio_log ADD COLUMN started_at INTEGER;
ALTER TABLE cardio_log ADD COLUMN ended_at INTEGER;
ALTER TABLE cardio_log ADD COLUMN distance_m REAL;
CREATE TABLE walk_segment (
  id TEXT PRIMARY KEY NOT NULL, cardio_id TEXT NOT NULL REFERENCES cardio_log (id),
  started_at INTEGER NOT NULL, last_seen_at INTEGER NOT NULL, ended_at INTEGER,
  updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE TABLE walk_point (
  id TEXT PRIMARY KEY NOT NULL, segment_id TEXT NOT NULL REFERENCES walk_segment (id),
  at INTEGER NOT NULL, lat REAL NOT NULL, lng REAL NOT NULL, accuracy REAL,
  updated_at INTEGER NOT NULL, deleted_at INTEGER);
CREATE INDEX walk_point_segment ON walk_point (segment_id, at);
```

- [ ] **Step 4:** Implementar. Remover `dayPlan` e `DayPlan`; `daysBetween` fica. A tela Hoje deixa de usar `plan` com o mínimo para compilar, pois é refeita na Task 4. `exportData` inclui as quatro tabelas novas.
- [ ] **Step 5:** `pnpm test`, `pnpm typecheck`. Expected: PASS. Commit `feat: weekly goal, daily steps and both-side measurements in the data`.

### Task 4: Tema, abas, Hoje e metas

**Files:** Create: `apps/mobile/theme.js`, `src/ui/{Symbol,Stepper}.tsx`, `src/app/(tabs)/_layout.tsx`, `src/today/{WeekStrip,StrengthCard,StepsCard}.tsx`, `src/today/strengthState.ts`, `src/steps/useSteps.ts`, `test/strengthState.test.ts` · Move: telas para `(tabs)/`, como no plano visual · Modify: `tailwind.config.js`, `src/ui/Button.tsx`, `src/app/_layout.tsx`, `src/cardio/*`, `CLAUDE.md`

**Interfaces:** Consumes: Tasks 1 e 3. Produces:

```ts
strengthState(i: { open: Session | null; next: WorkoutKey; doneToday: boolean; suggestRest: boolean }):
  { title: string; text: string; button: string };
useSteps(day: string): { status: StepsStatus | "loading"; steps: number | null; connect(): void };
<Stepper value unit onMinus onPlus minusLabel plusLabel />
```

- [ ] **Step 1:** Plano visual, Task 1, Steps 2, 5, 6 e 7.
- [ ] **Step 2: Teste que falha** para `strengthState`:

| Situação | title | text | button |
|---|---|---|---|
| Em andamento | `Treino A em andamento` | `3 de 12 séries feitas` | `Continuar treino` |
| Feito hoje | `Treino de hoje feito` | `O próximo é o treino B.` | `Treinar de novo` |
| Dois dias seguidos | `Que tal descansar hoje?` | `Você treinou ontem e anteontem. O próximo é o treino B.` | `Começar treino` |
| Normal | `Treino B` | `Corpo todo, 6 exercícios, uns 35 min` | `Começar treino` |

- [ ] **Step 3:** Implementar até passar. O botão é sempre `primary`, exceto em "Feito hoje", que é `secondary`.
- [ ] **Step 4:** Abas: plano visual, Task 2, Steps 1 e 2.
- [ ] **Step 5:** Hoje na ordem da seção 8 da spec. `WeekStrip`: hoje em `plate`, dia treinado com check em `chalk`, e "Treinos da semana: 1 de 4". `CardioCard` perde as duas vagas e os 30 min; lista as caminhadas feitas e oferece "Iniciar caminhada" (`secondary`, ligado na Task 6) e "Registrar à mão". `MinutesEditor` abre vazio e só salva com 1 min ou mais. Corda sempre disponível; com dor recente, o texto é "Você sentiu dor na perna ou no pé nos últimos 7 dias. Vá com calma."
- [ ] **Step 6:** `useSteps` mostra primeiro o valor do banco; com permissão, lê 30 dias, grava e atualiza, ao ganhar foco e ao voltar para o app. Erro de leitura mantém o valor do banco. Estados de `StepsCard`: "Conectar passos"; "Sem passos hoje no Health Connect"; "5.200 de 8.000 passos" com barra limitada a 100%. Com `unavailable`, o cartão some. Nunca abre o diálogo sozinho.
- [ ] **Step 7:** Ajustes conforme `11-ajustes.png`, com "Metas" no topo em dois `Stepper`, salvando a cada toque. Manter tudo que o plano visual manda manter na Task 6, Step 5. Tirar o botão provisório de passos.
- [ ] **Step 8:** `pnpm test`, `pnpm typecheck`, `check:bundle`. Conferir no Kaizen Dev, pelo Metro, Hoje e Ajustes contra as imagens, inclusive com a permissão de passos negada. Commit `feat(mobile): new home with weekly goal and steps`.

### Task 5: Regras e dados da caminhada

**Files:** Create: `packages/core/src/walk.ts` e seu teste, `apps/mobile/src/db/walks.ts`, `apps/mobile/test/walks.test.ts` · Modify: `packages/core/src/index.ts`, `src/db/repositories.ts`

**Interfaces:** Produces:

```ts
// core/walk.ts
type Fix = { at: number; lat: number; lng: number; accuracy: number | null };
type Segment = { id: string; startedAt: number; lastSeenAt: number; endedAt: number | null };
walkDistance(segments: readonly (readonly Fix[])[]): number;        // metros; nunca liga dois trechos
walkSeconds(segments: readonly Segment[], now: number): number;     // trecho aberto conta até now
formatDistance(meters: number): string;                             // "350 m", "2,4 km"
formatPace(meters: number, seconds: number): string | null;         // "12:30 /km"; null abaixo de 50 m
// db/walks.ts
type Walk = { id: string; day: string; startedAt: number; endedAt: number | null; segments: Segment[] };
startWalk(db, i: { id: string; segmentId: string; day: string; now: number }): Walk;
openWalk(db): Walk | null;
addFixes(db, segmentId: string, fixes: Fix[], newId: () => string, now: number): void; // atualiza last_seen_at
touchWalk(db, now: number): void;                                   // marca last_seen_at do trecho aberto
pauseWalk(db, id: string, at: number, now: number): void;
resumeWalk(db, id: string, segmentId: string, now: number): void;
finishWalk(db, id: string, now: number): void;                      // grava minutes, distance_m, ended_at
recoverWalk(db, now: number): Walk | null;                          // só quando o processo é novo
walkRoute(db, id: string): Fix[][];                                 // um array por trecho
deleteWalk(db, id: string, now: number): void;
```

`Cardio` ganha `distanceM: number | null` e `source: "manual" | "gps"`. `cardioByDay` ignora caminhada com `started_at` e sem `ended_at`.

- [ ] **Step 1: Testes que falham** (0,001 grau de latitude perto de 0 equivale a cerca de 111 m)

```ts
const fix = (s: number, lat: number, accuracy = 10): Fix => ({ at: s * 1000, lat, lng: 0, accuracy });
test("adds up a straight walk", () => {
  expect(walkDistance([[fix(0, 0), fix(80, 0.001), fix(160, 0.002)]])).toBeCloseTo(222, 0);
});
test("standing still, bad accuracy and jumps add nothing", () => {
  expect(walkDistance([[fix(0, 0), fix(5, 0.00002), fix(10, 0), fix(15, 0.00003)]])).toBe(0);
  expect(walkDistance([[fix(0, 0), fix(80, 0.001, 80)]])).toBe(0);
  expect(walkDistance([[fix(0, 0), fix(5, 0.003)]])).toBe(0);
});
test("a pause is a gap in distance and time", () => {
  expect(walkDistance([[fix(0, 0)], [fix(600, 0.01)]])).toBe(0);
  const seg = (id: string, startedAt: number, endedAt: number | null) => ({ id, startedAt, lastSeenAt: startedAt, endedAt });
  expect(walkSeconds([seg("a", 0, 60_000), seg("b", 120_000, null)], 150_000)).toBe(90);
});
test("formats", () => {
  expect(formatDistance(349.6)).toBe("350 m");
  expect(formatDistance(2440)).toBe("2,4 km");
  expect(formatPace(2000, 1500)).toBe("12:30 /km");
  expect(formatPace(20, 60)).toBeNull();
});
```

  No banco, um teste por linha:
  - iniciar com outra aberta devolve a aberta, sem criar;
  - último ponto aos 20 min, `recoverWalk` 3 h depois: trecho fechado aos 20 min, caminhada ainda aberta e pausada; terminar grava `minutes` 20 e `ended_at` no último registro;
  - `recoverWalk` após 12 h sem atividade: encerra no último registro e devolve `null`;
  - `recoverWalk` com último registro há menos de 60 s: o trecho continua aberto;
  - caminhada iniciada às 23:50 e terminada às 0:20 aparece no dia em que começou;
  - caminhada só com cronômetro termina com `distance_m` nulo;
  - `deleteWalk` apaga fisicamente pontos e trechos e marca `deleted_at` em `cardio_log`;
  - `addFixes` em trecho já encerrado não grava nada.
- [ ] **Step 2:** `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implementar. `walkDistance`: em cada trecho, descartar precisão acima de 30 m; comparar com o último ponto aceito; ignorar movimento abaixo de 8 m, mantendo a referência, e velocidade acima de 4 m/s. `minutes` arredonda e vale no mínimo 1. Limites em constantes no topo.
- [ ] **Step 4:** `pnpm test`, `pnpm typecheck`. Expected: PASS. Commit `feat: walk rules and storage`.

### Task 6: Tela de caminhada, GPS e mapa

**Files:** Create: `src/walk/{locationTask,tracker}.ts`, `src/walk/useWalk.ts`, `src/walk/RouteMap.tsx`, `src/app/walk.tsx`, `src/app/walk-summary.tsx` · Modify: `src/app/_layout.tsx`, `src/cardio/CardioCard.tsx`, `src/db/ExportButton.tsx`

**Interfaces:** Consumes: Task 5. Produces:

```ts
// tracker.ts
startTracking(): Promise<"gps" | "timer">;   // "timer" sem permissão ou com o GPS desligado
stopTracking(): Promise<void>;
// useWalk.ts
useWalk(): { walk: Walk | null; mode: "gps" | "timer"; paused: boolean; seconds: number; meters: number;
  route: Fix[][]; start(): void; pause(): void; resume(): void; finish(): string };
<RouteMap route={Fix[][]} follow={boolean} />
```

- [ ] **Step 1:** `locationTask.ts` define a tarefa no topo do módulo e é importado em `src/app/_layout.tsx`. Cada entrega chama `addFixes` no trecho aberto. Se o processo é novo, chama `recoverWalk` antes; se a caminhada voltou pausada, descarta os pontos e para o GPS. "Processo novo" é uma variável do módulo que começa falsa e vira verdadeira em `start`, `resume` ou na primeira recuperação.
- [ ] **Step 2:** `tracker.ts`: pede localização em uso e notificações; precisão alta, 3 s e 5 m; notificação "Caminhada em andamento", "Toque para voltar ao Kaizen". Negada, segue como cronômetro. Pausar e terminar param o serviço.
- [ ] **Step 3:** `useWalk` recalcula a cada segundo pelos horários e relê o banco ao voltar para o app. Chama `touchWalk` a cada 15 s com a tela ativa e ao ir para segundo plano.
- [ ] **Step 4:** `walk.tsx`: tempo grande em `font-display`, distância e ritmo; mapa no meio; "Terminar" em `plate` e "Pausar" ou "Continuar" em `control`. No modo cronômetro, no lugar do mapa: "Sem GPS: contando só o tempo", com "Permitir localização" quando couber. O botão voltar do sistema só sai da tela; a caminhada segue. Usar `usePressGuard` entre Pausar e Continuar.
- [ ] **Step 5:** `RouteMap`: estilo `https://tiles.openfreemap.org/styles/dark`, linha `chalk`, ponto atual `plate`, atribuição visível, um traço por trecho. Se o estilo não carregar, usar um local só com fundo `card` e a mesma linha. Sem pontos, não monta o mapa.
- [ ] **Step 6:** `walk-summary.tsx`, por `id`: mapa enquadrado no trajeto, tempo, distância, ritmo, corrigir minutos e apagar com confirmação. Em Hoje, a caminhada mostra `32 min · 2,4 km`; com uma aberta, o botão vira "Voltar à caminhada".
- [ ] **Step 7:** `ExportButton` avisa antes de compartilhar, se houver trajeto: "O arquivo inclui os trajetos das caminhadas, que mostram onde você mora."
- [ ] **Step 8:** `pnpm test`, `pnpm typecheck`, `check:bundle`. No Kaizen Dev: iniciar, apagar a tela por 2 min, voltar, pausar, continuar; `adb shell am force-stop app.kaizen.dev`, reabrir e ver a caminhada pausada, sem o intervalo. Repetir em modo avião. Expected: sem erro no `adb logcat -s ReactNativeJS AndroidRuntime`. Commit `feat(mobile): walks with gps and map`.

### Task 7: Medidas

**Files:** Como na Task 6 do plano visual, sem Ajustes · Test: `test/chart.test.ts`

- [ ] **Step 1:** Plano visual, Task 6, Steps 1 a 4, com `Measurement` da Task 3.
- [ ] **Step 2:** No formulário, depois de Quadril e Peito, três linhas com direito à esquerda da tela: "Braço direito" e "Braço esquerdo", "Antebraço direito" e "Antebraço esquerdo", "Coxa direita" e "Coxa esquerda". O título vira "Opcionais". Dicas: braço, "No meio do braço, relaxado"; antebraço, "Na parte mais larga"; coxa, "No meio da coxa".
- [ ] **Step 3:** A aba Medidas mostra cada lado como linha própria, só quando houver dado.
- [ ] **Step 4:** `pnpm test`, `pnpm typecheck`, `check:bundle`. Conferir com `09-medidas.png` e `10-registrar.png`. Commit `feat(mobile): measurements for both sides`.

### Task 8: Treino, descanso, corda, dor e parar

- [ ] **Step 1:** Plano visual, Task 3 inteira, com seus testes. Commit próprio.
- [ ] **Step 2:** Plano visual, Task 4 inteira, usando o `Stepper` da Task 4 daqui. Commit próprio.
- [ ] **Step 3:** Plano visual, Task 5, Steps 1 a 3, **sem** `WarningSignButton`. O Step 4, `Emergency`, não existe mais. Commit próprio.
- [ ] **Step 4:** Conferir cada tela com as imagens 02 a 07 no Kaizen Dev e fazer um treino de teste até o fim.

### Task 9: Conferência no celular

**Files:** Create: `docs/teste-rotina.md` · Modify: `docs/design/DESIGN.md`, `docs/teste-incremento-1.md`, `docs/teste-cronometro.md`

- [ ] **Step 1:** Plano visual, Task 7, Steps 1 e 2. Tirar do `DESIGN.md` o que fala de sinal de alerta, "Pare agora" e caminhadas pendentes; `alert` fica só se ainda houver uso.
- [ ] **Step 2:** `pnpm test`, `pnpm typecheck`, `check:bundle`, `npx expo-doctor` e um `build:dev` limpo. Expected: tudo passa.
- [ ] **Step 3:** `docs/teste-rotina.md`, curto, com os cinco critérios da seção 11 da spec, o cronômetro de descanso com a tela apagada e a fonte do sistema no máximo.
- [ ] **Step 4 (usuário):** fazer o roteiro, com uma caminhada real de 15 min ou mais. Corrigir o que falhar.
- [ ] **Step 5:** Commit, push da branch e PR para a `main`, sem merge e **sem build na nuvem**. O usuário decide os dois.
