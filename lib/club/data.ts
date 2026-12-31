/**
 * THE CLUB BUILDER'S ONE TABLE. Every limit, price, time and pay is here and nowhere else
 * (how many squares each thing covers is FOOT in view-api.ts, because the models are made to it).
 * Tune it with: npx tsx tests/club/econ.mts
 * Lists written [a, b, c] run by level: the first number is for level 1.
 */
import { FOOT, LAND, type Building as AnyBuilding, type Clutter, type Player } from "./view-api";
export { FOOT, LAND };
export type Coin = "cash" | "talent";
export type Price = { cash?: number; talent?: number; tickets?: number };
export type BuildingId = Extract<AnyBuilding, "stadium" | "turnstiles" | "pies" | "shop" | "tickets" | "scout" | "academy" | "vault" | "training" | "changing" | "cannon" | "sprinkler" | "floodlight" | "keeper" | "wall" | "hut" | "statue">;
export type ClearId = Clutter;
export type PlayerId = Extract<Player, "sunday" | "winger" | "centrehalf">;
export type Group = "cash" | "talent" | "team" | "defend" | "looks";

const S = 1, M = 60, H = 3600;

/**
 * YOUR LAND, piece by piece: what the next piece is called, how many squares wide the club is once you have it,
 * what it costs and the stadium it needs. It starts small on purpose: getting bigger is something you buy.
 */
export const LANDS: { name: string; wide: number; cost: number; needs: number }[] = [
  { name: "The park", wide: 22, cost: 0, needs: 1 }, { name: "The allotments", wide: 28, cost: 300, needs: 2 }, { name: "The rec", wide: 34, cost: 8000, needs: 3 }, { name: "The scrapyard", wide: 40, cost: 30000, needs: 4 },
  { name: "The old railway", wide: 44, cost: 55000, needs: 4 }, { name: "The farmer's field", wide: 48, cost: 90000, needs: 5 }, { name: "The gasworks", wide: 52, cost: 170000, needs: 6 }, { name: "The riverbank", wide: 56, cost: 300000, needs: 7 },
  { name: "The airfield", wide: 60, cost: 480000, needs: 8 }, { name: "The whole town", wide: 64, cost: 700000, needs: 9 },
];
/** How wide the other clubs' grounds are, by the level of their stadium. */
export const THEIR_LAND = [22, 28, 34, 40, 42, 42, 42, 42, 42, 42];
export const TOP_STADIUM = 10;
/** What the ground is at each level, as people would say it. */
export const STADIUM_NAMES = ["The park pitch", "Railings and a stand", "The tin-roof terrace", "Two proper stands", "Four stands and gates", "The old First Division ground", "Double decker", "Glass all the way round", "The glowing bowl", "The biggest stadium in the world"];

export interface Batch { name: string; secs: number; pay: number[] }
export interface BuildingDef {
  name: string; group: Group; about: string;
  /** What it is paid in, and the price and time to reach each level. */
  coin: Coin | "tickets"; cost: number[]; secs: number[];
  /** The stadium level each of its levels needs. */
  needs: number[];
  /** How many you may have at stadium level 1 to 10. */
  limit: number[];
  /** Fills up by itself: how much an hour, and how much it can hold. */
  flow?: { coin: Coin; hour: number[]; holds: number[] };
  /** Does a job over and over; you choose the short one or the long one. */
  batch?: { coin: Coin; short: Batch; long: Batch };
  /** Lets you keep more. */
  store?: { coin: Coin; adds: number[] };
  /** Earns more within two squares of one of these. */
  likes?: { near: BuildingId; more: number };
  /** Makes the cash buildings within three squares earn more. */
  cheer?: number[];
  /** Room for players. */
  room?: number[];
}

const EIGHT = [1, 1, 2, 2, 3, 4, 5, 7], TEAM = [1, 2, 2, 3, 4, 5, 6, 8], LATE = [2, 2, 3, 4, 5, 6, 7, 9];

export const BUILDINGS: Record<BuildingId, BuildingDef> = {
  stadium: {
    name: "Stadium", group: "looks", about: "The heart of the club. Every level opens more to build, and more land you can buy.",
    coin: "cash", cost: [0, 600, 38000, 150000, 280000, 580000, 1000000, 1600000, 2200000, 3000000], secs: [0, 60 * S, 6 * H, 18 * H, 24 * H, 36 * H, 48 * H, 60 * H, 72 * H, 96 * H], needs: [1, 1, 2, 3, 4, 5, 6, 7, 8, 9], limit: [1, 1, 1, 1, 1, 1, 1, 1, 1, 1],
  },
  turnstiles: {
    name: "Turnstiles", group: "cash", about: "Fans pay to come in, all day long.",
    coin: "talent", cost: [60, 150, 1800, 9000, 26000, 48000, 120000, 300000], secs: [10 * S, 40 * S, 12 * M, 1 * H, 3 * H, 8 * H, 16 * H, 30 * H], needs: EIGHT, limit: [2, 3, 4, 5, 5, 6, 6, 7, 7, 8],
    flow: { coin: "cash", hour: [2400, 3000, 3600, 4200, 5000, 6000, 7200, 8600], holds: [200, 700, 2600, 6000, 12000, 22000, 36000, 56000] },
  },
  pies: {
    name: "Pie stand", group: "cash", about: "A quick tray now or a full oven for later. Sells more beside the turnstiles.",
    coin: "talent", cost: [80, 200, 1600, 7500, 21000, 40000, 105000, 260000], secs: [12 * S, 45 * S, 10 * M, 50 * M, 2 * H, 5 * H, 14 * H, 26 * H], needs: EIGHT, limit: [1, 2, 2, 3, 4, 4, 5, 5, 6, 6],
    batch: { coin: "cash", short: { name: "Quick tray", secs: 2 * M, pay: [100, 150, 220, 310, 420, 560, 750, 1000] }, long: { name: "Full oven", secs: 30 * M, pay: [600, 900, 1400, 2100, 3000, 4200, 6000, 8500] } },
    likes: { near: "turnstiles", more: 0.25 },
  },
  shop: {
    name: "Club shop", group: "cash", about: "Shirts and scarves. The big delivery sells while you sleep. Does best beside the stadium.",
    coin: "talent", cost: [1500, 5000, 14000, 32000, 65000, 130000, 220000, 380000], secs: [5 * M, 40 * M, 6 * H, 7 * H, 9 * H, 16 * H, 24 * H, 36 * H], needs: LATE, limit: [0, 1, 1, 2, 2, 3, 3, 4, 4, 4],
    batch: { coin: "cash", short: { name: "Scarf stall", secs: 1 * H, pay: [2000, 3000, 4500, 6500, 9000, 12000, 15500, 20000] }, long: { name: "Big delivery", secs: 8 * H, pay: [9000, 13500, 20000, 29000, 40000, 54000, 72000, 95000] } },
    likes: { near: "stadium", more: 0.25 },
  },
  tickets: {
    name: "Ticket office", group: "cash", about: "Keeps your cash. Bigger office, more you can hold.",
    coin: "talent", cost: [120, 300, 1800, 6500, 18000, 38000, 110000, 260000], secs: [10 * S, 40 * S, 12 * M, 1 * H, 3 * H, 8 * H, 16 * H, 30 * H], needs: EIGHT, limit: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4],
    store: { coin: "cash", adds: [1500, 4000, 12000, 28000, 60000, 120000, 240000, 450000] },
  },
  scout: {
    name: "Scout hut", group: "talent", about: "Scouts watch every park game and bring back talent. Better beside the training pitch.",
    coin: "cash", cost: [100, 180, 1800, 9000, 26000, 48000, 120000, 300000], secs: [10 * S, 40 * S, 12 * M, 1 * H, 3 * H, 8 * H, 16 * H, 30 * H], needs: EIGHT, limit: [1, 2, 3, 4, 4, 5, 5, 6, 6, 7],
    flow: { coin: "talent", hour: [2400, 3000, 3600, 4200, 5000, 6000, 7200, 8600], holds: [200, 700, 2600, 6000, 12000, 22000, 36000, 56000] },
    likes: { near: "training", more: 0.25 },
  },
  academy: {
    name: "Academy", group: "talent", about: "Local kids learn the game. A morning session or a full day. Better beside the training pitch.",
    coin: "cash", cost: [2500, 8000, 20000, 40000, 75000, 140000, 230000, 400000], secs: [10 * M, 6 * H, 6 * H, 7 * H, 10 * H, 16 * H, 24 * H, 36 * H], needs: LATE, limit: [0, 1, 1, 2, 2, 2, 3, 3, 3, 3],
    batch: { coin: "talent", short: { name: "Morning session", secs: 30 * M, pay: [1500, 2200, 3200, 4600, 6500, 9000, 12000, 16000] }, long: { name: "Full day", secs: 8 * H, pay: [10000, 15000, 22000, 32000, 45000, 60000, 80000, 105000] } },
    likes: { near: "training", more: 0.25 },
  },
  vault: {
    name: "Trophy vault", group: "talent", about: "Talent wants to be round silverware. Bigger vault, more you can hold.",
    coin: "cash", cost: [150, 300, 1800, 6500, 18000, 38000, 110000, 260000], secs: [10 * S, 40 * S, 12 * M, 1 * H, 3 * H, 8 * H, 16 * H, 30 * H], needs: EIGHT, limit: [1, 1, 2, 2, 2, 3, 3, 3, 4, 4],
    store: { coin: "talent", adds: [1500, 4000, 12000, 28000, 60000, 120000, 240000, 450000] },
  },
  training: {
    name: "Training pitch", group: "team", about: "Turns talent into players for your away days.",
    coin: "cash", cost: [150, 2000, 7000, 20000, 45000, 110000, 210000, 380000], secs: [20 * S, 20 * M, 6 * H, 7 * H, 9 * H, 16 * H, 24 * H, 36 * H], needs: TEAM, limit: [1, 1, 1, 2, 2, 2, 3, 3, 3, 3],
  },
  changing: {
    name: "Changing rooms", group: "team", about: "A peg for every player. More pegs, bigger squad.",
    coin: "cash", cost: [120, 1800, 6500, 18000, 42000, 100000, 200000, 360000], secs: [20 * S, 20 * M, 6 * H, 7 * H, 9 * H, 16 * H, 24 * H, 36 * H], needs: TEAM, limit: [1, 1, 2, 2, 2, 2, 3, 3, 3, 3],
    room: [10, 16, 22, 28, 34, 40, 46, 52],
  },
  cannon: {
    name: "Ball cannon", group: "defend", about: "Fires footballs at anyone who turns up uninvited.",
    coin: "cash", cost: [150, 1500, 6000, 18000, 40000, 95000, 190000, 350000], secs: [15 * S, 6 * M, 6 * H, 7 * H, 8 * H, 14 * H, 22 * H, 34 * H], needs: TEAM, limit: [1, 2, 3, 4, 4, 5, 6, 6, 7, 8],
  },
  sprinkler: {
    name: "Sprinkler", group: "defend", about: "Soaks the grass and slows visitors down.",
    coin: "cash", cost: [1000, 3000, 8000, 20000, 40000, 85000, 170000, 320000], secs: [2 * M, 40 * M, 1 * H, 6 * H, 7 * H, 9 * H, 20 * H, 32 * H], needs: LATE, limit: [0, 2, 3, 4, 4, 4, 5, 5, 6, 6],
  },
  floodlight: {
    name: "Floodlight", group: "defend", about: "Cannons and keepers near it see further and fire faster.",
    coin: "cash", cost: [9000, 18000, 34000, 60000, 100000, 170000, 260000, 400000], secs: [20 * M, 2 * H, 6 * H, 7 * H, 9 * H, 14 * H, 22 * H, 32 * H], needs: [3, 3, 4, 5, 6, 7, 8, 9], limit: [0, 0, 1, 1, 2, 2, 3, 3, 4, 4],
  },
  keeper: {
    name: "Keeper's goal", group: "defend", about: "Slow, but throws a long way, and always at their biggest man.",
    coin: "cash", cost: [25000, 45000, 75000, 120000, 180000, 260000, 360000, 480000], secs: [1 * H, 6 * H, 8 * H, 10 * H, 14 * H, 20 * H, 28 * H, 36 * H], needs: [4, 4, 5, 6, 7, 8, 9, 10], limit: [0, 0, 0, 1, 1, 1, 2, 2, 3, 3],
  },
  wall: {
    name: "Wall", group: "defend", about: "They go round it, or lose time kicking it down. Drag to lay a line.",
    coin: "cash", cost: [50, 100, 220, 450, 800, 1300, 2000, 3000], secs: [0, 0, 0, 0, 0, 0, 0, 0], needs: [2, 3, 4, 5, 6, 7, 8, 9], limit: [0, 30, 45, 60, 80, 100, 120, 140, 160, 180],
  },
  hut: {
    name: "Builder's hut", group: "looks", about: "One more builder, for good.",
    coin: "tickets", cost: [0], secs: [5 * S], needs: [1], limit: [2, 3, 4, 5, 5, 5, 5, 5, 5, 5],
  },
  statue: {
    name: "Statue", group: "looks", about: "Fans stop for a photo. Cash buildings near it earn more.",
    coin: "cash", cost: [3000, 18000, 90000], secs: [5 * M, 6 * H, 10 * H], needs: [2, 3, 5], limit: [0, 1, 2, 3, 3, 3, 4, 4, 4, 5],
    cheer: [0.1, 0.15, 0.2],
  },
};
export const BUILDING_IDS = Object.keys(BUILDINGS) as BuildingId[];

/** Gold tickets for the second, third, fourth and fifth builder. */
export const HUT_TICKETS = [0, 5, 15, 35, 60];

/** What the club can keep with no ticket office or vault, by stadium level. */
export const BASE_HOLDS = [1500, 12000, 45000, 120000, 250000, 400000, 650000, 950000, 1400000, 2000000];

/** Buildings standing (the stadium not counted) before the stadium can go up to each level, 2 to 10. */
export const STADIUM_WANTS = [0, 7, 13, 19, 25, 29, 33, 37, 41, 45];

export interface ClearDef { name: string; cost: number; secs: number; talent: number; tickets: number }
/** Things in the way. Paid in cash; each one gives a little back. */
export const CLEAR: Record<ClearId, ClearDef> = {
  bush: { name: "Bush", cost: 20, secs: 5, talent: 30, tickets: 0 },
  tree: { name: "Tree", cost: 40, secs: 10, talent: 40, tickets: 1 },
  rocks: { name: "Rocks", cost: 60, secs: 15, talent: 60, tickets: 0 },
  skip: { name: "Skip", cost: 100, secs: 25, talent: 90, tickets: 1 },
  scrap: { name: "Scrap heap", cost: 300, secs: 5 * M, talent: 300, tickets: 2 },
  allotment: { name: "Old allotment", cost: 1500, secs: 6 * H, talent: 3000, tickets: 4 },
};
/** Something new grows this often, up to this many in all. */
export const REGROW = { every: 8 * H, most: 10 };

export interface PlayerDef { name: string; about: string; size: number; cost: number; secs: number; level: number }
export const PLAYERS: Record<PlayerId, PlayerDef> = {
  sunday: { name: "Sunday Leaguer", about: "Cheap, keen, and brings four mates.", size: 1, cost: 25, secs: 0.3, level: 1 },
  winger: { name: "Winger", about: "Quick, and never without his two mates. Goes for the cash.", size: 1, cost: 60, secs: 0.3, level: 2 },
  centrehalf: { name: "Big Centre-Half", about: "Goes in first and takes the knocks.", size: 4, cost: 320, secs: 0.8, level: 3 },
};
export const PLAYER_IDS = Object.keys(PLAYERS) as PlayerId[];

/** One gold ticket finishes this much of a job. */
export const TICKET_SECS = 30 * M;

export const START = { cash: 600, talent: 550, tickets: 5 };

/* ---------- away days ---------- */

/** How a man plays. Distances in squares, times in tenths of a second. `wants` = the buildings he runs at first, `more` = how much harder he hits those. */
export interface KickDef { hp: number; speed: number; range: number; every: number; hurt: number; /** squares a ball travels in a tenth */ pace: number; /** how high it loops */ high: number; wants?: BuildingId[]; more: number; how: string }
export const KICKS: Record<PlayerId, KickDef> = {
  /** Hoofs it at whatever is nearest. */
  sunday: { hp: 60, speed: 3, range: 2.4, every: 10, hurt: 7, pace: 0.8, high: 2.2, more: 1, how: "Nearest thing" },
  /** Sprints past everything to the money and flicks it in low from further out. */
  winger: { hp: 42, speed: 5.6, range: 3.6, every: 6, hurt: 4.5, pace: 1.5, high: 0.5, wants: ["turnstiles", "pies", "shop", "tickets"], more: 2, how: "Cash first" },
  /** Trudges at the defences, stands right up against them and leathers it. */
  centrehalf: { hp: 420, speed: 1.9, range: 1.2, every: 16, hurt: 26, pace: 1.3, high: 0.2, wants: ["cannon", "sprinkler", "keeper"], more: 1.6, how: "Cannons first" },
};
/**
 * THE CAPTAIN. One man, yours from stadium 2, sent on like anybody else. Once a day out he claps his hands (you press him):
 * everyone still on runs and kicks faster for a while and he gets his breath back. He gets better for talent.
 */
export const CAPTAIN = { opens: 2, cost: [0, 2500, 9000, 24000, 52000, 100000, 180000, 300000, 420000], up: 1.16, kick: { hp: 460, speed: 3.4, range: 2, every: 9, hurt: 17, pace: 1.3, high: 0.8, more: 1, how: "Leads from the front" } as KickDef,
  /** tenths of a second it lasts, how much faster they run, how much of the wait between kicks is left, how much of his breath he gets back */ rally: { lasts: 70, run: 1.55, wait: 0.5, heal: 0.4 }, rest: { fine: 0, beaten: 2 * M } };
/** How many come along when you sign one. They count as one in the rules and in the changing rooms. */
export const MATES: Record<PlayerId, number> = { sunday: 5, winger: 3, centrehalf: 1 };
/** What it takes to shut each building at level 1. */
export const SHUTS: Record<BuildingId, number> = { stadium: 420, turnstiles: 110, pies: 110, shop: 170, tickets: 120, scout: 110, academy: 190, vault: 180, training: 150, changing: 130, cannon: 150, sprinkler: 120, floodlight: 120, keeper: 170, wall: 90, hut: 80, statue: 90 };
/** What hits back. Range in squares from the middle, `every` in tenths of a second. */
export const GUARDS: Partial<Record<BuildingId, { range: number; every: number; hurt: number; slows?: number; /** goes for whoever has most left in him, not whoever is nearest */ big?: boolean }>> = { cannon: { range: 8, every: 11, hurt: 20 }, sprinkler: { range: 5.5, every: 0, hurt: 3, slows: 0.5 }, keeper: { range: 11, every: 30, hurt: 70, big: true } };
/** What a floodlight does for cannons and keepers whose middle is this near its own: how much further they reach, and how much of the wait is left. */
export const LIT = { range: 6, further: (level: number) => 1.18 + level * 0.02, wait: (level: number) => 0.82 - level * 0.03 };
/** Kicking through a wall is worth it if the way round is this many squares longer. */
export const ROUND = 9;
/** Seconds a man puts his feet up: after a good day (none: you can always go again), and after being beaten. Waiting is for building, never for playing. */
export const REST = { fine: 0, beaten: 20 };
/** Going back to a club you have beaten on all three counts brings home this much of the usual. */
export const AGAIN = 0.35;
/** Clubs that come to you while you are away: how soon the next one can, after a day they got something and after one they did not. */
export const VISIT = { after: 6 * H, sorry: 14 * H, /** you must have been gone this long */ gone: 30 * M, /** how much of what you have in hand they can take, at most */ takes: 0.08, keeps: 4, /** clubs you must have won a star at first */ won: 3 };
/** How many they bring at each stadium level (your level 1 is left alone). */
export const THEIRS: Record<PlayerId, number>[] = [{ sunday: 0, winger: 0, centrehalf: 0 }, { sunday: 6, winger: 2, centrehalf: 0 }, { sunday: 9, winger: 5, centrehalf: 1 }, { sunday: 12, winger: 7, centrehalf: 2 }, { sunday: 14, winger: 9, centrehalf: 3 }, { sunday: 17, winger: 11, centrehalf: 4 },
  { sunday: 20, winger: 13, centrehalf: 5 }, { sunday: 23, winger: 15, centrehalf: 6 }, { sunday: 26, winger: 17, centrehalf: 7 }, { sunday: 29, winger: 19, centrehalf: 8 }];
/** What you take is gone from them for a while: this long until a cleaned-out club is worth a full visit again. */
export const REFILL = 20 * H;

/* ---------- the league ---------- */
/** Cups are won away and by seeing visitors off, and a few are lost on a bad day. `at` = cups to be in it. */
export const DIVISIONS = [["Sunday League", 0], ["District League", 15], ["County League", 45], ["Regional League", 95], ["National League", 165], ["Third Division", 255], ["Second Division", 365], ["First Division", 500], ["Top Division", 660], ["Champions", 850]].map(([name, at]) => ({ name: name as string, at: at as number }));
/** Cups for each new star at a club on the ladder; for one you already had; for a day with none; for seeing somebody off; for being got at. */
export const CUPS = { fresh: (foe: number) => 5 + Math.floor(foe / 2), again: 1, none: -4, held: 6, got: -5 };
/** Gold tickets the first time you reach a division. */
export const RISE = (division: number) => 2 + division * 2;
/** The kit bag: this many stars away fill it, then it is a day until the next one starts. It holds this much of what your club can keep. */
export const BAG = { stars: 5, every: 20 * H, share: 0.1, tickets: 2 };

/* ---------- home matches ---------- */
/** A match at your place: this often, once you have won away. The gate is this many hours of what your cash buildings make, by goals scored 0 to 3. */
export const MATCH = { every: 4 * H, chances: 3, hours: [0.4, 0.6, 0.8, 1.1], least: 150, tickets: 1 };

/* ---------- your club ---------- */
/** What it is called until you say otherwise, and the colours you can play in. All made up. */
export const CLUB_NAMES = ["Kingsway", "Northgate", "Riverside", "Foxhill", "Ashford Lane", "Millbrook", "Station Road", "Eastfield", "Oakmoor", "Harrow Green"];
export const CLUB_KITS: [string, string][] = [["#d3222a", "#ffffff"], ["#1f63d6", "#ffffff"], ["#5fb8f0", "#ffffff"], ["#f2b90c", "#141414"], ["#f0651a", "#141a2c"], ["#14843f", "#ffffff"], ["#6b2fb3", "#ffffff"], ["#161a22", "#f2f2f2"], ["#7c1230", "#8fc8ee"], ["#e2518f", "#1c1c28"]];
