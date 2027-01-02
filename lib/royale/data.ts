/**
 * EVERYTHING IN THE GAME, in one table: buildings, players, calls from the bench. One unit is one square of the map.
 * Numbers by level are arrays: index 0 is level 1.
 */
export const MAP = 40;
export type Kind = "stadium" | "turnstile" | "office" | "scout" | "academy" | "training" | "changing" | "keeper" | "tackle" | "range" | "hut" | "cannon" | "tower" | "sprinkler" | "lobber" | "flag" | "wall";
export type Job = "heart" | "cash" | "talent" | "team" | "defend" | "build";
export interface Thing {
  name: string; says: string; size: number; job: Job; hp: number[]; cost: number[]; pays: "cash" | "talent"; /** seconds to build each level */ time: number[];
  /** how many you may have at stadium level 1, 2, 3 */ most: number[]; makes?: number[]; holds?: number[];
  gun?: { range: number; near?: number; every: number; hit: number[]; splash?: number; slow?: number; fly?: number };
}
export const THINGS: Record<Kind, Thing> = {
  stadium: { name: "Stadium", says: "Break in and you play their team. Each level opens more to build.", size: 8, job: "heart", hp: [1300, 2900, 5200], cost: [0, 900, 3200], pays: "cash", time: [0, 30, 180], most: [1, 1, 1], holds: [1000, 1500, 2500] },
  turnstile: { name: "Turnstiles", says: "Makes cash all day.", size: 3, job: "cash", hp: [150, 220, 320], cost: [120, 260, 700], pays: "talent", time: [5, 15, 60], most: [1, 2, 3], makes: [900, 1500, 2400], holds: [300, 600, 1200] },
  office: { name: "Ticket office", says: "Keeps your cash. Raiders want it.", size: 3, job: "cash", hp: [320, 450, 620], cost: [150, 400, 1000], pays: "talent", time: [5, 20, 90], most: [1, 1, 2], holds: [1000, 2500, 5000] },
  scout: { name: "Scout hut", says: "Finds talent all day.", size: 3, job: "talent", hp: [150, 220, 320], cost: [120, 260, 700], pays: "cash", time: [5, 15, 60], most: [1, 2, 3], makes: [900, 1500, 2400], holds: [300, 600, 1200] },
  academy: { name: "Academy", says: "Keeps your talent. Raiders want it.", size: 3, job: "talent", hp: [320, 450, 620], cost: [150, 400, 1000], pays: "cash", time: [5, 20, 90], most: [1, 1, 2], holds: [1000, 2500, 5000] },
  training: { name: "Training pitch", says: "Signs players for raids. Each level makes them stronger.", size: 4, job: "team", hp: [260, 360, 480], cost: [100, 300, 900], pays: "talent", time: [5, 20, 90], most: [1, 1, 1] },
  changing: { name: "Changing room", says: "More room for players.", size: 4, job: "team", hp: [250, 340, 460], cost: [150, 450, 1100], pays: "talent", time: [5, 25, 120], most: [1, 1, 2] },
  range: { name: "Shooting range", says: "Your shots inside the stadium get better.", size: 3, job: "team", hp: [220, 320, 440], cost: [200, 500, 1300], pays: "talent", time: [10, 30, 120], most: [1, 1, 1] },
  keeper: { name: "Keeper school", says: "Trains your keeper. Smash theirs and their keeper is worse.", size: 3, job: "team", hp: [260, 380, 520], cost: [200, 500, 1300], pays: "talent", time: [10, 30, 120], most: [1, 1, 1] },
  tackle: { name: "Tackle yard", says: "Trains your back line. Smash theirs and they are a man short.", size: 3, job: "team", hp: [260, 380, 520], cost: [200, 500, 1300], pays: "talent", time: [10, 30, 120], most: [0, 1, 1] },
  hut: { name: "Builder's hut", says: "One more job at a time.", size: 2, job: "build", hp: [140], cost: [250], pays: "cash", time: [5], most: [1, 2, 3] },
  cannon: { name: "Ball cannon", says: "Hits one player at a time.", size: 3, job: "defend", hp: [380, 480, 620], cost: [150, 450, 1200], pays: "cash", time: [5, 20, 90], most: [1, 2, 3], gun: { range: 7.5, every: 0.9, hit: [13, 17, 22], fly: 15 } },
  tower: { name: "Keeper tower", says: "Long throw. Sees over everything.", size: 2, job: "defend", hp: [330, 430, 560], cost: [300, 700, 1500], pays: "cash", time: [10, 30, 120], most: [1, 1, 2], gun: { range: 9.5, every: 0.65, hit: [8, 11, 14], fly: 15 } },
  sprinkler: { name: "Sprinkler", says: "Soaks everyone near it. Wet players are slow.", size: 2, job: "defend", hp: [260, 340, 440], cost: [300, 700, 1500], pays: "cash", time: [10, 30, 120], most: [0, 1, 2], gun: { range: 4.2, every: 0.5, hit: [3, 4, 6], slow: 0.5 } },
  lobber: { name: "Lobber", says: "Heavy ball from far off. Hurts a crowd. Blind up close.", size: 3, job: "defend", hp: [380, 480, 620], cost: [500, 1000, 2000], pays: "cash", time: [15, 45, 150], most: [0, 1, 1], gun: { range: 11, near: 4, every: 4, hit: [30, 38, 50], splash: 1.9, fly: 7.5 } },
  flag: { name: "Offside flag", says: "Hidden. The first few who cross it go back to the start.", size: 1, job: "defend", hp: [1], cost: [150], pays: "cash", time: [3], most: [0, 2, 3] },
  wall: { name: "Hoardings", says: "Stops anyone who cannot kick over it.", size: 1, job: "defend", hp: [160, 280, 460], cost: [10, 40, 120], pays: "cash", time: [0, 0, 0], most: [25, 50, 75] },
};
export const KINDS = Object.keys(THINGS) as Kind[];
export const MAX = 3;

export type Lad = "leaguer" | "half" | "header" | "kicker" | "winger";
export interface LadKind { name: string; short: string; says: string; space: number; hp: number; hit: number; every: number; speed: number; range: number; wants: "any" | "defend" | "money" | "wall"; cost: number; /** seconds each to sign */ time: number; /** needs a training pitch of this level */ from: number; /** the same man once he is inside the stadium */ skills: { pace: number; pass: number; shot: number; tackle: number; keep: number } }
/** Cheap crowd, tank, wall breaker, shooter from behind, thief: five jobs, so five different drops. */
export const LADS: Record<Lad, LadKind> = {
  leaguer: { name: "Sunday Leaguer", short: "Leaguer", says: "Boots the nearest thing", space: 1, hp: 50, hit: 9.5, every: 1, speed: 2.5, range: 1.7, wants: "any", cost: 10, time: 1.5, from: 1, skills: { pace: 40, pass: 36, shot: 42, tackle: 20, keep: 5 } },
  half: { name: "Centre-Half", short: "Half", says: "Takes the hits. Defences first", space: 5, hp: 500, hit: 32, every: 1.9, speed: 1.7, range: 0.8, wants: "defend", cost: 70, time: 6, from: 1, skills: { pace: 32, pass: 34, shot: 40, tackle: 60, keep: 5 } },
  header: { name: "Header", short: "Header", says: "Dives through one hoarding", space: 2, hp: 55, hit: 620, every: 1, speed: 3.3, range: 0.5, wants: "wall", cost: 35, time: 3, from: 1, skills: { pace: 44, pass: 30, shot: 46, tackle: 36, keep: 5 } },
  kicker: { name: "Free-Kick Man", short: "Kicker", says: "Bends it over hoardings", space: 2, hp: 54, hit: 23, every: 1.25, speed: 2.1, range: 5.4, wants: "any", cost: 40, time: 3, from: 2, skills: { pace: 44, pass: 60, shot: 66, tackle: 20, keep: 5 } },
  winger: { name: "Winger", short: "Winger", says: "Fast. Goes for the money", space: 2, hp: 70, hit: 17, every: 0.8, speed: 4.3, range: 1.2, wants: "money", cost: 40, time: 3, from: 2, skills: { pace: 72, pass: 50, shot: 50, tackle: 18, keep: 5 } },
};
export const LAD_IDS = Object.keys(LADS) as Lad[];

export type Call = "sponge" | "roar" | "smoke";
export const CALLS: Record<Call, { name: string; says: string; r: number; last: number; from: number }> = {
  sponge: { name: "Sponge", says: "Mends the lads in the ring", r: 3.4, last: 5, from: 1 },
  roar: { name: "Roar", says: "Faster and harder in the ring", r: 3.8, last: 6, from: 1 },
  smoke: { name: "Smoke", says: "Defences in the ring see nothing", r: 3.6, last: 6, from: 2 },
};
/** The same three from the home bench, when somebody raids you. */
export const HELPS: Record<Call, string> = { sponge: "Mends your ground in the ring", roar: "Your guns fire faster in the ring", smoke: "Raiders in the ring see nothing" };
export const CALL_IDS = Object.keys(CALLS) as Call[];
/** Room for players: the stadium's own, and what each changing room adds. */
export const ROOM = [20, 20, 20], ROOM_EACH = [10, 15, 20];
export const at = <T,>(list: T[], level: number): T => list[Math.max(0, Math.min(list.length - 1, level - 1))];

/** TWO JOBS. Raiding is the steady money: cash, talent and cups, but what you take is gone from them for a while. Defending keeps what you have, and a raid you see off yourself is where the talent and the rare things come from. tests/royale/jobs.mts plays both ways and compares. */
export const TILL = { /** how long an emptied rival takes to fill up */ fill: 40 * 60e3, /** never less than this to take */ least: 0.25 };
/** a raid you hold by hand, by stadium level: talent in the kit bag they drop. `some`: the part of it you get if they did get in */
export const HOLD = { talent: [750, 1900, 3700], some: 0.55, cups: 20 };
export const AWAY = { /** gone this long before anybody dares */ after: 30 * 60e3, /** about this long between them */ gap: 4 * 3600e3, most: 3, /** never looks further back than this */ back: 48 * 3600e3, keep: 6, /** how often they win inside when you are not there, and what each level of a school takes off it */ inside: 0.85, school: 0.12, /** how much of a rival's own money lies there on a revenge raid */ back_: 0.6, /** hours of shield by their stars */ shield: [0, 1, 4, 8], /** seconds you have to answer when they are at the gate */ answer: 45 };
/** the free coach for a revenge raid, by stadium level */
export const REVENGE: Record<Lad, number>[] = [{ leaguer: 11, half: 1, header: 2, kicker: 0, winger: 0 }, { leaguer: 9, half: 2, header: 3, kicker: 4, winger: 1 }, { leaguer: 14, half: 4, header: 4, kicker: 7, winger: 2 }];
/** THE RARE THINGS that fall out of a dropped kit bag. Each stands on your ground and does one small job. */
export type Find = "roller" | "boot" | "chair" | "urn" | "cap" | "goat";
export const FINDS: Record<Find, { name: string; says: string; by: number }> = {
  roller: { name: "The Old Roller", says: "Hoardings stand longer", by: 0.15 }, boot: { name: "The Lucky Boot", says: "Cannons and towers hit harder", by: 0.1 }, goat: { name: "The Goat", says: "One more Roar when you defend", by: 1 },
  urn: { name: "The Tea Urn", says: "Turnstiles make more", by: 0.2 }, cap: { name: "The Scout's Cap", says: "Scout huts find more", by: 0.2 }, chair: { name: "The Gaffer's Chair", says: "The stadium stands longer", by: 0.15 },
};
export const FIND_IDS: Find[] = ["boot", "goat", "urn", "roller", "cap", "chair"], /** how full the bar must be for the next: a clean hold fills 2, one where they got in 1 */ FIND_AT = 3;
