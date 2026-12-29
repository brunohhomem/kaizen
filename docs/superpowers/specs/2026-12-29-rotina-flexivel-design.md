# Rotina flexível, caminhada com GPS e visual: design

Data: 2026-12-29. Status: aguardando aprovação do usuário.

**[U]** decidido pelo usuário; **[P]** proposta do Claude, pode ser corrigida.

Muda as seções 6.1, 6.5 (dias da corda e pausa), 9 e o incremento 5 de `2026-12-28-app-treino-design.md`. O resto daquele documento continua valendo.

## 1. Por que

O app prende o usuário a dias e números fixos: força só em seg, qua e sex, duas caminhadas de 30 min. A rotina real varia: um dia sem treino, uma caminhada mais longa, uma só de 8 mil passos no feriado. O app deve **registrar o que aconteceu e mostrar o quanto falta para a meta**, sem dizer que o dia está errado.

### Objetivos

1. Treinar em qualquer dia, com meta semanal visível na tela Hoje [U]
2. Caminhada cronometrada com GPS, trajeto guardado e desenhado [U]
3. Passos do dia pelo Health Connect, com meta diária [U]
4. Medidas dos dois lados do corpo, com antebraço [U]
5. Cada tela já nasce com o visual aprovado em `docs/design/` [U]

### Fora do escopo

Tempo máximo de treino [U], divisão em superior e inferior [U], velocidade por trecho, rotas planejadas, mapa offline, corrida, leitura de passos com o app fechado [P].

### O que seria um fracasso

1. O app impedir o usuário de treinar.
2. Perder uma caminhada porque a tela apagou ou o app fechou.
3. Fazer uma tela duas vezes, uma sem o visual e outra com ele.
4. Gastar build na nuvem sem o usuário mandar.

## 2. Regra geral: o app sugere, não bloqueia [U]

Todo treino, corda ou caminhada pode ser iniciado a qualquer momento.

| Situação | Hoje | Passa a ser |
|---|---|---|
| Dia "sem força" | "Hoje não tem força" | Deixa de existir |
| Treinou ontem e anteontem | Nada | "Que tal descansar hoje?", com "Começar treino" no lugar de sempre |
| Já treinou hoje | "Treinar mesmo assim" | Igual |
| Dor na perna ou no pé nos últimos 7 dias | Botão da corda some | Aviso, com a corda disponível |
| Sinal de alerta relatado hoje | Treino e cardio somem | O aviso vermelho e o 192 continuam em destaque; abaixo, "Treinar mesmo assim", discreto, volta a mostrar a tela Hoje completa, com treino, caminhada, corda e saco [P] |

Durante o treino, um sinal de alerta continua encerrando a sessão na tela "Pare agora", sem botão de voltar ao treino.

## 3. Força

- Treinos A e B, corpo todo, alternados. O próximo é sempre o seguinte da fila [U].
- Meta: treinos por semana, padrão **4**, de 1 a 7, em Ajustes [U].
- A semana vai de segunda a domingo. Conta **dias com treino**: dois no mesmo dia contam 1 [P]. Vale o mesmo critério de treino feito que o app já usa.
- Hoje mostra "Treinos da semana: 1 de 4" e marca os dias treinados na faixa da semana. Passou da meta: "5 de 4", sem alerta.
- Sugestão de descanso: só quando houve treino nos dois dias anteriores e ainda não houve hoje [P].
- Com 4 treinos, o volume inicial sobe de cerca de 6 para 8 séries por músculo por semana. Aceito pelo usuário ao manter o corpo todo.

## 4. Caminhada

- Não há quantidade nem duração esperada por dia [U].
- "Iniciar caminhada" abre uma tela com tempo, distância, ritmo médio e trajeto. Ações: pausar, continuar e terminar.
- Continua com a tela apagada, por um serviço em primeiro plano com notificação fixa. Começa sempre com o app aberto. Se possível, sem pedir localização "o tempo todo".
- Cada ponto vai para o SQLite ao chegar. Se o app for encerrado, ao reabrir ele mostra a caminhada em andamento, para continuar ou terminar.
- O tempo sai dos horários, nunca da soma de segundos. Pausa não conta tempo nem distância.
- **App encerrado no meio:** o intervalo em que nada foi gravado conta como pausa, sem tempo, distância ou linha ligando os dois pontos. "Terminar" usa o último registro como fim. Sem atividade por 12 h, a caminhada se encerra sozinha nesse último registro, como já ocorre com o treino [P]. Perder o sinal de GPS com o app vivo não é pausa: o tempo segue.
- **Sinal de alerta:** o botão fica sempre visível, como no treino e na corda. Usá-lo encerra e salva a caminhada e abre "Pare agora" [P].
- Pontos imprecisos ou saltos impossíveis não entram na distância. Os limites ficam em `packages/core`, com teste.
- Sem permissão ou sem sinal de GPS: vira só cronômetro, e o app diz isso.
- Registro manual de minutos continua, sem valor pré-preenchido de 30 [P].
- As caminhadas do dia aparecem em Hoje. Tocar numa abre o resumo com o mapa, para corrigir os minutos ou apagar. Apagar a caminhada apaga de verdade os pontos do trajeto, para não saírem na exportação; só a linha da caminhada segue a regra de `deleted_at` [P].

### Mapa

- Trajeto sobre mapa escuro: `@maplibre/maplibre-react-native` com OpenFreeMap, sem chave nem custo. A atribuição do mapa fica visível.
- Sem internet, a linha do trajeto aparece sobre fundo liso. Gravar nunca depende de internet.
- O trajeto fica só no celular. A exportação inclui o trajeto e avisa que ele revela onde o usuário mora [P].

## 5. Passos

- Hoje mostra "5.200 de 8.000 passos" e uma barra. Meta padrão **8.000**, configurável em Ajustes [U].
- Fonte: total do dia agregado pelo Health Connect, que evita somar em dobro celular e pulseira. Só leitura de passos.
- Lê ao abrir o app e ao voltar para Hoje. Sem leitura em segundo plano.
- O total de cada dia fica guardado no banco, um registro por dia, para o histórico e a análise futura. Ao abrir, o app completa os dias que faltam, até 30 para trás, o limite padrão do Health Connect [P].
- Sem permissão: Hoje mostra "Conectar passos". Sem dado: "Sem passos hoje no Health Connect", com a orientação de ligar a sincronização no Mi Fitness.
- Os passos não são estimados a partir do GPS.
- **Risco aberto:** não está confirmado se o Mi Fitness envia passos ao Health Connect neste celular. Testar **antes** de construir a tela. Se não enviar, parar e decidir com o usuário.

## 6. Corda e saco de boxe

A corda deixa de ter dia fixo; continua com 5 tiros de 20 s. Corda e saco de boxe ficam disponíveis todos os dias.

## 7. Medidas

- Obrigatórias: peso e cintura. Opcionais: quadril, peito e, **direito e esquerdo**, braço, antebraço e coxa [U].
- No formulário, os pares ficam lado a lado, com o direito na esquerda da tela. Some o texto "sempre do mesmo lado".
- Não há registros a preservar [U]. A migração só acrescenta colunas e deixa as antigas sem uso.

## 8. Visual

- `docs/design/DESIGN.md` e as imagens definem a aparência. O plano `2026-12-29-visual.md` vira parte deste trabalho, com as mudanças abaixo.
- Hoje, de cima para baixo:

```
Kaizen
seg  ter  qua  qui  sex  sáb  dom
Treinos da semana: 1 de 4

[ Treino B · uns 35 min · Começar treino ]

Passos hoje        5.200 de 8.000
[ barra ]
Caminhada  32 min · 2,4 km
[ Iniciar caminhada ]
Corda, 5 tiros de 20 s          Fazer
Saco de boxe                    Registrar
```

- Só "Começar treino" é amarelo em Hoje. "Iniciar caminhada" usa o botão secundário.
- Registrar medidas: a imagem 10 ganha linhas de pares direito e esquerdo.
- Ajustes: a imagem 11 ganha, no topo, "Metas", com treinos por semana e passos por dia, em botões + e -. Passos variam de 1.000 em 1.000.
- Caminhada não tem imagem: seguir a tela de descanso, com número grande e a ação principal embaixo; o trajeto é branco, com o ponto atual amarelo.

## 9. Dados

- Caminhada guarda início, fim, distância e trajeto, além do que `cardio_log` já tem.
- Metas ficam no banco e entram na exportação.
- Valem as regras do `CLAUDE.md`: UUIDv7, `updated_at`, `deleted_at`, dia local, cálculo em `packages/core`.

## 10. Abordagens consideradas

| Decisão | Opções | Escolha |
|---|---|---|
| Treinar 4x | Corpo todo; superior e inferior | **Corpo todo** [U]. Resiste melhor a semanas com poucos treinos |
| Meta de movimento | Total de passos; caminhadas detectadas | **Total de passos**, com meta de 8 mil [U] |
| Mapa | MapLibre com OpenFreeMap; Google Maps pelo `expo-maps`; só a linha | **MapLibre** [P]. O Google exige conta no Google Cloud; só a linha perde a referência das ruas |
| GPS | `expo-location`; módulo próprio | **`expo-location`** [P]. Evita mais Kotlin para manter |
| Ordem | Funções e depois visual; juntos, tela a tela | **Juntos** [U] |

## 11. Entrega

- Só o Kaizen Dev, compilado neste computador. **Build na nuvem só quando o usuário mandar** [U].
- O código nativo novo (SVG, fontes, localização, mapa, Health Connect) entra de uma vez no começo, para recompilar o mínimo.
- `react-native-health-connect` 6 exige React Native 0.89; o projeto usa 0.88.2. Usar a linha 5 e provar que compila.
- Ordem [P]: base nativa e prova dos passos; tema, abas e Hoje; metas e semana; caminhada e mapa; medidas; telas de treino, descanso, corda e segurança.

**Pronto quando**, no celular do usuário:

1. Uma caminhada de pelo menos 15 min, com a tela apagada, mostra trajeto e distância coerentes com o percurso.
2. Fechar o app no meio de uma caminhada não perde o que já foi gravado.
3. Os passos de Hoje batem com o Health Connect.
4. Dá para começar um treino em qualquer dia, inclusive no terceiro seguido.
5. As telas correspondem às imagens aprovadas.

## 12. A cargo de quem construir

Formato do trajeto no banco, intervalo entre pontos, limites de precisão, textos menores e divisão em componentes.
