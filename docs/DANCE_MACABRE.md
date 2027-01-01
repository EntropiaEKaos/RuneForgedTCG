# FORGED — Dance Macabre (DMC)

**Segunda coleção · 360 cartas · Playtest Alpha.** O eclipse dos quatro povos sela alianças entre Vampiros, Lobisomens, Fantasmas e Zumbis. A publicação disponibiliza a galeria e o playtest gratuito Commander; Vanilla, Ranked, packs antigos e inventário dos jogadores não são alterados.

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
Símbolo original DMC: eclipse, crânio ritual e quatro marcas cardeais. Prévia paginada em `/collections/dance-macabre` com os frames existentes, busca, filtro de raça e Generais e detalhe completo. Arte individual ainda é placeholder. A coleção é registrada separadamente no catálogo oficial: `baseCardsOnly()` preserva o baseline Vanilla, enquanto `codeAuthoredCards()` agrega Dance Macabre. A identidade DMC é preservada pela resolução de coleção e sincronização do Studio.

O catálogo é definido em `src/game/cards/dance-macabre`. A exportação somente leitura gera CSV e JSON para revisão:
```sh
node --import tsx scripts/dance-macabre-stage.ts
node --import tsx src/game/dance-macabre.test.ts
```

A ferramenta exporta arquivos; a importação duplicada como carta customizada é recusada. A sincronização administrativa do baseline cadastra Dance Macabre e seus metadados de coleção. Na Academia Commander, escolha um dos 54 Generais para um baralho de 60 cartas integrado ao motor e três bots. Nenhum saldo, carta ou partida é persistido. Compra em packs genéricos e forja de DMC permanecem bloqueadas enquanto se valida o balanceamento. Arte individual e novas primitivas do motor ficam para próxima evolução.

## Habilidades ativadas — playtest
26 criaturas (12 regulares e 14 Generais) receberam uma habilidade manual cada, preservando todos os gatilhos originais. Custos e limite de uma vez por rodada são validados pelo motor existente, inclusive no Commander com prioridade circular. Os botões de ativação e tooltips já existentes apresentam custos e efeitos. Filtre "Habilidades ativadas (criaturas)" na galeria e selecione um General na Academia; o deck de treino inclui até três criaturas ativáveis da raça preferida (incluindo um novo pacto) e procura uma criatura ativável de 1 mana na mão inicial.

- **Acólito da Taça Rubra:** 2 mana + exaurir, cura 2 do Nexus.
- **Vespera, Rainha do Cálice:** 3 mana + exaurir, causa 2 ao Nexus inimigo escolhido e cura 2.
- **Gravok, Alfa das Sete Garras:** 3 mana + exaurir, Vampiros e Lobisomens recebem +1/+1.
- **Auralis, Rainha do Véu:** 4 mana + exaurir, compra 2 cartas.
- **Caminhante da Lama:** 1 mana + sacrificar esta unidade, envia 1 carta ao cemitério e compra 1.
- **Morthan, Rei do Ossário:** 3 mana + exaurir, Zumbis recebem +1/+1 e envia 1 carta ao cemitério.

Os seis Generais de alianças selecionados também recebem ativações de duas raças, dano, proteção, cura e/ou compra de cartas. Nenhuma keyword inédita, alteração de raridade, custo de conjuração ou estatística; não há mudança do Vanilla, packs ou economia. Valide com `node --import tsx src/game/dance-macabre-activated.test.ts`.

## Quatro Pactos e Prova do Eclipse

Dízimo da Noite (Vampiros): dano a unidade inimiga e cura do Nexus. Marca da Alcateia (Lobisomens): dano e bônus +1/+0 tribal. Véu da Memória (Fantasmas): Barreira e compra. Testamento de Ossos (Zumbis): envia carta ao Cemitério e fortalece a defesa tribal. Oito cartas receberam pactos usando efeitos existentes, sem regra global. Na Academia, a Prova do Eclipse usa deck fixo e mesma abertura (semente 270101), com três objetivos de ações legais até a rodada 8. A Forja Rápida monta deck válido da coleção, sem conceder cartas.
