/** lib/mb/shows.ts — worlds 5 and 6 in order: the Night Carnival (fair.ts) and the Steam Works (steam.ts), with their two great moments from moments.ts. */
import { rollercoaster, machine } from "./moments"; import type { Level } from "./make";
import { bigtop, bigwheel, cannons, dodgems, lanterns, mirrors, ringmaster } from "./fair"; import { boiler, clockwork, copperyard, craneyard, greatboiler, longbelt, pipes } from "./steam";
export const SHOWS = (): Level[] => [lanterns(), bigwheel(), bigtop(), dodgems(), mirrors(), cannons(), rollercoaster(), ringmaster(), copperyard(), longbelt(), pipes(), clockwork(), machine(), boiler(), craneyard(), greatboiler()];
