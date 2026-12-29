# Kaizen: guia visual

Referência para as telas do app. Só tema escuro, só Android, textos em pt-BR.

- `telas/`: imagem de cada tela, em 390 x 844 dp.
- `prototipo.html`: as mesmas telas, navegáveis. Medidas exatas estão no HTML.
- `assets/` e `fonts/`: origem dos ícones e das fontes.

**As imagens definem a aparência. O código define o comportamento.** Onde os dois discordarem, vale o código, salvo o que este guia disser. Todos os números das imagens são fictícios.

## Ideia central

O símbolo é uma anilha vista de frente com um pedaço avançando: um pouco melhor a cada treino. **A tela de descanso é o próprio símbolo**: o pedaço amarelo é o tempo que falta e encolhe até o fim.

## Cores

| Token | Hex | Uso |
|---|---|---|
| `ink` | `#15171C` | Fundo |
| `card` | `#23262E` | Cartões e campos |
| `control` | `#343944` | Botões secundários, + e - |
| `line` | `#3A3F4B` | Divisórias, etapas futuras |
| `outline` | `#4A505D` | Borda de campo e de item pendente |
| `chalk` | `#FFFFFF` | Texto principal e o que já foi feito |
| `muted` | `#C3C8D2` | Texto secundário |
| `plate` | `#FFC21A` | O que é agora: ação principal, etapa atual. Texto em cima sempre `ink` |
| `pain` | `#FFB4AB` | Texto de dor; borda `#FF9A8F` |
| `alert` | `#A61B12` | Só sinal de alerta: tela "Pare agora", botão de sinal de alerta e aviso "Hoje não treine" |

1. Amarelo é "agora", branco é "feito", cinza é "depois".
2. No máximo um grupo de ação amarelo por tela.
3. Vermelho nunca marca erro comum, botão de apagar, treino perdido ou piora de medida. Erro de campo usa `pain`.
4. Sobre fundo claro, o amarelo do logo vira `#F2A900`.

## Tipografia

| Estilo | Fonte | Tamanho |
|---|---|---|
| Número gigante (corda) | ArchivoExpanded-ExtraBold | 210 |
| Número grande (reps, tempo) | ArchivoExpanded-ExtraBold | 70 a 92 |
| Título de tela | ArchivoExpanded-ExtraBold | 31 a 38 |
| Botão | Archivo-ExtraBold | 19 a 20 |
| Destaque e rótulo | Archivo-SemiBold | 16 a 18 |
| Texto | Archivo-Regular | 16 a 17 |

- Mínimo de 14, só para ajuda de campo; 13 só na semana e na barra inferior.
- Números que mudam usam `fontVariant: ["tabular-nums"]`.
- Títulos com `letterSpacing` de -3% do tamanho.
- Cada arquivo é uma família no React Native: use `fontFamily`, sem `fontWeight`.
- Se o usuário aumentar a fonte do sistema, a tela rola. Só o número da corda e o tempo do descanso podem limitar com `maxFontSizeMultiplier`.

## Medidas

- Margem lateral 20. Espaço entre blocos 18 a 24.
- Raio: cartão 24, botão 16, item 18.
- Altura: ação principal 64, + e - de reps 68, + e - de carga 52. Alvo mínimo 48 (nos links de texto, use `hitSlop`).
- A ação principal fica na metade de baixo da tela, ao alcance do polegar.
- Respeitar as áreas do sistema com `react-native-safe-area-context`.

## Telas

| Tela | Regras |
|---|---|
| Hoje | Logo no topo, semana, treino do dia, caminhadas, corda e saco de boxe. Caminhada feita fica branca com check; pendente, só com borda |
| Série | Reps em destaque. Os três botões de esforço são a única ação amarela. Parar e Pular no topo; "Sinto dor" embaixo |
| Descanso | Anel de 330 com traço de 37. Segmento amarelo proporcional ao tempo restante, afastado 10 do centro |
| Corda | Tela inteira `plate` ao pular, com texto `ink`. Preparação e pausa em `ink` |
| Sinto dor | Região escolhida em branco. Nível com + e - |
| Parar | Motivos em lista. "Continuar treino" é a ação amarela |
| Pare agora | Tela inteira `alert` |
| Medidas | A tendência de 4 semanas é o destaque, em branco, subindo ou descendo |
| Registrar | Peso e cintura grandes; opcionais em duas colunas |
| Ajustes | Preparar o celular, testar o descanso e exportar |

### Onde a imagem perde para o código

1. **Sinal de alerta:** o botão continua **primeiro** nas telas de dor e de parar, preenchido em `alert`, com o texto atual. Nas imagens ele está embaixo e só com borda; ignore.
2. **Carga:** o rótulo continua "de anilhas" e o campo continua digitável. Os botões + e - de carga dependem do incremento 2; não criar agora.
3. **Regiões de dor:** todas as que existem no código, não só as da imagem.
4. **Caminhadas:** o rótulo é "Caminhada", não "Manhã" e "Tarde", porque o app não sabe o período.
5. **Estados sem imagem** (treino feito, dia sem força, corda pausada por dor, primeiro treino, treino concluído, editor de minutos, "Hoje não treine"): manter textos e regras, aplicar o mesmo estilo.
6. **"Fechar" na tela "Pare agora"** continua existindo, discreto.

## Texto e movimento

- Frases curtas e diretas. Sem cobrança, culpa ou comemoração exagerada.
- Perda e ganho de peso têm a mesma cor.
- Sem animação de enfeite. O anel acompanha o relógio.
