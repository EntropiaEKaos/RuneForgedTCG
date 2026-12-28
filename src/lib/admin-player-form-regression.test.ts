import assert from "node:assert/strict";
import { playerAdminPatch } from "../app/admin/studio/player-admin-form";

const original = { name:"Tester", gold:50, dust:25, xp:10, mmr:1000, level:1, recoveryKeyHash:"never send" };
assert.deepEqual(playerAdminPatch(original,{...original,name:"Edited",level:99,recoveryKeyHash:"never expose"}),{
  patch:{name:"Edited"},economy:false
});
assert.deepEqual(playerAdminPatch(original,{...original,gold:"75",economyReason:"  Correction  "}),{
  patch:{gold:75,economyReason:"Correction"},economy:true
});
assert.deepEqual(playerAdminPatch(original,{...original,mmr:"1200",gold:"50"}),{
  patch:{mmr:1200},economy:false
});
assert.throws(()=>playerAdminPatch(original,{...original,gold:0}),/motivo/);
for(const gold of ["", -1, 1.2, Infinity, "wrong", Number.MAX_SAFE_INTEGER+1]) {
  assert.throws(()=>playerAdminPatch(original,{...original,gold,economyReason:"Adjustment"}),/inteiro/);
}
assert.throws(()=>playerAdminPatch(original,{...original,gold:25,economyReason:"x".repeat(201)}),/motivo/);
console.log("Admin player form regression passed");
