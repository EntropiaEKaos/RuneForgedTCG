import { NextRequest } from "next/server";
import { db } from "@/db";
import { requireStablePlayerIdentity } from "@/lib/player-session";
import { commanderLobbyMetadata, findActiveCommanderRoom } from "@/lib/commander-matchmaking";

export const dynamic = "force-dynamic";

// Durable reconnect endpoint: an opponent may have moved the pair to a new room code.
export async function GET(req: NextRequest) {
  const identity = await requireStablePlayerIdentity(req);
  if (!identity?.playerId)
    return Response.json({ok:false,error:"Authenticated player session required"},{status:401});
  const room = await db.transaction(tx => findActiveCommanderRoom(tx, identity.playerId!));
  return Response.json({ ok:true, room: room ? {
    code:room.code, state:room.state, ...commanderLobbyMetadata(room.rulesSnapshot),
    hostPlayerId:room.hostPlayerId, expiresAt:room.expiresAt
  } : null });
}
