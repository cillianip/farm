// Build 350: what is each farmer's own in co-op, in one place, so the host's tab can run a guest's work as them and put
// everything back after. A guest's farmer on the host and the guest's own screen both go through here: anything new a
// farmer carries goes in OWN_KEYS (or is a part of the can) and is theirs everywhere at once.
// pockets, what is held over the head, energy and needs, food effects
export const OWN_KEYS = ['inventory', 'carrying', 'carriedCrate', 'carriedThing', 'carriedChest', 'carriedBirds', 'riding', 'energy', 'energyMax', 'hunger', 'thirst', 'effects', 'meals'];   // Build 431: what you ate lately (a food coma, the hiccups) is yours
// the can: its size is the farm's (bought once, for everyone's can); the rest (how much is in it, how clean) the farmer's
export const CAN_FARM = ['capacity', 'level'];
export const canOwn = can => { const o = {}; for (const k of Object.keys(can || {})) if (!CAN_FARM.includes(k)) o[k] = can[k]; return o; };
const ownCan = own => own.can || { water: own.canWater || 0 };   // before Build 350 only the water was kept
export const canFor = (farmCan, own) => { const c = { ...ownCan(own) }; for (const k of CAN_FARM) c[k] = farmCan?.[k]; return c; };
// a farmer's own things onto the farm in place of the ones there; gives back the call that keeps theirs and puts the farm's back
export function wear(state, own) {
  const keep = {}, can = state.can; for (const k of OWN_KEYS) { keep[k] = state[k]; state[k] = own[k]; } state.can = canFor(can, own);
  return () => { for (const k of OWN_KEYS) { own[k] = state[k]; state[k] = keep[k]; } own.can = canOwn(state.can); delete own.canWater; state.can = can; };
}
// a guest's own screen: the farm as the host sent it, with their own things in it
export function dress(state, own) { for (const k of OWN_KEYS) state[k] = own[k]; state.can = canFor(state.can, own); }
