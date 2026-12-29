# Kaizen

App Android pessoal de treino em casa. Spec e planos em `docs/superpowers/`.

## Comandos

- `pnpm test` e `pnpm typecheck` na raiz rodam todos os pacotes.
- `pnpm --filter mobile build:dev`: compila o "Kaizen Dev" neste computador (Java 17 e SDK do Android), sem gastar build. É um app separado; instale com `adb install -r`. Teste nele antes de pedir um build na nuvem.
- `pnpm --filter mobile start`: Metro para o "Kaizen Dev" no celular. Por USB, rode antes `adb reverse tcp:8081 tcp:8081`.
- `npx expo install <pacote>` em `apps/mobile`: única forma de adicionar bibliotecas do Expo.
- `pnpm --filter mobile check:bundle`: empacota como o build na nuvem. Rode antes de todo build.
- `npx expo-doctor` em `apps/mobile`: confere versões e configuração.
- `npx eas-cli build -p android --profile development|preview` em `apps/mobile`: APK na nuvem. O plano gratuito dá 15 por mês; confirme antes de gastar.
- `npx eas-cli update --channel preview --environment preview --message "<texto>"` em `apps/mobile`: envia mudanças só de JS ao app instalado, sem gastar build. O app aplica na segunda abertura.
- Nada roda sozinho no Expo: push na `main` não gera build nem update. `apps/mobile/.eas/workflows/update.yml` testa e envia o update, só quando chamado à mão. O CI das PRs está em `.github/workflows/ci.yml`.
- Mudou código nativo (`modules/`, biblioteca nativa, `app.json`)? Suba `version` no `app.json` e gere um build novo. Update só chega ao app com a mesma versão.
- `npx @expo/agent-cli docs:search <termo>` em `apps/mobile`: documentação do SDK instalado. Consulte antes de usar uma API do Expo.

## Estrutura

- `packages/core`: regras puras em TypeScript. Não importa React, Expo, banco ou rede; recebe o horário por parâmetro.
- `apps/mobile/src/app`: telas (Expo Router). Código que não é tela fica fora dessa pasta.
- `apps/mobile/android` é gerada. Não editar nem versionar; use `app.json` e módulos locais.

## Regras do projeto

- Só Android. Interface em pt-BR; código em inglês.
- Nenhuma regra de treino em componente de tela.
- Nada do incremento 1 depende de internet.
- Registrar uma série exige no máximo 3 toques, e ela vai para o SQLite no momento do toque.
- Visual: seguir `docs/design/DESIGN.md`. Cores e fontes só por tokens de `apps/mobile/theme.js`.
- IDs UUIDv7. Toda tabela tem `id`, `updated_at` (ms) e `deleted_at` (ms ou nulo).
- Dias são texto local `YYYY-MM-DD`; instantes são ms desde a época.
- `loadKg` é só o peso das anilhas, por implemento (um halter do par, a barra longa ou o kettlebell).
- O repositório é público: nunca versionar dados pessoais, exportações do app ou credenciais. Testes usam valores fictícios.
- Não instalar programas no computador sem autorização explícita do usuário. CLIs por `npx` ou `pnpm dlx`.

## Como trabalhar

- Pensar antes de codar: diga as suposições e pergunte quando algo mudar o resultado.
- Simplicidade: o mínimo de código que resolve, sem abstração para uso futuro.
- Mudança cirúrgica: mexa só no que a tarefa pede.
- Critério verificável: escreva o teste, veja falhar, implemente, veja passar.
- Incrementos pequenos, cada um com teste e commit.
