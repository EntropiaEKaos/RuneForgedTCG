import { randomInt } from "node:crypto";
import { and, asc, eq, gt, or, sql } from "drizzle-orm";
import { ensureCustomCardsLoaded } from "@/game/catalog";
import { db } from "@/db";
import { commanderRooms, commanderSeats } from "@/db/schema";
import { COMMANDER_ALPHA_RULES, type CommanderSeatIndex } from "@/lib/commander-rules";
import { commanderCombatPersistence, createCommanderCombatEnvelopeFromLoadedCatalog, commanderSeatKey } from "@/lib/commander-combat";

export type CommanderMode = "normal" | "duel" | "archenemy";
export type CommanderLobbyMetadata = { mode: CommanderMode; queued: boolean };
type LobbyTx = Parameters<Parameters<typeof db.transaction>[0]>[0];
type RoomRow = typeof commanderRooms.$inferSelect;
type SeatRow = typeof commanderSeats.$inferSelect;

const QUEUE_TTL_MS = 5 * 60 * 1000;
const WAITING_TTL_MS = 2 * 60 * 60 * 1000;
const PLAYING_TTL_MS = 6 * 60 * 60 * 1000;

// Serializes only the short, infrequent lobby mutations across workers.
// No process-local locks or queues; transaction rollback covers transfers.
export async function lockCommanderLobby(tx: LobbyTx) {
  await tx.execute(sql`SELECT pg_advisory_xact_lock(349421506, 1)`);
}

export function commanderLobbyMetadata(rules: unknown): CommanderLobbyMetadata {
  const value = rules && typeof rules === "object" ? rules as Record<string, unknown> : {};
  const mode = value.mode === "duel" || value.mode === "archenemy" ? value.mode : "normal";
  return { mode, queued: mode === "duel" && value.queued === true };
}

export function commanderLobbyRules(mode: CommanderMode, queued = false) {
  if (mode === "normal") return COMMANDER_ALPHA_RULES;
  return { ...COMMANDER_ALPHA_RULES, mode, queued: mode === "duel" && queued };
}

export function parseCommanderMode(mode: unknown): CommanderMode | null {
  if (mode == null || mode === "normal") return "normal";
  return mode === "duel" || mode === "archenemy" ? mode : null;
}

export function duelPairIsReady(seats: readonly Pick<SeatRow, "seat" | "ready" | "playerId">[]) {
  return seats.length === 2 && seats.every((seat) => seat.ready)
    && seats.some((seat) => seat.seat === 0) && seats.some((seat) => seat.seat === 2)
    && seats[0].playerId !== seats[1].playerId;
}

export function chooseArchenemySeat(): CommanderSeatIndex {
  return randomInt(4) as CommanderSeatIndex;
}

// Interleave teammates to alternate turns. Team A = [0,2], Team B = [1,3].
export function interleaveDuelPairs<T extends Pick<SeatRow, "seat" | "playerId" | "ready">>(first: readonly T[], second: readonly T[]) {
  if (!duelPairIsReady(first) || !duelPairIsReady(second) ||
    new Set([...first, ...second].map((seat) => seat.playerId)).size !== 4) {
    throw new Error("Two distinct ready Commander pairs are required");
  }
  return [...first.map((seat) => ({ ...seat, seat: seat.seat as CommanderSeatIndex })),
    ...second.map((seat) => ({ ...seat, seat: (seat.seat + 1) as CommanderSeatIndex }))].sort((a,b) => a.seat-b.seat);
}

export async function findActiveCommanderRoom(tx: LobbyTx, playerId: number, now = new Date()) {
  const [entry] = await tx.select({ room: commanderRooms }).from(commanderSeats)
    .innerJoin(commanderRooms, eq(commanderRooms.id, commanderSeats.roomId))
    .where(and(eq(commanderSeats.playerId, playerId),
      gt(commanderRooms.expiresAt,now), or(eq(commanderRooms.state, "waiting"), eq(commanderRooms.state, "playing"))))
    .orderBy(asc(commanderRooms.createdAt)).limit(1);
  return entry?.room ?? null;
}

type QueueResult = { code: string } | { error: string; status: 403 | 404 | 409 };

export async function queueCommanderDuel(code: string, playerId: number, cancel = false): Promise<QueueResult> {
  await ensureCustomCardsLoaded();
  return db.transaction(async tx => {
    await lockCommanderLobby(tx);
    const now = new Date();
    const [room] = await tx.select().from(commanderRooms).where(eq(commanderRooms.code, code)).limit(1).for("update");
    // A lost response or another pair finding us may have moved us to a new code.
    if (!room) {
      const active = await findActiveCommanderRoom(tx, playerId, now);
      if (active?.state === "playing" && commanderLobbyMetadata(active.rulesSnapshot).mode === "duel")
        return { code: active.code };
      return { error: "Commander room not found", status: 404 };
    }
    const seats = await tx.select().from(commanderSeats).where(eq(commanderSeats.roomId, room.id)).orderBy(asc(commanderSeats.seat));
    if (!seats.some(s => s.playerId === playerId)) return { error: "Player is not seated", status: 403 };
    if (commanderLobbyMetadata(room.rulesSnapshot).mode !== "duel") return { error: "Only Duel pairs can queue", status: 409 };
    if (room.state === "playing") return { code: room.code };
    if (room.state !== "waiting" || room.expiresAt <= now) return { error: "Pair expired or already finished", status: 409 };
    if (cancel) {
      await tx.update(commanderRooms).set({rulesSnapshot: commanderLobbyRules("duel"), updatedAt: now, expiresAt:new Date(now.getTime()+WAITING_TTL_MS), version: room.version+1}).where(eq(commanderRooms.id, room.id));
      return { code: room.code };
    }
    if (room.hostPlayerId !== playerId) return { error: "Only the pair host can queue", status: 403 };
    if (!duelPairIsReady(seats)) return { error: "Both members of the pair must be ready", status: 409 };

    // Oldest eligible opponent first. Rows and seats remain locked by the lobby lock.
    const candidates = await tx.select().from(commanderRooms).where(and(
      eq(commanderRooms.state,"waiting"), gt(commanderRooms.expiresAt,now),
      sql`${commanderRooms.rulesSnapshot}->>'mode' = 'duel'`,
      sql`${commanderRooms.rulesSnapshot}->>'queued' = 'true'`,
      sql`${commanderRooms.id} <> ${room.id}`
    )).orderBy(asc(commanderRooms.updatedAt), asc(commanderRooms.id)).for("update");
    for (const candidate of candidates) {
      const opponents = await tx.select().from(commanderSeats).where(eq(commanderSeats.roomId,candidate.id)).orderBy(asc(commanderSeats.seat));
      if (!duelPairIsReady(opponents) || new Set([...opponents,...seats].map(s => s.playerId)).size !== 4) continue;
      // Keep the older queued pair's code. Retry/poll returns that same authoritative match.
      const joined = interleaveDuelPairs(opponents,seats);
      const combat = createCommanderCombatEnvelopeFromLoadedCatalog(
        `commander:${candidate.id}:${candidate.code}`, candidate.version+1,
        randomInt(0,0x1_0000_0000), joined, {mode:"duel"},
      );
      for (const seat of joined.filter(s => s.roomId === room.id)) {
        await tx.update(commanderSeats).set({roomId:candidate.id, seat:seat.seat}).where(eq(commanderSeats.id,seat.id));
      }
      await tx.update(commanderRooms).set({
        ...commanderCombatPersistence(combat),
        rulesSnapshot:commanderLobbyRules("duel"),
        expiresAt:new Date(now.getTime()+PLAYING_TTL_MS),
        updatedAt:now,
      }).where(eq(commanderRooms.id,candidate.id));
      await tx.delete(commanderRooms).where(eq(commanderRooms.id,room.id));
      return { code:candidate.code };
    }
    if (!commanderLobbyMetadata(room.rulesSnapshot).queued) {
      await tx.update(commanderRooms).set({rulesSnapshot:commanderLobbyRules("duel",true),
        updatedAt:now, expiresAt:new Date(now.getTime()+QUEUE_TTL_MS), version:room.version+1}).where(eq(commanderRooms.id,room.id));
    }
    return { code:room.code };
  });
}

export function commanderRoomVariant(room: Pick<RoomRow,"rulesSnapshot">) {
  const {mode} = commanderLobbyMetadata(room.rulesSnapshot);
  return mode === "duel" ? {mode: "duel" as const} : mode === "archenemy" ?
    {mode:"archenemy" as const, archenemySeat:commanderSeatKey(chooseArchenemySeat())} : undefined;
}
