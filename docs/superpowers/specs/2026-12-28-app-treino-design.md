# App de treino em casa: design

Data: 2026-12-28. Status: aprovado pelo usuário em 2026-12-28.

Marcação usada: **[U]** decidido pelo usuário; **[P]** proposta do Claude, pode ser corrigida.

## 1. Para que serve

App Android de uso pessoal que diz ao usuário o que treinar hoje, com os equipamentos que ele tem em casa, e ajusta a dificuldade conforme ele evolui. O sucesso da primeira fase é **treinar com constância por 8 semanas**, não atingir números.

### Objetivos

1. Montar treinos equilibrados a partir dos equipamentos cadastrados [U]
2. Indicar se o treino está leve ou pesado demais [U]
3. Registrar medidas corporais 1x por semana [U]
4. Registrar cardio: caminhada 2x ao dia e corda em dias alternados [U]
5. Ter uma porta para análise dos treinos por IA [U]
6. Cronômetro de descanso visível na notificação [U]

### Fora do escopo

Rede social, relógio, iOS, vários usuários, análise de vídeo, nutrição, fotos de progresso, publicação na Play Store. [P]

### O que seria um fracasso

1. Registrar uma série exigir mais de 3 toques.
2. O treino depender de internet.
3. A IA alterar o treino sem aprovação.
4. O projeto crescer e o usuário não começar a treinar.

## 2. Contexto

| Item | Valor |
|---|---|
| Dados pessoais | Não ficam neste documento. Peso e medidas são digitados no app e guardados só no banco |
| Celular | Android 15 ou superior, com HyperOS |
| Servidor | VPS própria, Docker Compose |

**Equipamentos:** barra fixa, 2 barras de halter, barra longa (usa as 2 de halter, pouco mais de 1 m), kettlebell ajustável, TRX, saco de boxe, colchonete, pneu.

**Anilhas (conforme o anúncio, confirmar):** 4x 1,25 kg, 4x 2,5 kg, 8x 3 kg = 39 kg.

**A confirmar pelo usuário, sem bloquear o início:**

1. Peso de cada barra vazia e do kettlebell vazio
2. Quantas anilhas cabem por lado, em cada barra
3. Peso máximo da barra fixa, do TRX e das fixações (precisam suportar o peso corporal com folga)
4. Peso do pneu

## 3. Abordagens consideradas

| Decisão | Opções | Escolha e motivo |
|---|---|---|
| App | PWA, Expo, Kotlin puro | **Expo** [U]. Cobre todas as funções e o usuário revisa TypeScript |
| Cronômetro | `expo-notifications`, `react-native-notify-kit`, módulo próprio | **Módulo próprio em Kotlin** [P]. O primeiro não expõe contagem regressiva; o segundo expõe, mas é um fork com um só mantenedor |
| Regras de treino | IA, regras fixas | **Regras fixas** [P]. Previsíveis, testáveis e offline |
| IA | MCP, botão no app, exportar texto | **MCP** [P]. Sem custo de API à parte |
| Fonte dos dados | Servidor, celular | **Celular** [P]. O treino funciona offline |

## 4. Arquitetura

```
apps/mobile      Expo SDK 58, Expo Router, SQLite, NativeWind
  modules/rest-timer   módulo Kotlin do cronômetro
apps/api         Fastify + Postgres + MCP (só no incremento 6)
packages/core    regras puras em TS, sem React, banco ou rede
```

- pnpm workspaces, sem Turborepo. [P]
- `packages/core` recebe dados e devolve decisões. Datas entram por parâmetro, para os testes não dependerem do relógio.
- Nenhuma regra de treino fica em componente de tela, na API ou no MCP.
- Expo Go não é usado. O projeto usa development build, gerado na nuvem do Expo.

## 5. Cronômetro de descanso

**Ideia central:** quem desenha a contagem é o Android, não o app. A notificação recebe o horário final e o sistema conta sozinho. Não há serviço em primeiro plano.

API do módulo:

```ts
start({ endsAt, title, body }): void
cancel(): void
canScheduleExact(): boolean
```

Comportamento:

1. `start` publica notificação fixa com `setUsesChronometer`, `setChronometerCountDown` e `setWhen(endsAt)`. Ela aparece na tela bloqueada e pede promoção a Live Update do Android 16, que o HyperOS mostra em volta da câmera. Não usa sessão de mídia, para não disputar com a música do usuário.
2. `start` também agenda um alarme exato para `endsAt`. No disparo, um receiver remove a contagem e publica "Descanso acabou" com som e vibração.
3. Chamar `start` de novo substitui o cronômetro anterior. Nunca há dois.
4. `cancel` remove a notificação e o alarme.
5. A tela do app calcula o restante por `endsAt - agora`. Nunca soma segundos, senão atrasa em segundo plano.
6. Botões do app: `-15s`, `+15s`, `Pular`. Botões dentro da notificação ficam para depois.

Permissões: `POST_NOTIFICATIONS` (pedir no primeiro treino) e `USE_EXACT_ALARM`. Esta última tem restrições na Play Store; como o app é pessoal e fora da loja, serve. Se um dia for publicado, trocar para `SCHEDULE_EXACT_ALARM`.

**HyperOS:** a Xiaomi encerra processos em segundo plano. O app terá uma tela "Preparar o celular" com o passo a passo de início automático e bateria sem restrições, e um botão que testa um descanso de 20 s.

**Aceite no celular:** com a tela apagada, descansos de 60, 90 e 180 s avisam com no máximo 2 s de atraso, 10 de 10 vezes. Repetir com o app removido dos recentes e anotar o resultado.

## 6. Regras de treino

Todos os números desta seção são [P] e ficam num único arquivo de configuração.

### 6.1 Semana

| Dia | Força | Cardio |
|---|---|---|
| Seg, qua, sex | Corpo todo, 30 a 40 min | 2 caminhadas |
| Ter, qui, sáb | Nenhuma | 2 caminhadas + corda (6.5); saco de boxe como alternativa |
| Dom | Nenhuma | Caminhada leve |

Treino perdido não acumula: o próximo treino é sempre o seguinte da fila.

### 6.2 Rampa de volume

| Fase | Séries por músculo/semana | Séries por exercício |
|---|---|---|
| 1 (semanas 1 a 4) | cerca de 6 | 2 |
| 2 (semanas 5 a 8) | cerca de 8 | 2 a 3 |
| 3 (semana 9 em diante) | cerca de 10 | 3 |

- Só avança de fase com pelo menos 10 dos 12 treinos feitos nas últimas 4 semanas. Caso contrário, mantém.
- Contagem: 1 série para o músculo principal, 0,5 para o secundário.

### 6.3 Progressão

Ao fim de cada série, o app pergunta quantas repetições ainda sobravam. Faixa padrão: 8 a 15 reps. A primeira regra que se aplicar vence:

| Ordem | Situação | Ação |
|---|---|---|
| 1 | Dor articular 4 ou mais (0 a 10) | Trocar o exercício por outro do mesmo músculo, sem progredir |
| 2 | 14 dias ou mais sem treinar | Carga 20% menor e volta uma fase |
| 3 | 7 a 13 dias sem treinar | Carga 10% menor neste treino |
| 4 | Abaixo do mínimo de reps em 2 treinos seguidos | Próxima carga menor ou variação mais fácil |
| 5 | Todas as séries em 15 reps, com 2 ou mais sobrando | Próxima carga ou variação mais difícil, voltando a 8 reps |
| 6 | Sobraram 4 ou mais em todas | +2 reps |
| 7 | Sobraram 2 a 3 | +1 rep |
| 8 | Sobraram 0 a 1 | Repetir |

- Reduções arredondam para a carga montável igual ou inferior mais próxima.
- Se o próximo salto de carga passar de 20%, só subir após 2 treinos seguidos cumprindo a regra 5.
- Sem carga maior disponível: descida em 3 s, depois variação de um lado só.
- Exercícios por tempo (prancha, ficar pendurado) usam 15 a 45 s, em passos de 5 s.

### 6.4 Peso corporal como carga

Carga efetiva = peso do dia x fração do exercício. Valores aproximados: flexão no chão 0,64; mãos num apoio de 60 cm 0,41; barra fixa 1,0. Peso do dia = última medida registrada. Serve para comparar força ao longo do tempo, não para prescrever.

### 6.5 Corda

Liberada desde o primeiro dia [U]. A dose começa baixa porque o salto tem mais impacto que a caminhada.

- Dias alternados, fora dos dias de força (ter, qui, sáb).
- Início: 5 tiros de 20 s com 40 s de pausa.
- Sobe 1 tiro por semana, até 10. Depois, 5 s por tiro a cada semana, até 45 s.
- Só sobe se os 3 dias da semana foram feitos e sem dor.
- Dor em pé, tornozelo, canela, panturrilha ou joelho: suspende a corda, sugere caminhada ou saco e volta a oferecer após 7 dias sem dor, com 2 tiros a menos (mínimo 5).

### 6.6 Segurança

O botão "Parar treino" fica sempre visível. Se o motivo for dor ou aperto no peito, desmaio, tontura forte ou falta de ar fora do normal, o app encerra o treino, não sugere continuar e orienta a buscar atendimento imediato (SAMU 192).

## 7. Anilhas

Entrada: estoque, barra, carga desejada. Saída: cargas montáveis e a montagem por lado.

| Montagem | Regra |
|---|---|
| Par de halteres | 4 lados iguais: cada anilha usada consome 4 unidades |
| 1 halter ou barra longa | 2 lados iguais: consome 2 unidades |
| Kettlebell | Qualquer soma: consome 1 unidade |

1. Barra longa e halteres são mutuamente exclusivos, porque ela usa as duas barras.
2. Respeitar o máximo de anilhas por lado, quando informado.
3. Carga exibida = anilhas + barra. Sem o peso da barra, mostrar "só anilhas".
4. Entre montagens de mesma carga, preferir a que usa menos anilhas.
5. O treino ordena exercícios para reduzir trocas, sem colocar dois exercícios seguidos do mesmo músculo principal.

**Teste de referência:** com o estoque acima, o par de halteres monta exatamente, em kg de anilhas por halter: 0; 2,5; 5; 6; 7,5; 8,5; 11; 12; 13,5; 14,5; 17; 19,5.

## 8. Treinos fixos iniciais

Usados do incremento 1 ao 3, alternando A e B. 2 séries cada, 90 s de descanso.

| | Treino A | Treino B |
|---|---|---|
| 1 | Agachamento com kettlebell no peito | Afundo com apoio no TRX |
| 2 | Remada no TRX | Remada com 1 halter |
| 3 | Flexão com mãos num apoio alto e firme | Supino no chão com halteres |
| 4 | Levantamento romeno com halteres | Ponte de glúteo |
| 5 | Desenvolvimento com halteres | Elevação lateral |
| 6 | Prancha | Ficar pendurado na barra, pés tocando o chão se preciso |

Primeira sessão: cargas leves. O app orienta parar com 3 ou 4 repetições sobrando.

## 9. Medidas

- Semanal: peso, cintura (umbigo), quadril, peito, braço e coxa (sempre o mesmo lado). Peso e cintura são obrigatórios; o resto é opcional.
- Lembrete no domingo de manhã.
- O destaque é a tendência de 4 semanas. A diferença para a semana anterior aparece menor.
- Sem metas de peso, contagem de calorias ou mensagens de cobrança.

## 10. Dados

| Tabela | Conteúdo |
|---|---|
| `equipment`, `plate` | Equipamentos, limites e estoque |
| `exercise`, `exercise_muscle`, `exercise_equipment` | Catálogo; um exercício pode exigir vários equipamentos |
| `workout`, `workout_exercise` | Planejado |
| `set_log` | Reps, carga, reps sobrando, montagem |
| `pain_log` | Região, intensidade, exercício |
| `cardio_log` | Tipo, minutos, passos, tiros, origem (manual ou automática) |
| `measurement` | Medidas semanais |
| `proposal` | Sugestão da IA, motivo, status |

- IDs UUIDv7 gerados no celular; todo registro tem `updated_at` e `deleted_at`.
- Cada série é salva no SQLite no momento do toque. Fechar o app no meio do treino não perde nada.
- Planejado e realizado são sempre registros separados.

## 11. Servidor e IA

1. O celular envia o que mudou; o servidor faz upsert por ID e `updated_at`. Reenviar não duplica.
2. A única coisa que o servidor cria é `proposal`.
3. O MCP tem ferramentas de leitura (`resumo_periodo`, `historico_exercicio`, `medidas`, `cardio`, `equilibrio_muscular`) e uma de escrita (`propor_ajuste`).
4. Proposta tem tipo fechado: trocar exercício, mudar volume, mudar faixa de reps. Texto livre só no motivo.
5. O app valida a proposta contra as regras e os equipamentos. O usuário aprova ou recusa.
6. HTTPS, um token por dispositivo e backup diário do Postgres.

**Risco aberto:** confirmar qual autenticação o Claude aceita para conectores próprios antes de escrever o MCP. Provavelmente OAuth, não token fixo. Não deixar sem autenticação, porque são dados de saúde.

## 12. Incrementos

Cada um termina com o app instalado no celular e utilizável.

| # | Entrega | Pronto quando |
|---|---|---|
| 0 | Projeto, build no celular e cronômetro | Aceite da seção 5 passa |
| 1 | **Treinos A/B, registro offline, cronômetro integrado, corda com tiros, caminhada manual, medidas, exportar JSON** | Usuário faz um treino inteiro em modo avião |
| 2 | Equipamentos e anilhas | Teste de referência passa e o treino mostra a montagem |
| 3 | Progressão, rampa de volume e progressão da corda | Cada linha da 6.3 tem teste; treino seguinte se ajusta sozinho |
| 4 | Catálogo (40 a 60 exercícios), gerador e painel de equilíbrio | Só gera exercícios possíveis com os equipamentos |
| 5 | Passos pelo Health Connect | Caminhada aparece sem digitar; manual continua valendo |
| 6 | API, Postgres e sincronização | Treino feito offline chega ao servidor sem duplicar |
| 7 | MCP e propostas | Claude lê os dados e uma proposta aprovada muda o próximo treino |

**O incremento 0 vem primeiro porque é o maior risco técnico.** O treino de verdade começa no 1; do 2 em diante, o app melhora enquanto o usuário treina. O MCP fica por último porque precisa de semanas de dados para ser útil.

## 13. Como executar

- Testes primeiro em `packages/core`. Módulo do cronômetro: teste manual no celular.
- Commits pequenos. Cada incremento tem plano próprio, escrito só quando o anterior estiver em uso.
- Não instalar programas no computador do usuário. Builds na nuvem do Expo; o APK é instalado no celular pelo link.
- Rodar até o fim do incremento sem pedir confirmação.

**Parar apenas quando:**

1. For necessário login, credencial ou custo
2. Precisar de teste no celular físico
3. Precisar instalar algo no computador
4. For publicar ou alterar algo no servidor
5. O cronômetro não passar no aceite após 2 abordagens diferentes
6. Uma regra da seção 6 for contraditória ou precisar mudar

**Se o cronômetro falhar no celular:** testar serviço em primeiro plano. Se também falhar, manter a tela acesa durante o treino e seguir para o incremento 1.
