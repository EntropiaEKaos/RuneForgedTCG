# FORGED — Dance Macabre (DMC)

**Segunda coleção · 360 cartas · rascunho de design e playtest.** O eclipse dos quatro povos sela alianças entre Vampiros, Lobisomens, Fantasmas e Zumbis. Nenhuma carta entra automaticamente no catálogo Vanilla, Ranked, packs, inventário ou produção.

## Distribuição
| Grupo | Cartas | Unidades | Generais |
|---|---:|---:|---:|
| Vampiros / Lobisomens / Fantasmas / Zumbis (cada) | 60 | 36 | 9 |
| Cada uma das seis alianças | 20 | 10 | 3 |
| Total | 360 | 204 | 54 |

Raridades: 142 comuns, 94 raras, 64 épicas, 60 lendárias (54 criaturas e 6 Sentinelas).

114 feitiços, 18 artefatos, 14 encantamentos, 4 equipamentos e 6 Sentinelas completam as 204 unidades. Cada carta possui nome, identificador permanente, custo, raridade, regras compiladas e texto temático. Os 54 Generais são criaturas lendárias com um segundo gatilho que recompensa combinação de raças e feitiços conjurados.

- Vampiros: Vampírico, proteção do Nexus e alianças de sangue.
- Lobisomens: combate, poder e defesa da matilha.
- Fantasmas: Barreira, evasão, compra de cartas e memória.
- Zumbis: resistência, cemitério e reanimação.
- Seis alianças: efeitos tribais cruzados, auras, magias em cadeia. Algumas unidades têm dupla raça. Condições dessas unidades exigem duas unidades da raça parceira para que a própria unidade não satisfaça sozinha a parceria.

## Visual e lançamento
Símbolo original DMC: eclipse, crânio ritual e quatro marcas cardeais. Prévia paginada em `/collections/dance-macabre` com os frames existentes, busca, filtro de raça e Generais e detalhe completo. Arte individual ainda é placeholder. A coleção não é incluída em `CARDS`: não há risco de alterar Vanilla, Ranked ou economia durante a elaboração.

O catálogo é definido em `src/game/cards/dance-macabre`. A exportação somente leitura gera CSV e JSON para revisão:
```sh
node --import tsx scripts/dance-macabre-stage.ts
node --import tsx src/game/dance-macabre.test.ts
```

A importação transacional para uma **base de teste selecionada explicitamente** pode ser acionada com `DMC_STAGE_CONFIRM=draft-only node --import tsx scripts/dance-macabre-stage.ts --apply-draft`. Não é executada por CI/deploy. Cria a coleção com status draft e cartas desabilitadas, sem alterar conteúdo existente. Requer publicação, QA e aprovação do Studio antes de disponibilizar as cartas. Legality do Commander checada por registro temporário privado. Balanceamento de 360 cartas, combate completo, artes finais e publicação ainda exigem revisão; não inclui novas primitivas do motor.
