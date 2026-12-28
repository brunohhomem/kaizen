# Kaizen

App Android de uso pessoal para treinar em casa: diz o que fazer hoje, registra séries, corda, caminhadas e medidas, e conta o descanso na notificação. Funciona sem internet.

## Estrutura

- `packages/core`: regras de treino em TypeScript puro.
- `apps/mobile`: app Expo, com SQLite e um módulo Kotlin para o cronômetro (`modules/rest-timer`).
- `docs/superpowers`: spec e planos.

## Rodar

Requer Node 22.13 ou mais novo e pnpm 12.

```sh
pnpm install
pnpm test
pnpm typecheck
pnpm --filter mobile start   # Metro, para o build development instalado no celular
```

O app usa código nativo, então não abre no Expo Go.

## Gerar o APK

O build roda na nuvem do Expo. Em `apps/mobile`:

```sh
pnpm check:bundle            # empacota como na nuvem; rode antes de gastar um build
npx eas-cli build -p android --profile preview       # app independente
npx eas-cli build -p android --profile development   # conecta ao Metro
```

Os dois usam o mesmo pacote: instalar um substitui o outro e mantém os dados.

## Testar no celular

1. [Cronômetro](docs/teste-cronometro.md)
2. [Incremento 1](docs/teste-incremento-1.md)
