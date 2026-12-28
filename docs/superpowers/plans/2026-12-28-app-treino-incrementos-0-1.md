# App de treino, incrementos 0 e 1: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App Android instalado no celular em que o usuário faz os treinos A/B, corda, caminhadas e medidas sem internet, com contagem de descanso na notificação.

**Architecture:** Regras puras em `packages/core`. O app Expo cuida de telas e SQLite. Um módulo Kotlin pequeno entrega a contagem ao Android: a notificação conta sozinha e um alarme do sistema avisa o fim.

**Tech Stack:** pnpm workspaces, TypeScript estrito, Vitest, Expo SDK 58, Expo Router, expo-sqlite, NativeWind, Kotlin (Expo Modules API), EAS Build.

**Spec:** `docs/superpowers/specs/2026-12-28-app-treino-design.md`

## Global Constraints

- Só Android. Textos da interface em pt-BR; código em inglês.
- Nenhuma regra de treino em componente de tela. `packages/core` não importa React, Expo, banco ou rede, e recebe o horário por parâmetro.
- Nenhuma função do incremento 1 depende de internet.
- Registrar uma série exige no máximo 3 toques.
- Cada série vai para o SQLite no momento do toque.
- IDs UUIDv7. Toda tabela tem `id`, `updated_at` (ms) e `deleted_at` (ms ou nulo).
- Dias são texto local `YYYY-MM-DD`; instantes são ms desde a época.
- Não instalar programas no computador. CLIs só via `npx` ou `pnpm dlx`; build na nuvem (EAS).
- Bibliotecas do Expo entram por `npx expo install`, para respeitar as versões do SDK.
- Commits pequenos, com testes passando.
- `loadKg` significa **só as anilhas, por implemento**: em um halter do par, na barra longa ou no kettlebell. A tela diz "kg de anilhas em cada halter" ou "kg de anilhas". Os pesos das barras ainda são desconhecidos; fixar isso agora mantém o histórico válido no incremento 2.
- O repositório no GitHub é público: nunca versionar dados pessoais, exportações do app ou credenciais.
- Plano gratuito do Expo: 15 builds Android por mês. Este plano prevê 4; mudanças só de TypeScript são testadas no build `development` via Metro, sem gastar build.
- Fora deste plano: cálculo de anilhas, progressão automática, gerador, Health Connect, servidor, MCP.

## Execução sem interrupção

Seguir até o fim sem pedir confirmação. **Parar somente se:** precisar de login, credencial ou custo; precisar instalar algo no computador; o cronômetro falhar em 2 abordagens; uma regra da spec se contradizer.

**Nome:** app `Kaizen`, `android.package` = `app.kaizen`. Pode mudar até o primeiro APK ser instalado; depois disso, trocar o pacote cria outro app e deixa os dados no antigo.

**Dados pessoais:** a spec e o plano não contêm peso, altura, saúde nem servidor do usuário, e devem continuar assim. Esses dados entram pelo app e ficam no banco. Testes usam valores fictícios.

**Parada prevista na Task 1:** login no Expo (`npx eas-cli login`), feito pelo usuário. Dali em diante o restante segue sozinho.

O teste no celular (fim da Task 4) **não bloqueia** as Tasks 5 a 11: avisar o usuário, deixar o roteiro pronto e continuar. A API do módulo não muda se a implementação interna mudar.

## Review Focus

1. App encerrado no meio do treino: ao reabrir, retoma no mesmo exercício e série, sem perder nada (Task 7).
2. Toque duplo ao registrar: grava uma série só (Task 6).
3. Peso digitado com vírgula (`80,5`): vale 80.5; texto inválido não é salvo (Task 10).
4. Treino que atravessa a meia-noite: pertence ao dia em que começou (Task 6).
5. Permissão de notificação negada: o treino funciona e o descanso aparece na tela (Task 8).
6. Treino esquecido aberto e retomado outro dia: é encerrado com o que foi feito, sem misturar dois dias (Tasks 6 e 8).

## Arquivos

```
CLAUDE.md
packages/core/src/
  index.ts        reexporta tudo; único ponto de entrada
  id.ts           UUIDv7
  rest.ts         tempo de descanso
  workouts.ts     treinos A/B e fila
  schedule.ts     o que fazer em cada dia
  session.ts      estado do treino em andamento
  rope.ts         tiros de corda
  measurements.ts leitura de números e tendência
apps/mobile/
  app/            index, workout, rope, measurements, phone-setup
  src/db/         schema.ts, database.ts, repositories.ts, export.ts
  src/rest/       useRest.ts
  src/workout/    useWorkout.ts
  src/safety/     opções de parada e tela do SAMU
  modules/rest-timer/
```

---

### Task 1: Projeto

**Files:** Create: `package.json`, `pnpm-workspace.yaml`, `CLAUDE.md`, `packages/core/{package.json,tsconfig.json}`, `packages/core/src/{index,id}.ts`, `apps/mobile/*`, `apps/mobile/eas.json` · Test: `packages/core/test/id.test.ts`

**Interfaces:** Produces: pacote `@kaizen/core`, com `exports` apontando para `./src/index.ts` (TypeScript direto, sem etapa de build) e consumido por `workspace:*`; `uuidv7(now: number, random: Uint8Array): string` (`random` tem 10 bytes; o app os obtém de `expo-crypto`); comandos `pnpm test` e `pnpm typecheck` na raiz.

- [ ] **Step 1:** Criar o workspace com `apps/*` e `packages/*`, e o app com `pnpm dlx create-expo-app@latest apps/mobile --template default@sdk-58`. Remover telas de exemplo.
- [ ] **Step 2:** Configurar `app.json`: nome `Kaizen`, `android.package` = `app.kaizen`, só plataforma Android.
- [ ] **Step 3:** Instalar `expo-dev-client`, `expo-sqlite`, `expo-keep-awake`, `expo-haptics`, `expo-notifications`, `expo-sharing`, `expo-file-system`, `expo-crypto`. Configurar NativeWind 4.2.x com Tailwind 3: não há confirmação oficial de que essa versão funcione no SDK 58, e a 5.0 ainda é candidata (rc), então não usá-la. Se a 4.2.x falhar no Step 8, usar `StyleSheet` e registrar isso no `CLAUDE.md`; não rebaixar o SDK.
- [ ] **Step 4:** Criar `eas.json` com dois perfis, ambos `distribution: internal` e APK: `development` (`developmentClient: true`) e `preview` (independente, funciona sem o computador ligado). Fixar `node` 22.24.0 e `pnpm` 12.14.0 nos perfis, e `packageManager` no `package.json` da raiz.
- [ ] **Step 5:** Escrever `CLAUDE.md`, com no máximo 60 linhas: as Global Constraints, os comandos e as regras "pensar antes, simplicidade, mudança cirúrgica, critério verificável, incrementos pequenos com teste e commit".
- [ ] **Step 6:** Escrever o teste de `uuidv7`, ver falhar e implementar:

```ts
test("uuidv7 carries version, variant and time order", () => {
  const r = new Uint8Array(10);
  expect(uuidv7(1, r)).toBe("00000000-0001-7000-8000-000000000000");
  expect(uuidv7(1_000, r) < uuidv7(2_000, r)).toBe(true);
});
```

- [ ] **Step 7:** Mostrar um texto estilizado e o resultado de uma função de `@kaizen/core` na tela inicial. Rodar `pnpm test`, `pnpm typecheck` e, em `apps/mobile`, `npx expo-doctor`. Expected: sem erros. Commit `chore: create workspace and expo app`.
- [ ] **Step 8: Build de fumaça.** O usuário faz o login no Expo. Rodar `npx eas-cli init` e `npx eas-cli build -p android --profile preview`. Expected: o APK abre no celular e mostra o texto estilizado. Isso valida monorepo, pnpm, estilos e assinatura antes de existir código Kotlin. Commit da configuração gerada. Enquanto o usuário não instala, seguir para a Task 2.

### Task 2: Regras do descanso

**Files:** Create: `packages/core/src/rest.ts` · Test: `packages/core/test/rest.test.ts`

**Interfaces:** Produces:
`remainingSeconds(endsAt: number, now: number): number`
`adjustRest(endsAt: number, deltaSeconds: number, now: number): number`

- [ ] **Step 1: Teste que falha**

```ts
test("rounds up and never goes negative", () => {
  expect(remainingSeconds(90_000, 0)).toBe(90);
  expect(remainingSeconds(90_000, 89_100)).toBe(1);
  expect(remainingSeconds(90_000, 95_000)).toBe(0);
});
test("adjust never ends before now", () => {
  expect(adjustRest(60_000, 15, 0)).toBe(75_000);
  expect(adjustRest(10_000, -15, 0)).toBe(0);
});
```

- [ ] **Step 2:** `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implementar as duas funções.
- [ ] **Step 4:** `pnpm test`. Expected: PASS.
- [ ] **Step 5:** Commit `feat(core): rest time calculation`.

### Task 3: Módulo Kotlin do cronômetro

**Files:** Create: `apps/mobile/modules/rest-timer/` com `index.ts`, `expo-module.config.json`, `RestTimerModule.kt`, `RestFinishedReceiver.kt` e `AndroidManifest.xml`

**Interfaces:** Produces:

```ts
start(input: { endsAt: number; title: string; body: string }): void
cancel(): void
canScheduleExact(): boolean
```

- [ ] **Step 1:** Gerar o módulo local com `pnpm dlx create-expo-module@latest --local` e manter apenas Android.
- [ ] **Step 2:** Declarar no manifest `POST_NOTIFICATIONS`, `USE_EXACT_ALARM`, `VIBRATE` e o receiver com `exported="false"`.
- [ ] **Step 3:** Criar os canais `rest-running` (importância LOW, sem som) e `rest-done` (HIGH, com som e vibração).
- [ ] **Step 4:** Implementar `start`. A notificação usa ID fixo 1001, para que uma nova substitua a anterior:

```kotlin
NotificationCompat.Builder(context, "rest-running")
  .setWhen(endsAt)
  .setShowWhen(true)
  .setUsesChronometer(true)
  .setChronometerCountDown(true)
  .setOngoing(true)
  .setOnlyAlertOnce(true)
```

  O alarme usa `AlarmManager.setAlarmClock`, e não `setExactAndAllowWhileIdle`, porque o segundo tem frequência limitada em modo Doze. O `PendingIntent` do receiver usa `FLAG_UPDATE_CURRENT or FLAG_IMMUTABLE` e código fixo 1001. Tocar na notificação abre o app.
- [ ] **Step 5:** Implementar o receiver: cancela a 1001 e publica a 1002 em `rest-done`, com o título "Descanso acabou" e o `body` recebido.
- [ ] **Step 6:** Implementar `cancel` (remove 1001, 1002 e o alarme). `start` com `endsAt` no passado se comporta como `cancel`. Sem permissão de notificação, `start` não lança erro.
- [ ] **Step 7:** Rodar `npx expo prebuild --platform android --clean`. Expected: termina sem erro e o manifest gerado contém o receiver. Não versionar `android/`. O prebuild **não compila Kotlin**, e o computador não tem Java nem Android SDK.
- [ ] **Step 8:** Commit `feat(mobile): native rest timer module`.
- [ ] **Step 9:** Compilar na nuvem: `npx eas-cli build -p android --profile development`. Expected: build conclui. Esta é a primeira compilação real do módulo; corrigir erros aqui, antes da Task 4. O APK resultante serve para testar as telas das próximas tasks.

### Task 4: Preparar o celular e validar (fim do incremento 0)

**Files:** Create: `apps/mobile/app/phone-setup.tsx`, `apps/mobile/src/rest/useRest.ts`, `docs/teste-cronometro.md`

**Interfaces:** Consumes: Tasks 2 e 3. Produces:
`useRest(): { remaining: number; isResting: boolean; start(seconds: number, nextLabel: string): void; adjust(deltaSeconds: number): void; skip(): void }`

- [ ] **Step 1:** Implementar `useRest`. O valor na tela vem sempre de `remainingSeconds(endsAt, Date.now())` e é recalculado quando o app volta ao primeiro plano. `adjust` chama `start` do módulo com o novo `endsAt`.
- [ ] **Step 2:** Criar a tela "Preparar o celular": pedido de permissão de notificação, passo a passo do HyperOS (início automático ligado; bateria "sem restrições"), botão que abre as configurações do app e botões de teste de 20, 60, 90 e 180 s.
- [ ] **Step 3:** Escrever `docs/teste-cronometro.md` com uma tabela para o usuário preencher: 10 descansos com a tela apagada (60, 90 e 180 s), atraso de cada um, e 3 repetições com o app removido dos recentes. **Aceite:** atraso de até 2 s em 10 de 10 com a tela apagada.
- [ ] **Step 4:** Rodar `pnpm typecheck` e `pnpm test`. Expected: PASS. Commit `feat(mobile): phone setup and timer test screen`.
- [ ] **Step 5:** Gerar o build: `npx eas-cli build -p android --profile preview`. Se pedir login, avisar o usuário. Enviar o link com o roteiro e **continuar na Task 5**. Os dois perfis usam o mesmo pacote, então o `preview` substitui o `development` no celular. Depois do aceite, reinstalar o APK `development` da Task 3 pelo link antigo, sem gastar build.
- [ ] **Step 6 (se o aceite falhar):** trocar o interior do módulo por serviço em primeiro plano, mantendo a API. Se falhar de novo, manter a tela acesa durante o descanso e registrar a limitação.

### Task 5: Treinos, fila e agenda

**Files:** Create: `packages/core/src/workouts.ts`, `packages/core/src/schedule.ts` · Test: `packages/core/test/{workouts,schedule}.test.ts`

**Interfaces:** Produces:

```ts
type WorkoutKey = "A" | "B";
type ExerciseTemplate = {
  slug: string; name: string; sets: number; restSeconds: number;
  target: { kind: "reps"; min: number; max: number } | { kind: "seconds"; min: number; max: number };
  usesLoad: boolean; perSide: boolean; cue: string;
};
const WORKOUTS: Record<WorkoutKey, ExerciseTemplate[]>;
nextWorkout(lastFinished: WorkoutKey | null): WorkoutKey;
type DayPlan = { strength: boolean; rope: boolean; walks: number };
dayPlan(day: string): DayPlan;
```

- [ ] **Step 1: Teste que falha**

```ts
test("queue alternates and starts at A", () => {
  expect(nextWorkout(null)).toBe("A");
  expect(nextWorkout("A")).toBe("B");
  expect(nextWorkout("B")).toBe("A");
});
test("every exercise has 2 sets and 90s rest", () => {
  for (const e of [...WORKOUTS.A, ...WORKOUTS.B]) {
    expect(e.sets).toBe(2);
    expect(e.restSeconds).toBe(90);
  }
  expect(WORKOUTS.A).toHaveLength(6);
  expect(WORKOUTS.B).toHaveLength(6);
});
test("weekly plan", () => {
  expect(dayPlan("2026-12-28")).toEqual({ strength: true, rope: false, walks: 2 });  // seg
  expect(dayPlan("2026-12-29")).toEqual({ strength: false, rope: true, walks: 2 });  // ter
  expect(dayPlan("2027-01-02")).toEqual({ strength: false, rope: true, walks: 2 });  // sáb
  expect(dayPlan("2027-01-03")).toEqual({ strength: false, rope: false, walks: 1 }); // dom
});
```

- [ ] **Step 2:** `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implementar. Exercícios na ordem da seção 8 da spec. Faixa 8 a 15 reps; prancha e barra usam 15 a 45 s. `perSide: true` para afundo e remada com 1 halter. `usesLoad: false` para TRX, flexão, ponte, prancha e barra. `cue` é uma frase curta de execução em pt-BR. O dia da semana sai do texto, sem depender do fuso do aparelho.
- [ ] **Step 4:** `pnpm test`. Expected: PASS. Commit `feat(core): workouts A/B and weekly plan`.

### Task 6: Estado do treino

**Files:** Create: `packages/core/src/session.ts` · Test: `packages/core/test/session.test.ts`

**Interfaces:** Consumes: `WORKOUTS`. Produces:

```ts
type Effort = "0-1" | "2-3" | "4+";          // quantas ainda sobravam
type StopReason = "time" | "tired" | "pain" | "warning-sign";
type SetEntry = { id: string; exerciseIndex: number; setIndex: number; amount: number; loadKg: number | null; effort: Effort; loggedAt: number };
type Session = { id: string; workout: WorkoutKey; day: string; startedAt: number; sets: SetEntry[]; skipped: number[]; finishedAt: number | null; stopReason: StopReason | null };
startSession(input: { id: string; workout: WorkoutKey; day: string; now: number }): Session;
currentStep(s: Session): { exerciseIndex: number; setIndex: number } | null;   // null = tudo feito
logSet(s: Session, entry: SetEntry): Session;
skipExercise(s: Session, exerciseIndex: number): Session;
finish(s: Session, now: number, stopReason?: StopReason): Session;
isStale(s: Session, now: number): boolean;      // aberta e sem atividade há 12 h ou mais
type PainRegion = "foot" | "ankle" | "shin" | "calf" | "knee" | "hip" | "back" | "shoulder" | "elbow" | "wrist" | "neck" | "other";
```

- [ ] **Step 1: Teste que falha**

```ts
const s0 = startSession({ id: "s", workout: "A", day: "2026-12-28", now: 0 });
const set = (exerciseIndex: number, setIndex: number, id = `${exerciseIndex}-${setIndex}`): SetEntry =>
  ({ id, exerciseIndex, setIndex, amount: 10, loadKg: null, effort: "2-3", loggedAt: 1 });

test("advances set, then exercise", () => {
  const s1 = logSet(s0, set(0, 0));
  expect(currentStep(s1)).toEqual({ exerciseIndex: 0, setIndex: 1 });
  expect(currentStep(logSet(s1, set(0, 1)))).toEqual({ exerciseIndex: 1, setIndex: 0 });
});
test("double tap logs a single set", () => {
  const s1 = logSet(logSet(s0, set(0, 0, "x")), set(0, 0, "y"));
  expect(s1.sets).toHaveLength(1);
});
test("skipping moves to the next exercise", () => {
  expect(currentStep(skipExercise(s0, 0))).toEqual({ exerciseIndex: 1, setIndex: 0 });
});
test("keeps the start day after midnight", () => {
  expect(finish(s0, 90_000_000).day).toBe("2026-12-28");
});
test("finished session accepts no more sets", () => {
  expect(logSet(finish(s0, 5, "tired"), set(0, 0)).sets).toHaveLength(0);
});
test("stale after 12 h without activity", () => {
  const h = 3_600_000;
  const active = logSet(s0, { ...set(0, 0), loggedAt: 5 * h });
  expect(isStale(s0, 12 * h)).toBe(true);
  expect(isStale(active, 12 * h)).toBe(false);   // última série às 5 h
  expect(isStale(finish(s0, 1), 12 * h)).toBe(false);
});
```

- [ ] **Step 2:** `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Implementar como funções puras. `currentStep` é derivado de `sets` e `skipped`, nunca guardado. `logSet` ignora uma entrada que não corresponda ao passo atual.
- [ ] **Step 4:** `pnpm test`. Expected: PASS. Commit `feat(core): workout session state`.

### Task 7: Banco local

**Files:** Create: `apps/mobile/src/db/{schema,database,repositories}.ts` · Test: `apps/mobile/test/repositories.test.ts`

**Interfaces:** Consumes: `Session`, `SetEntry`. Produces:

```ts
interface Db { exec(sql: string): void; run(sql: string, params: unknown[]): void; all<T>(sql: string, params: unknown[]): T[] }
migrate(db: Db): void;
saveSession(db: Db, s: Session, now: number): void;              // upsert de workout, exercícios e séries
findOpenSession(db: Db): Session | null;
lastFinishedWorkout(db: Db): WorkoutKey | null;
lastSetFor(db: Db, slug: string): { amount: number; loadKg: number | null } | null;
discardSession(db: Db, id: string, now: number): void;           // preenche deleted_at
savePain(db: Db, p: { id: string; region: PainRegion; level: number; exerciseSlug: string | null; day: string }, now: number): void;
lastPainDay(db: Db, regions: readonly PainRegion[]): string | null;   // ignora level 0
saveCardio(db: Db, c: Cardio, now: number): void;
deleteCardio(db: Db, id: string, now: number): void;             // preenche deleted_at
cardioByDay(db: Db, day: string): Cardio[];
saveMeasurement(db: Db, m: Measurement, now: number): void;
listMeasurements(db: Db): Measurement[];
type Cardio = { id: string; day: string; kind: "walk" | "rope" | "bag"; minutes: number | null; rounds: number | null; source: "manual" };
type Measurement = { id: string; day: string; weightKg: number; waistCm: number; hipCm: number | null; chestCm: number | null; armCm: number | null; thighCm: number | null };
```

- [ ] **Step 1: Testes que falham**, usando `node:sqlite` em memória por trás da interface `Db`:
  1. `resumes an open session`: salva sessão com 3 séries **e um exercício pulado**, e lê de volta igual, com o mesmo `currentStep`.
  2. `saving twice does not duplicate`: dois `saveSession` iguais resultam em 1 workout e 3 séries.
  3. `finished session is not open`: após `finish` de um treino A com séries, `findOpenSession` devolve `null` e `lastFinishedWorkout` devolve `"A"`.
  4. `prefills from last set`: `lastSetFor` devolve a série mais recente daquele exercício.
  5. `migrate is repeatable`: rodar duas vezes não falha nem apaga dados.
  6. `empty session does not move the queue`: treino A encerrado com 0 séries não conta; `lastFinishedWorkout` devolve `null`. Com 1 série ou mais, conta.
  7. `deleted rows are hidden`: após `deleteCardio` e `discardSession`, `cardioByDay` e `findOpenSession` não devolvem os registros, mas as linhas continuam na tabela.
  8. `last pain day by region`: dor no joelho dia 10 e no ombro dia 12 → `lastPainDay(db, ["knee"])` devolve o dia 10; sem registro, `null`.
- [ ] **Step 2:** `pnpm test`. Expected: FAIL.
- [ ] **Step 3:** Criar `workout`, `workout_exercise`, `set_log`, `pain_log`, `cardio_log`, `measurement`. `workout_exercise` guarda o planejado (séries, faixa, descanso) no momento do treino e a coluna `skipped`. Restrição única em `(workout_exercise_id, set_index)`. Versão do esquema em `PRAGMA user_version`. Cada `saveSession` é uma transação.
- [ ] **Step 4:** Implementar o adaptador de `expo-sqlite` em `database.ts` com a API síncrona.
- [ ] **Step 5:** `pnpm test` e `pnpm typecheck`. Expected: PASS. Commit `feat(mobile): local storage`.

### Task 8: Telas Hoje e Treino

**Files:** Create: `apps/mobile/app/index.tsx`, `apps/mobile/app/workout.tsx`, `apps/mobile/src/workout/useWorkout.ts` · Test: `apps/mobile/test/useWorkout.test.ts`

**Interfaces:** Consumes: Tasks 4 a 7.

- [ ] **Step 1: Testes que falham** da lógica de `useWorkout`, extraída numa função que recebe `Db` e um `RestPort` (`start`, `cancel`):
  1. registrar uma série salva no banco **antes** de iniciar o descanso;
  2. se `RestPort.start` lançar erro ou não houver permissão, a série continua salva e o descanso segue na tela;
  3. a última série do treino não inicia descanso;
  4. encerrar o treino chama `cancel`;
  5. ao abrir o app com sessão `isStale`: com séries, encerra com o horário da última série e motivo `time`; sem séries, chama `discardSession`;
  6. registrar a última série, ou pular o último exercício, encerra e salva a sessão assim que `currentStep` vira `null`, e `findOpenSession` devolve `null`; se todos foram pulados, chama `discardSession`.
- [ ] **Step 2:** `pnpm test`. Expected: FAIL. Implementar até PASS.
- [ ] **Step 3:** Tela Hoje, conforme `dayPlan`: treino do dia, corda, caminhadas. Se houver sessão aberta, mostrar "Continuar treino" em destaque. Treino e corda podem ser iniciados em qualquer dia.
- [ ] **Step 4:** Tela Treino, com botões de pelo menos 56 dp:

```
Remada no TRX              2 de 6
Série 1 de 2 · 8 a 15 reps
Corpo reto, puxe o peito até as mãos

      [ - ]   10 reps   [ + ]
      Carga: sem carga

Quantas ainda sobravam?
 [ 0-1 ]   [ 2-3 ]   [ 4 ou mais ]

 Pular        Sinto dor        Parar
```

  Tocar em "quantas sobravam" **registra a série**: 1 toque quando os valores já estão certos. Reps e carga vêm de `lastSetFor`; na primeira vez, o mínimo da faixa e carga vazia.
- [ ] **Step 5:** Descanso ocupa a mesma tela: tempo grande, próximo exercício, `-15s`, `+15s`, `Pular` e `Parar`, que fica visível também no descanso. Usar `expo-keep-awake` durante o treino.
- [ ] **Step 6:** "Sinto dor": região e intensidade de 0 a 10, salvas em `pain_log`; com 4 ou mais, sugerir pular o exercício. "Parar": tempo, cansaço, dor ou "dor no peito, tontura forte, desmaio ou falta de ar fora do normal".
- [ ] **Step 7:** Na última opção, encerrar o treino e mostrar em tela cheia: **"Pare agora. Procure atendimento imediato. Ligue 192 (SAMU)."**, com botão que abre o discador em 192. Sem opção de continuar. Criar as opções de parada e esta tela como componentes em `apps/mobile/src/safety/`, porque a corda usa os mesmos.
- [ ] **Step 8:** No primeiro treino, antes de começar, pedir a permissão de notificação e mostrar: "Comece leve: pare quando ainda sobrarem 3 ou 4 repetições. Confira se a barra e o TRX suportam seu peso."
- [ ] **Step 9:** `pnpm test` e `pnpm typecheck`. Expected: PASS. Commit `feat(mobile): today and workout screens`.

### Task 9: Corda e caminhada

**Files:** Create: `packages/core/src/rope.ts`, `apps/mobile/app/rope.tsx` · Modify: `apps/mobile/app/index.tsx` · Test: `packages/core/test/rope.test.ts`

**Interfaces:** Produces:

```ts
type RopeConfig = { rounds: number; workSeconds: number; restSeconds: number };
const INITIAL_ROPE: RopeConfig;
ropeAt(c: RopeConfig, elapsedSeconds: number): { phase: "work" | "rest" | "done"; round: number; remaining: number };
```

- [ ] **Step 1: Teste que falha**

```ts
test("initial dose", () => expect(INITIAL_ROPE).toEqual({ rounds: 5, workSeconds: 20, restSeconds: 40 }));
test("phases, with no rest after the last round", () => {
  expect(ropeAt(INITIAL_ROPE, 0)).toEqual({ phase: "work", round: 1, remaining: 20 });
  expect(ropeAt(INITIAL_ROPE, 20)).toEqual({ phase: "rest", round: 1, remaining: 40 });
  expect(ropeAt(INITIAL_ROPE, 60)).toEqual({ phase: "work", round: 2, remaining: 20 });
  expect(ropeAt(INITIAL_ROPE, 260)).toEqual({ phase: "done", round: 5, remaining: 0 });
});
```

- [ ] **Step 2:** `pnpm test`. Expected: FAIL. Implementar até PASS.
- [ ] **Step 3:** Tela de corda: contagem de preparo de 10 s, fase com cor e texto, vibração em cada troca, tela acesa e tempo calculado pelo horário de início. Ao terminar ou parar, salvar os tiros completos e perguntar "Sentiu dor em pé, tornozelo, canela, panturrilha ou joelho?". Se sim, pedir região e intensidade e gravar em `pain_log`. O botão "Parar" fica sempre visível e usa os componentes de `src/safety/`, incluindo a tela do SAMU.
- [ ] **Step 4:** Exportar de `rope.ts` a lista `LEG_REGIONS` (`foot`, `ankle`, `shin`, `calf`, `knee`) e consultá-la com `lastPainDay`. Se houver dor nessas regiões nos últimos 7 dias, a tela Hoje mostra caminhada ou saco no lugar da corda, explicando o motivo. A regra é a função pura `ropePaused(lastLegPainDay: string | null, today: string): boolean` em `rope.ts`, com teste: `null` → `false`; dor há 6 dias → `true`; há 7 dias → `false`.
- [ ] **Step 5:** Na tela Hoje, dois botões "Caminhada": um toque registra 30 min; tocar e segurar edita minutos ou apaga. Botão "Saco de boxe" registra minutos.
- [ ] **Step 6:** `pnpm test` e `pnpm typecheck`. Expected: PASS. Commit `feat: rope intervals and walks`.

### Task 10: Medidas

**Files:** Create: `packages/core/src/measurements.ts`, `apps/mobile/app/measurements.tsx` · Test: `packages/core/test/measurements.test.ts`

**Interfaces:** Produces:
`parseDecimal(text: string): number | null`
`trend(points: { day: string; value: number }[]): number | null` (variação da reta de tendência em 28 dias)

- [ ] **Step 1: Teste que falha**

```ts
test("accepts comma and rejects junk", () => {
  expect(parseDecimal("80,5")).toBe(80.5);
  expect(parseDecimal(" 80 ")).toBe(80);
  for (const bad of ["", "abc", "8,0,5", "-80"]) expect(parseDecimal(bad)).toBeNull();
});
test("4-week trend", () => {
  const p = [["2027-01-03", 80], ["2027-01-10", 79.5], ["2027-01-17", 79], ["2027-01-24", 78.5]]
    .map(([day, value]) => ({ day: day as string, value: value as number }));
  expect(trend(p)).toBeCloseTo(-2, 5);
  expect(trend(p.slice(0, 2))).toBeNull();
});
```

- [ ] **Step 2:** `pnpm test`. Expected: FAIL. Implementar com regressão linear sobre os últimos 28 dias a partir do ponto mais recente, com no mínimo 3 pontos. Expected: PASS.
- [ ] **Step 3:** Tela: peso e cintura obrigatórios; quadril, peito, braço e coxa opcionais, com instrução curta de onde medir. Confirmar antes de salvar peso fora de 40 a 250 kg ou cintura fora de 50 a 200 cm. Registrar de novo no mesmo dia edita o registro existente.
- [ ] **Step 4:** Destacar a tendência de 4 semanas; antes de 3 medições, mostrar "Faltam N medições para ver a tendência". Sem metas nem textos de cobrança.
- [ ] **Step 5:** Agendar lembrete local semanal com `expo-notifications`, domingo às 8h, sem duplicar ao reabrir o app.
- [ ] **Step 6:** `pnpm test` e `pnpm typecheck`. Expected: PASS. Commit `feat: weekly measurements`.

### Task 11: Exportação

**Files:** Create: `apps/mobile/src/db/export.ts` · Modify: `apps/mobile/app/phone-setup.tsx` · Test: `apps/mobile/test/export.test.ts`

**Interfaces:** Consumes: `Db`. Produces: `exportData(db: Db, now: number): { version: 1; exportedAt: number; tables: Record<string, unknown[]> }`

- [ ] **Step 1: Teste que falha:** com uma sessão, uma caminhada e uma medida, `tables` tem as 6 tabelas da Task 7 com todas as linhas, e o resultado sobrevive a `JSON.parse(JSON.stringify(...))`.
- [ ] **Step 2:** Implementar até PASS. Botão "Exportar dados" grava `kaizen-AAAA-MM-DD.json` e abre o compartilhamento. **É o único backup até o incremento 6**, então a tela avisa: "Desinstalar o app apaga seus dados."
- [ ] **Step 3:** Commit `feat(mobile): export data`.

### Task 12: Entrega

**Files:** Create: `docs/teste-incremento-1.md`, `README.md`

- [ ] **Step 1:** Rodar `pnpm test`, `pnpm typecheck` e `npx expo-doctor`. Expected: tudo passa.
- [ ] **Step 2:** Gerar o build `preview`. Atualizar por cima do anterior preserva os dados, porque a assinatura é a mesma.
- [ ] **Step 3:** Escrever o roteiro para o usuário:
  1. Modo avião, treino A inteiro.
  2. Fechar o app no meio e reabrir: continua no mesmo ponto.
  3. Descanso com a tela apagada: aviso chega.
  4. Corda, duas caminhadas e uma medida com vírgula.
  5. Exportar o JSON.
- [ ] **Step 4:** `README.md` com como rodar, testar e gerar build. Commit `docs: increment 1 test script`.
- [ ] **Step 5:** Entregar o link do APK e o roteiro. **O incremento 1 só está pronto quando o usuário concluir um treino em modo avião.** Não iniciar o incremento 2.
