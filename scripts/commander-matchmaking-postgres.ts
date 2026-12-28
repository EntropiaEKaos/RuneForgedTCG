// Isolated certification. Never point this script at production: it requires
// an explicitly named empty loopback database and uses synthetic identities only.
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { NextRequest } from "next/server";
import { eq } from "drizzle-orm";

async function run() {
  const url=new URL(process.env.DATABASE_URL ?? "postgres://invalid.invalid");
  assert.ok(["127.0.0.1","localhost","[::1]"].includes(url.hostname)
    && /^\/commander_test_[a-z0-9_]+$/.test(url.pathname),
    "Use a dedicated local empty commander_test_* database");
  const {db,pool}=await import("@/db");
  try {
    const count=await pool.query("select count(*)::int as n from information_schema.tables where table_schema='public'");
    assert.equal(count.rows[0].n,0,"Refusing to modify a nonempty database");
    await pool.query("create table runeforge_schema_meta(version text primary key, applied_at timestamp not null default now())");
    const schemaFiles = (await readFile("scripts/database-bootstrap.ts","utf8")).match(/"(?:database|drizzle)\/[^"\n]+\.sql"/g) ?? [];
    for (const file of schemaFiles) await pool.query(await readFile(JSON.parse(file),"utf8"));
    const {players, playerCards, playerSessions, commanderRooms}=await import("@/db/schema");
    const {preparePlayerSession}=await import("@/lib/player-session");
    const {allCards}=await import("@/game/cards");
    const {validateCommanderDeck}=await import("@/lib/commander-rules");
    const {chooseArchenemySeat,interleaveDuelPairs}=await import("@/lib/commander-matchmaking");
    const collection=allCards().filter(card=>card.collectible!==false);
    const general=collection.find(card=>card.isChampion || card.isLegend)!;
    const distinct=[...collection.filter(c=>c.region===general.region && c.defId!==general.defId),
      ...collection.filter(c=>c.region!==general.region && c.defId!==general.defId)].slice(0,20);
    const deckCards=distinct.flatMap(c=>[c.defId,c.defId,c.defId]);
    const loadout={deckCards,generalDefId:general.defId};
    assert.equal(validateCommanderDeck(deckCards,general.defId).ok,true);
    const identities=await Promise.all(Array.from({length:9},async(_,index)=>{
      const [p]=await db.insert(players).values({name:`Test Commander ${index}`}).returning({id:players.id,name:players.name});
      await db.insert(playerCards).values([...distinct.map(c=>({playerId:p.id,defId:c.defId,count:3})),{playerId:p.id,defId:general.defId,count:1}]);
      const session=preparePlayerSession(p.id,p.name);
      await db.insert(playerSessions).values({playerId:p.id,sessionId:session.sessionId,expiresAt:session.expiresAt});
      return {...p,token:session.token};
    }));
    const [a,b,c,d,e,f,g,h,outsider]=identities;
    const root=await import("@/app/api/commander/route");
    const roomApi=await import("@/app/api/commander/[code]/route");
    const reconnectApi=await import("@/app/api/commander/matchmaking/route");
    type TestPlayer=typeof a;
    const request=(player:TestPlayer|null,path:string,body?:Record<string,unknown>)=>new NextRequest(`http://localhost${path}`,{
      method:body?"POST":"GET",headers:{...(player ? {cookie:`rf_player_session=${player.token}`} : {}),
        "content-type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
    const decode=async (pending:Promise<Response>)=>{const response=await pending; return {status:response.status,json:await response.json()};};
    const create=(player:TestPlayer,mode?:string)=>decode(root.POST(request(player,"/api/commander",{...loadout,...(mode?{mode}:{})})));
    const action=(player:TestPlayer,code:string,action:string,body:Record<string,unknown>={})=>decode(roomApi.POST(request(player,`/api/commander/${code}`,{action,...body}),{params:Promise.resolve({code})}));
    const read=(player:TestPlayer,code:string)=>decode(roomApi.GET(request(player,`/api/commander/${code}`),{params:Promise.resolve({code})}));
    const active=(player:TestPlayer|null)=>decode(reconnectApi.GET(request(player,"/api/commander/matchmaking")));
    const list=(player:TestPlayer|null)=>decode(root.GET(request(player,"/api/commander")));
    const {isCommanderCombatEnvelope,commanderCombatPersistence,commanderSeatKey}=await import("@/lib/commander-combat");
    const {putFourPlayerBattlefieldObject}=await import("@/game/four-player-battlefield");
    const {createFourPlayerResolutionFlow}=await import("@/game/four-player-flow");
    const {createFourPlayerCombatState}=await import("@/game/four-player-combat");
    async function certifyAttack(code:string,actor:TestPlayer,seat:0|1|2|3,ally:number,enemy:number) {
      const [row]=await db.select().from(commanderRooms).where(eq(commanderRooms.code,code)).limit(1);
      assert.ok(isCommanderCombatEnvelope(row.gameState));
      const envelope=row.gameState;
      const key=commanderSeatKey(seat);
      // Test-only setup: enter the combat phase with an established unit. All
      // subsequent state transitions must go through the real route handler.
      const objectId="fixture:attacker";
      const battlefield=putFourPlayerBattlefieldObject(envelope.match.battlefield!,{
        id:objectId,defId:distinct[0].defId,kind:"unit",ownerSeat:key,enteredTurn:0,
        combat:{basePower:3,power:3,health:5,maxHealth:5,races:[],classes:[],barrier:false,frostbitten:false},
      });
      const setup={...envelope,match:{...envelope.match,phase:"combat" as const,battlefield,
        turn:{...envelope.match.turn,activeSeat:key},
        combat:createFourPlayerCombatState(key),resolution:createFourPlayerResolutionFlow(key)}};
      await db.update(commanderRooms).set({...commanderCombatPersistence(setup),updatedAt:new Date()})
        .where(eq(commanderRooms.id,row.id));
      const command={commandType:"declare_attacker",expectedRevision:row.version};
      const rejected=await action(actor,code,"combat-command",{...command,commandId:"friendly",payload:{unitId:objectId,defendingSeat:ally}});
      assert.equal(rejected.status,409,JSON.stringify(rejected)); assert.match(rejected.json.error,/allied/);
      const accepted=await action(actor,code,"combat-command",{...command,commandId:"enemy",payload:{unitId:objectId,defendingSeat:enemy}});
      assert.equal(accepted.status,200,JSON.stringify(accepted));
      assert.equal(accepted.json.room.combat.combat.attackers[0].defendingSeat,enemy);
    }
    assert.equal((await active(null)).status,401);
    const pairA=(await create(a,"duel")).json.code,pairB=(await create(c,"duel")).json.code;
    assert.equal(pairA.length,12); assert.equal(pairB.length,12);
    assert.ok(!(await list(outsider)).json.rooms.some((room:{code:string})=>room.code===pairA));
    assert.equal((await read(outsider,pairA)).status,403);
    assert.equal((await action(outsider,pairA,"queue")).status,403);
    assert.equal((await action(a,pairA,"queue")).status,409);
    assert.equal((await action(b,pairA,"join",loadout)).status,200);
    assert.equal((await action(d,pairB,"join",loadout)).status,200);
    assert.equal((await action(b,pairA,"join",loadout)).status,200); // idempotent seating
    assert.equal((await action(outsider,pairA,"join",loadout)).status,409);
    assert.equal((await action(b,pairB,"join",loadout)).status,409);
    assert.deepEqual((await read(b,pairA)).json.room.seats.map((s:{seat:number})=>s.seat),[0,2]);
    for(const [p,code] of [[a,pairA],[b,pairA],[c,pairB],[d,pairB]] as const)
      assert.equal((await action(p,code,"ready")).status,200);
    assert.equal((await action(b,pairA,"queue")).status,403);
    assert.equal((await action(a,pairA,"start")).status,409);
    assert.equal((await action(a,pairA,"queue")).json.room.queued,true);
    assert.equal((await action(b,pairA,"ready",{ready:false})).status,409);
    assert.equal((await action(b,pairA,"cancel-queue")).json.room.queued,false);
    const responses=await Promise.all([action(a,pairA,"queue"),action(c,pairB,"queue"),action(c,pairB,"queue")]);
    assert.ok(responses.every(r=>r.status===200||r.status===409),JSON.stringify(responses));
    const ids=await Promise.all([a,b,c,d].map(active));
    assert.equal(new Set(ids.map(r=>r.json.room.code)).size,1);
    assert.ok(ids.every(r=>r.json.room.state==="playing"));
    const code=ids[0].json.room.code;
    const state=(await read(a,code)).json.room;
    assert.deepEqual(state.combat.teamBySeat,[0,1,0,1]);
    assert.equal(state.combat.mode,"duel");
    const seatByPlayer=new Map(state.seats.map((s:{seat:number;playerId:number})=>[s.playerId,s.seat]));
    assert.equal(Number(seatByPlayer.get(a.id))%2,Number(seatByPlayer.get(b.id))%2);
    assert.equal(Number(seatByPlayer.get(c.id))%2,Number(seatByPlayer.get(d.id))%2);
    assert.notEqual(Number(seatByPlayer.get(a.id))%2,Number(seatByPlayer.get(c.id))%2);
    assert.equal((await read(outsider,code)).status,403);
    assert.equal((await action(c,pairB,"queue")).json.room.code,code);
    const startingDuel=state.seats.find((s:{seat:number})=>s.seat===0);
    await certifyAttack(code,identities.find(p=>p.id===startingDuel.playerId)!,0,2,1);
    for(const member of [a,b,c,d]) {
      const view=(await read(member,code)).json.room;
      for(const seat of view.combat.seats) {
        if(seat.seat!==view.viewerSeat) assert.equal(seat.hand,undefined,"Teammates cannot see private hands");
      }
    }

    const arch=(await create(e,"archenemy")).json.code;
    assert.equal((await list(outsider)).json.rooms.find((r:{code:string})=>r.code===arch).mode,"archenemy");
    for(const player of [f,g,h]) assert.equal((await action(player,arch,"join",loadout)).status,200);
    for(const player of [e,f,g,h]) assert.equal((await action(player,arch,"ready")).status,200);
    assert.equal((await read(e,arch)).json.room.archenemySeat,null);
    const [start1,start2]=await Promise.all([action(e,arch,"start",{archenemySeat:0}),action(e,arch,"start",{archenemySeat:1})]);
    assert.deepEqual([start1.status,start2.status].sort(),[200,409]);
    const views=await Promise.all([e,f,g,h].map(p=>read(p,arch)));
    const archSeat=views[0].json.room.archenemySeat;
    assert.ok([0,1,2,3].includes(archSeat));
    assert.ok(views.every(v=>v.json.room.archenemySeat===archSeat));
    assert.equal(views[0].json.room.combat.teamBySeat.filter((team:number)=>team===0).length,1);
    assert.equal(views[0].json.room.combat.teamBySeat[archSeat],0);
    const coalition=([0,1,2,3] as const).filter(seat=>seat!==archSeat);
    const actorId=views[0].json.room.seats.find((s:{seat:number})=>s.seat===coalition[0]).playerId;
    await certifyAttack(arch,identities.find(p=>p.id===actorId)!,coalition[0],coalition[1],archSeat);
    const draws=Array.from({length:256},chooseArchenemySeat);
    assert.equal(new Set(draws).size,4);
    assert.throws(()=>interleaveDuelPairs([{seat:0,ready:true,playerId:1},{seat:2,ready:true,playerId:2}],
      [{seat:0,ready:true,playerId:1},{seat:2,ready:true,playerId:3}]));
    const normal=(await create(outsider)).json;
    assert.equal(normal.mode,"normal");
    assert.equal(normal.rules.mode,undefined);
    assert.equal((await action(outsider,normal.code,"queue")).status,409);
    await db.update(commanderRooms).set({expiresAt:new Date(Date.now()-1000)}).where(eq(commanderRooms.code,arch));
    assert.equal((await active(e)).json.room,null);
    assert.equal((await read(e,arch)).status,409);
    assert.equal((await create(e,"duel")).status,200);
    console.log("Commander matchmaking PostgreSQL handler certification PASS: private invitations, loadouts and identities, ready/cancel, concurrent queue+retry, persistent reconnect, interleaved teams, random role consistency, allied attack rejection and opponent acceptance, private hands, normal isolation, expiry.");
  } finally { await pool.end(); }
}

run().catch(error=>{ console.error(error); process.exitCode=1; });
