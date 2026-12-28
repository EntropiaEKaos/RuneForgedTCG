# Commander matchmaking (experimental)

The existing 4-player Commander mode remains the default. No database migration is needed: lobby configuration is saved in `commander_rooms.rules_snapshot`; combat mode is saved in the authoritative match state.

- **Normal:** create with omitted mode or mode `normal`; existing public room list, joins, ready and host start remain available. All four are opponents.
- **Duel:** create with mode `duel`; share the private 12-character room code with one friend. Only those two seats (0 and 2) may join during pair formation. Both must set ready. A host can set `action: "queue"` to enter the pair queue. A second complete pair is matched against the oldest eligible queued pair in a single PostgreSQL transaction and the match starts automatically. The two pairs occupy seats 0+2 and 1+3. Either teammate can `cancel-queue`; leaving cancels queue, resets host readiness if the partner leaves, and deletes the pair room if the host leaves. A queued pair expires after five minutes (create a fresh pair if expired), whilst ordinary waiting rooms expire after two hours. Duos cannot join queued or playing rooms or appear publicly.
- **Archenemy:** create with mode `archenemy`; four authenticated players join and ready, and then host starts. Exactly one seat is randomly assigned by cryptographically secure server RNG; the other three are allied. Client-provided role assignments are ignored. The role is stored in the match and stays stable across reconnect.

## API

`POST /api/commander`: `{deckCards, generalDefId, mode?}`. Deck and General ownership and format validated as before. The return contains `code`, `mode`, and `rules`.

`POST /api/commander/:code`: existing `join`, `ready`, `start`, `leave` and `combat-command` continue; new `queue` and `cancel-queue` actions only for the Duel mode. Queue readiness may not be changed without canceling. The queue response contains the authoritative room, which may have a different code. A pair's old room is deleted after transfer; poll the authenticated reconnect endpoint to discover the authoritative room.

`GET /api/commander/matchmaking`: `{ok:true,room:null | {code,state,mode,queued,hostPlayerId,expiresAt}}`. Returns only a room the current player occupies, never other queue participants or private codes. Poll then fetch `GET /api/commander/:code` for participant state. On finish/expiration the active room becomes null.

Room summaries and participant rooms expose `mode` and `queued`; participant rooms expose the server-selected `archenemySeat` after start and `teamBySeat`. Combat projections also provide the numeric team array, mode, Archenemy seat, and `winningSeats` for all allied winners. Allies' private hands remain private. Normal mode has independent teams per seat. No ranked or economy settlement is introduced.

## Concurrency and verification

An advisory transaction lock serializes lobby writes across workers; the existing database unique constraints protect seat ownership. Queue transfer, mode-specific match creation, source deletion and updates are atomic. Duplicate submissions recover the existing match. Expired rooms no longer block new room formation. Catalog reads occur before opening the serialized lobby transaction to avoid pool starvation.

Run `DATABASE_URL=postgresql://...@127.0.0.1:5432/commander_test_matchmaking node --import tsx scripts/commander-matchmaking-postgres.ts` only against a dedicated **empty** loopback test PostgreSQL database. The script refuses nonempty databases and any non-loopback hostname or unexpected database name. It applies the existing baseline migrations and uses synthetic identities and loadouts. Tests cover authenticated route handlers and PostgreSQL transaction concurrency, not external HTTP transport or browser rendering.
