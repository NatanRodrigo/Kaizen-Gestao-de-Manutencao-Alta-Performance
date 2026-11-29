# Mapa ao Vivo (protótipo)

Tela `/mapa`: planta 3D isométrica com técnicos rastreados por pulseira, OS avançando sozinha pela geofence e indicadores ao vivo.

**Estado atual:** as pulseiras são **simuladas** no navegador (selo "Simulado" na barra). O layout do complexo é **presumido** até chegar a planta em CAD.

## Complexo (presumido)

O que se sabe da fábrica real: **7 andares, 36 silos, 2 laboratórios em prédios separados e 1 caldeira**. O resto segue o fluxo por gravidade típico de fábrica de ração.

| Onde | Setores |
| --- | --- |
| Torre · 6º andar | Pré-limpeza, Abastecimento, Armazenamento (distribuição aos silos) |
| Torre · 5º andar | Torre Ruminantes, Ingredientes Individuais |
| Torre · 4º andar | Premix Dosagem, Premix Dosagem Especial, Multipartículas Dosagem |
| Torre · 3º andar | Ruminantes Dosagem |
| Torre · 2º andar | Premix Moagem, Premix Mistura |
| Torre · 1º andar | Ruminantes Peletização |
| Torre · Térreo | Recebimento (moega), Oficina, Envase Ensacado, Envase Granel |
| Casa da Caldeira | Geração de Vapor (caldeira a cavaco), chaminé e pátio de cavaco |
| Central de Utilidades | Ar Comprimido, Água, Combate a Incêndio |
| Prédios separados | Laboratório de Qualidade e Laboratório Microbiológico |
| Bateria de silos | 36 silos (6 × 6) com galeria superior ligada ao 6º andar |

- O seletor à esquerda alterna entre **Complexo inteiro** e um andar. O térreo mostra também os anexos e o pátio. Na vista do complexo, as plaquinhas na fachada abrem o andar.
- Os caminhos formam um grafo (`SEGMENTOS` em `dados/planta.js`): corredores de cada andar, núcleo de escada/elevador, portas e ruas do pátio. A rota usa o caminho mais curto.
- Para corrigir com a planta real: ajuste `TORRE`, `ANEXOS`, `SILOS`, `ZONAS` (andar e retângulo) e `SEGMENTOS`.

## Estrutura

| Pasta/arquivo | Papel |
| --- | --- |
| `dados/equipamentosMapa.json` | 91 equipamentos escolhidos dos 262 do `bancoJson` (gerado, não editar à mão) |
| `dados/planta.js` | Torre, anexos, silos, setores, grafo de caminhos e posição das máquinas |
| `dados/tecnicos.js` | Equipe e pulseiras (nomes fictícios) |
| `simulador/motorSimulacao.js` | Pulseiras virtuais, geofence, despacho de OS, KPIs |
| `simulador/useRastreamento.js` | Roda o motor a cada quadro; entrega um instantâneo aos painéis 4x/s |
| `cena/` | three.js via React Three Fiber: complexo (torre, silos, anexos, pátio), máquinas low-poly, técnicos, rotas, câmera |
| `ui/` | Barra do topo, KPIs, painel de detalhes, stepper da OS, abas |

Regerar os equipamentos depois de mudar o `bancoJson`:

```
node scripts/gerar-equipamentos-mapa.mjs
```

## Fluxo da OS

`ABERTA → DESLOCAMENTO → NO_LOCAL → EXECUCAO → CONCLUIDA`

- **Despacho:** a OS vai para o técnico livre **mais perto** com a especialidade certa (MEC, ELE, LUB, PRED).
- **No local:** a etapa muda sozinha quando a pulseira entra no raio de 2,5 m da máquina (`RAIO_GEOFENCE`).
- **Indicadores:** tempo de deslocamento e tempo de reparo (MTTR) saem dos horários registrados, sem apontamento manual.

## Trocar a simulação por pulseiras reais

1. Hardware RTLS indoor (UWB ou BLE). GPS não serve dentro de galpão.
2. O backend recebe leituras `{ pulseira, x, z, andar, bateria, ts }` em metros, no mesmo sistema de coordenadas de `planta.js`.
3. O backend aplica a geofence e o fluxo da OS (a lógica de `motorSimulacao.js` migra para o Spring Boot).
4. O backend publica o estado por WebSocket. Um hook `useRastreamentoReal` substitui `useRastreamento` e devolve o mesmo formato `{ motor.estado, snap }`. Cena e painéis não mudam.

Atenção à LGPD: localização de funcionário é dado pessoal. Rastrear só no turno, avisar a equipe e restringir o histórico.
