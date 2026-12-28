# Commander team rules (experimental)

The authoritative four-seat match accepts one optional immutable variant config.
The omitted config is the original free-for-all and keeps the original state/projection
shape. A durable match must store the exact server-selected config and never recreate
it from a client request during reconnect.

- **Duel (2v2):** p1+p3 vs p2+p4. Four independent decks, hands, life
  totals, mana pools and alternating seat turns. The last surviving team wins.
- **Archenemy (1v3):** the server picks one seat; the other three seats are allied.
  The boss starts with 45 Nexus life and one extra mana crystal (healing cap 45).
  Everyone else starts with 30 Nexus life. The boss and coalition win by eliminating
  the opposing side. These starting advantages are experimental, not balanced or
  certified by human playtests; no schemes or special boss phases.

Attacks only target enemy seats, each attacker has a distinct legal enemy
defender, and only the assigned defending seat may block (not its teammate).
Enemy-targeted effects, opponent conditions, automatic targets, area damage, and
enemy counters use the team relationship. Explicit allied unit/permanent/Sentinela
targets and board buffs can affect teammates; Nexus healing, equipment attachment,
allied graveyard recovery, card resources, ownership, and control remain personal.
"Any" targets preserve their literal semantics. No allied hands or hidden decks
are shared, including on reconnect.

The original `winner?: FourPlayerSeat` is a surviving representative for legacy
consumers. In team modes, `winningSeats?: readonly FourPlayerSeat[]` lists every
member of the winning team, including a teammate eliminated earlier. The public
projection carries the immutable variant and winning seats in its `match` field.
Consumers must use that list for result presentation; ranked rewards and team
ratings require separate certification before enabling.

This module deliberately does not implement networking, matchmaking, friend
invites, ranked progression, UI affordances, card balance or database migration.
