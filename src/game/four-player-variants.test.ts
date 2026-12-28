import assert from "node:assert/strict";
import { putFourPlayerBattlefieldObject } from "./four-player-battlefield";
import { createFourPlayerMatchState, eliminateFourPlayerMatchSeat, applyFourPlayerDamage, type FourPlayerMatchState } from "./four-player-match";
import { FOUR_PLAYER_SEATS, type FourPlayerSeat } from "./four-player-general";
import { reduceFourPlayerServerEvent } from "./four-player-reducer";
import { assertFourPlayerTargetObject, assertFourPlayerTargetPlayer } from "./four-player-targeting";
import { resolveFourPlayerEffect } from "./four-player-effect-resolution";
import { projectFourPlayerStateForSeat, type FourPlayerPrivateSeatState } from "./four-player-projection";
import { fourPlayerAreAllies, type FourPlayerVariantConfig } from "./four-player-variants";
import type { FourPlayerServerEvent } from "./four-player-protocol";

function create(variant?: FourPlayerVariantConfig) {
  return createFourPlayerMatchState("p1", undefined, 0, undefined, undefined, undefined, variant);
}

function event(type: FourPlayerServerEvent["type"], actor: FourPlayerSeat, payload: unknown): FourPlayerServerEvent {
  return { eventId: "test-event", commandId: "test-command", matchId: "match", revision: 1, actor, type, payload };
}

function populate(match: FourPlayerMatchState): FourPlayerMatchState {
  let battlefield = match.battlefield!;
  for (const seat of FOUR_PLAYER_SEATS) {
    battlefield = putFourPlayerBattlefieldObject(battlefield, {
      id: seat, defId: "fixture", kind: "unit", ownerSeat: seat, enteredTurn: 0,
      keywords: seat === "p3" ? ["Hexproof"] : [],
      combat: { basePower: 3, power: 3, health: 5, maxHealth: 5, races: [], classes: [], barrier: false, frostbitten: false },
    });
  }
  return { ...match, phase: "combat", battlefield };
}

const legacy = create();
assert.equal("variant" in legacy, false);
assert.equal("winningSeats" in legacy, false);
assert.equal(reduceFourPlayerServerEvent(populate(legacy), event("declare_attacker", "p1", { unitId: "p1", defendingSeat: "p3" })).combat.attackers[0].defendingSeat, "p3");
assert.throws(() => assertFourPlayerTargetObject(populate(legacy), "p1", {kind:"battlefield",objectId:"p3"}, "allyUnit"), /not an allied unit/);

const duel = populate(create({ mode: "duel" }));
assert.equal(fourPlayerAreAllies(duel.variant, "p1", "p3"), true);
assert.equal(fourPlayerAreAllies(duel.variant, "p2", "p4"), true);
assert.equal(fourPlayerAreAllies(duel.variant, "p3", "p4"), false);
assert.throws(() => reduceFourPlayerServerEvent(duel, event("declare_attacker", "p1", { unitId:"p1", defendingSeat:"p3" })), /allied/);
const attacking = reduceFourPlayerServerEvent(duel, event("declare_attacker", "p1", { unitId:"p1", defendingSeat:"p2" }));
assert.equal(attacking.combat.attackers[0].defendingSeat, "p2");
const p4Priority = {...attacking, resolution:{...attacking.resolution, priority:{...attacking.resolution.priority, holder:"p4" as const}}};
assert.throws(() => reduceFourPlayerServerEvent(p4Priority, event("declare_blocker", "p4", {unitId:"p4",attackerId:"p1"})), /cannot block an attacker assigned/);
assert.equal(assertFourPlayerTargetObject(duel,"p1",{kind:"battlefield",objectId:"p3"},"allyUnit").id,"p3");
assert.throws(() => assertFourPlayerTargetObject(duel,"p1",{kind:"battlefield",objectId:"p3"},"enemyUnit"), /enemy unit/);
assert.throws(() => assertFourPlayerTargetPlayer(duel,"p1",{kind:"player",seat:"p3"},"opponent"), /opponent/);
assert.throws(() => resolveFourPlayerEffect(duel,"p1",{kind:"damageNexus",target:"none",amount:2},{kind:"player",seat:"p3"}), /opponent/);
const aoe = resolveFourPlayerEffect(duel,"p1",{kind:"aoeEnemy",target:"none",amount:2}).match;
assert.equal(aoe.battlefield!.objects.find(x=>x.id==="p3")!.combat!.health,5);
assert.equal(aoe.battlefield!.objects.find(x=>x.id==="p2")!.combat!.health,3);
assert.equal(aoe.battlefield!.objects.find(x=>x.id==="p4")!.combat!.health,3);

let victory = eliminateFourPlayerMatchSeat(duel, "p3");
assert.equal(victory.status, "active");
victory = eliminateFourPlayerMatchSeat(victory, "p2");
assert.equal(victory.status, "active");
victory = eliminateFourPlayerMatchSeat(victory, "p4");
assert.equal(victory.status, "completed");
assert.deepEqual(victory.winningSeats, ["p1","p3"]);
assert.equal(victory.winner,"p1");

const arch = create({ mode:"archenemy", archenemySeat:"p2" });
assert.equal(arch.seats.p2.life,45);
assert.equal(arch.seats.p2.maxMana,1);
assert.equal(arch.seats.p1.life,30);
assert.equal(arch.seats.p3.maxMana,0);
assert.equal(fourPlayerAreAllies(arch.variant,"p1","p4"),true);
assert.equal(fourPlayerAreAllies(arch.variant,"p2","p4"),false);
assert.equal(resolveFourPlayerEffect(arch,"p2",{kind:"healNexus",target:"self",amount:10}).match.seats.p2.life,45);
const coalition = applyFourPlayerDamage(arch,"p2",45);
assert.deepEqual(coalition.winningSeats, ["p1","p3","p4"]);
assert.equal(coalition.status,"completed");
let bossWins = eliminateFourPlayerMatchSeat(arch,"p1");
bossWins = eliminateFourPlayerMatchSeat(bossWins,"p3");
assert.equal(bossWins.status,"active");
bossWins = eliminateFourPlayerMatchSeat(bossWins,"p4");
assert.deepEqual(bossWins.winningSeats,["p2"]);

const privateSeats = Object.fromEntries(FOUR_PLAYER_SEATS.map(seat => [seat, {
  seat, hand:[{instanceId:seat,defId:"private-"+seat,ownerSeat:seat}], deck:[], graveyard:[], publicBoard:[], nexusHealth:30, eliminated:false,
}])) as unknown as Record<FourPlayerSeat, FourPlayerPrivateSeatState>;
const reconnect = JSON.parse(JSON.stringify(coalition)) as FourPlayerMatchState;
for (const viewer of FOUR_PLAYER_SEATS) {
  const projected = projectFourPlayerStateForSeat(privateSeats,viewer,reconnect);
  assert.deepEqual(projected.match!.variant,{mode:"archenemy",archenemySeat:"p2"});
  assert.deepEqual(projected.match!.winningSeats,["p1","p3","p4"]);
  for (const seat of FOUR_PLAYER_SEATS) if (seat !== viewer) assert.equal(projected.seats[seat].hand,undefined);
}
assert.equal("variant" in projectFourPlayerStateForSeat(privateSeats,"p1",legacy).match!,false);
assert.equal("winningSeats" in projectFourPlayerStateForSeat(privateSeats,"p1",legacy).match!,false);
console.log("FOUR PLAYER TEAM VARIANTS: PASS");
