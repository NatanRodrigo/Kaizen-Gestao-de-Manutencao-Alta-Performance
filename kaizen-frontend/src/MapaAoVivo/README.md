# Mapa ao Vivo (protótipo)

Tela `/mapa`: planta 3D isométrica com técnicos rastreados por pulseira, OS avançando sozinha pela geofence e indicadores ao vivo.

**Estado atual:** as pulseiras são **simuladas** no navegador (selo "Simulado" na barra). O layout da planta é aproximado (19 setores da fábrica de ração + oficina).

## Estrutura

| Pasta/arquivo | Papel |
| --- | --- |
| `dados/equipamentosMapa.json` | 91 equipamentos escolhidos dos 262 do `bancoJson` (gerado, não editar à mão) |
| `dados/planta.js` | Retângulos dos setores, corredores, rota em "L", posição das máquinas |
| `dados/tecnicos.js` | Equipe e pulseiras (nomes fictícios) |
| `simulador/motorSimulacao.js` | Pulseiras virtuais, geofence, despacho de OS, KPIs |
| `simulador/useRastreamento.js` | Roda o motor a cada quadro; entrega um instantâneo aos painéis 4x/s |
| `cena/` | three.js via React Three Fiber: galpão, máquinas low-poly, técnicos, rotas, câmera |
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
2. O backend recebe leituras `{ pulseira, x, z, bateria, ts }` em metros, no mesmo sistema de coordenadas de `planta.js`.
3. O backend aplica a geofence e o fluxo da OS (a lógica de `motorSimulacao.js` migra para o Spring Boot).
4. O backend publica o estado por WebSocket. Um hook `useRastreamentoReal` substitui `useRastreamento` e devolve o mesmo formato `{ motor.estado, snap }`. Cena e painéis não mudam.

Atenção à LGPD: localização de funcionário é dado pessoal. Rastrear só no turno, avisar a equipe e restringir o histórico.
