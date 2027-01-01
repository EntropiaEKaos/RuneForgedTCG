export const FORGE_CHALLENGE = {
  seed:270101,
  general:"dmc_nerath_duque_do_eclipse",
  deadlineRound:8,
  goals:["play_card","declare_attacker","activate_ability"] as const,
};
type Goal=typeof FORGE_CHALLENGE.goals[number];
export function forgeChallengeProgress(current:readonly Goal[],action:string,round:number):Goal[]{
  if(round>FORGE_CHALLENGE.deadlineRound||!FORGE_CHALLENGE.goals.includes(action as Goal)||current.includes(action as Goal))return [...current];
  return [...current,action as Goal];
}
