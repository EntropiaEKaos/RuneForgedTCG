# Commander: evolução de modos
Decisão de 28/12/2026. A publicação visual 4P original mantém as regras atuais, sem alteração por estes planos.

| Modo | Participantes | Estado |
|---|---|---|
| Commander normal (FFA) | 4 jogadores, todos contra todos | Implementado |
| Academia do Nexus | 1 humano + 3 bots, mesa de quatro assentos | Implementado em branch experimental; certificação local |
| Duel Commander (2v2) | Duas duplas, convite de amigo + matchmaking de equipes | Implementado em branch experimental; certificação em andamento |
| Archenemy (1v3) | 4 jogadores; sorteio do arqui-inimigo contra três aliados | Implementado em branch experimental; certificação em andamento |

## Duel Commander (2v2)
- Partidas privadas e fila de matchmaking com dupla pronta; impedir que alguém ocupe dois assentos.
- Estado autoritativo de equipes, seleção de alvos legal, vitória/derrota por equipe, reconexão e concessão definidos.
- Definir ordem de turnos e se recursos/vida ficam separados ou compartilhados, antes da implementação.
- Certificar quatro clientes, formação das duplas, isolamento da fila, ataques, bloqueios e resultado.

## Archenemy (1v3)
- Sorteio auditável do papel no início, três aliados contra um arqui-inimigo.
- Identidade de equipe autoritativa, vitória por objetivo, regras especiais de vantagem e balanceamento do solo.
- Nenhum bônus arbitrário ou reprodução de regras de outro jogo sem testar o impacto em FORGED.
- Certificar sorteio, acesso, alvos, vitória de cada lado, reconexão e balanceamento.

Os modos novos permanecem isolados da publicação visual anterior até certificação da integração. O Commander normal mantém as regras e o banco originais. O chefe começa com 45 Nexus e uma mana inicial adicional; o balanceamento real de 1v3 permanece experimental.

## Evidência local integrada (28/12)
- Academia: Chromium desktop e mobile, cinco fases, quatro cartas jogadas, ataque real e nenhuma requisição de mutação para salas públicas. Simulação determinística completa usando comandos canônicos: rodada 20, revisão 1932; 18 cartas, 42 ataques, 34 bloqueios e 3 Generais do humano, vencedor P4. Não é teste de balanceamento humano.
- Duel: quatro sessões independentes via HTTP e navegador real; duas duplas privadas, fila, início automático, mesmo código após transferência, dois aliados e dois rivais visíveis. Testes PostgreSQL também cobrem concorrência, recusa de ataque amigo e privacidade.
- Archenemy: quatro sessões independentes, sorteio de papel no servidor, 45 Nexus do chefe, coalizão e papel persistente em todas as vistas; ataques amigos recusados nos testes PostgreSQL.
- Reconexão mobile, TypeScript, lint direcionado, build de produção, 176 alvos comportamentais e 96 contratos de fonte aprovados. A aprovação remota e publicação são etapas separadas; o balanceamento do Archenemy permanece experimental.
