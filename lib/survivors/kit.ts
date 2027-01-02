/**
 * THE KIT YOU FIND. Everything stacks without end and everybody on the team gets it.
 * Two kinds of stacking: the same again each time, or a chance that climbs and never gets to certain (`climb`).
 * What each one does lives in run.ts; here are the names, the words and how rare they are.
 */
export const RARE = { sunday: 0, pro: 1, world: 2, dodgy: 3 } as const;
export type Rare = keyof typeof RARE;
export const RARES: { id: Rare; name: string; col: string }[] = [{ id: "sunday", name: "Sunday", col: "#dfe9ef" }, { id: "pro", name: "Pro", col: "#4fe07a" }, { id: "world", name: "World class", col: "#ffb52e" }, { id: "dodgy", name: "Dodgy", col: "#b06bff" }];
export interface KitItem { id: string; name: string; says: string; rare: Rare }
const I = (rare: Rare, l: [string, string, string][]): KitItem[] => l.map(([id, name, says]) => ({ id, name, says, rare }));
export const KIT = [
  ...I("sunday", [
    ["studs", "Long studs", "You run faster"],
    ["laces", "New laces", "Every move comes sooner"],
    ["pie", "Half-time pie", "More stamina"],
    ["sponge", "Magic sponge", "You heal when nobody hits you"],
    ["pads", "Shin pads", "Every knock hurts less"],
    ["scarf", "Lucky scarf", "More double hits"],
    ["elbows", "Big elbows", "Hit you, and they get hit back"],
    ["change", "Spare change", "More coins from everybody"],
    ["legs", "Fresh legs", "Hits hard on men nobody has touched"],
    ["cushion", "Whoopee cushion", "Fallen men can burst"],
    ["peel", "Orange peel", "Hits can make them slip over"],
    ["gloves", "Sticky gloves", "Pick up from further away"],
    ["nutmeg", "Nutmeg", "A chance to dodge a knock"],
    ["flare", "Flare in the sock", "Hits can set them alight"],
    ["pump", "Ball pump", "Bigger balls that hit harder"],
    ["board", "Tactics board", "You level up sooner"],
  ]),
  ...I("pro", [
    ["second", "Second ball", "A hit can send out another ball"],
    ["pinball", "Pinball", "Balls bounce on to one more man"],
    ["streak", "Hot streak", "Every man down speeds you up"],
    ["love", "Crowd love", "Every man down heals you a bit"],
    ["roller", "Steamroller", "Run straight through them"],
    ["bottle", "Leaky bottle", "You leave puddles behind you"],
    ["red", "Red card", "Hits can send a man straight off"],
    ["bus", "Team bus", "Blocks a knock every few seconds"],
    ["ballboy", "Ball boy", "Spare balls fly out of you"],
    ["nerve", "Big match nerve", "Hits harder on big men"],
    ["trick", "Trick shot", "Double hits hit even harder"],
    ["wall", "The wall", "Nearly out? Everybody gets shoved off"],
    ["magnet", "Magnet whistle", "Calls every ball to you, again and again"],
  ]),
  ...I("world", [
    ["extra", "Extra man", "One more ball from every shot"],
    ["hand", "Hand of luck", "Every lucky chance gets a second try"],
    ["time", "Extra time", "Get up once after going down"],
    ["screamer", "Screamer", "Every tenth kick is a cannon"],
    ["roar", "Stadium roar", "The crowd knocks everybody over, again and again"],
    ["ice", "Ice in the veins", "Everybody near you slows down"],
  ]),
  ...I("dodgy", [
    ["glass", "Glass boots", "Hit twice as hard. Half the stamina"],
    ["agent", "Dodgy agent", "Twice the coins. Every price goes up"],
    ["muddy", "Muddy ball", "Everything reaches much wider, but slower"],
    ["hot", "Hot-head", "Much faster. Every knock hurts more"],
    ["clock", "Borrowed time", "Kick far more often. Your stamina leaks"],
    ["pants", "Magnet pants", "Hit much harder. They all run at you faster"],
  ]),
] as const satisfies readonly KitItem[];
export const KITS = KIT as readonly KitItem[];
export const KIT_AT = Object.fromEntries(KITS.map((k, i) => [k.id, i])) as Record<string, number>;
const by = (r: Rare) => KITS.map((k, i) => ({ k, i })).filter((q) => q.k.rare === r).map((q) => q.i);
export const POOL: Record<Rare, number[]> = { sunday: by("sunday"), pro: by("pro"), world: by("world"), dodgy: by("dodgy") };
/** a chance that climbs with every one you have and never gets to certain */
export const climb = (each: number, n: number) => 1 - 1 / (1 + each * n);
