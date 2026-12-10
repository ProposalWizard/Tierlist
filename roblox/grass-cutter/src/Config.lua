-- Config (ModuleScript in ReplicatedStorage.GrassCutter)
-- Every number you might want to tweak lives here. The pacing follows the
-- "clean everything" simulators (Sweep The Moon, Chop A Forest, Drink the
-- Ocean): fill your bag, empty it for cash, buy a better tool, clear the
-- whole area, move on. See docs in README.md.
local Config = {}

---------------------------------------------------------------- world
-- How many Roblox studs make one real metre (before each ground's own
-- MEGA SCALE from Clubs.lua: tiny grounds ~0.55x, Old Trafford ~2.2x).
Config.STUDS_PER_METRE = 3

-- "terrain": Roblox's own swaying grass far away + real 3D blades close up.
-- "blocks":  flat blocks only (for very weak devices).
Config.GRASS_STYLE = "terrain"
Config.GRASS_LENGTH = 1
-- Uncut grass stands on a raised turf this thick; cutting drops it to stripes.
Config.TURF_HEIGHT = 1.4
Config.CELL_METRES = 0.75 -- "blocks" style only

-- Real 3D blades drawn around you (the close-up "real grass").
Config.BLADES = {
	radius = 34,        -- studs around you that get full blades
	perCell = 9,        -- blades in each 4x4 square
	height = { 1.6, 3.0 }, -- blade height above the turf, studs
	sway = true,
}

Config.END_MARGIN_METRES = 4
Config.SIDE_MARGIN_METRES = 3
Config.BLADES_PER_SQ_METRE = 20000
Config.MAX_ROWS = 140      -- tallest a stand can get (rows of seats)
Config.GOLDEN_SHARE = 0.004 -- share of squares that are golden turf

---------------------------------------------------------------- server and admin
-- Who sees the ADMIN panel (pick any ground, free cash, finish a ground...).
-- The game's owner and anyone testing in Studio always do. Add Roblox user
-- ids here for others, e.g. {12345678}.
Config.ADMINS = {}
Config.WEATHER_EVERY = 180
-- After a ground is finished: seconds for the inspection and scout card
-- before the next ground loads on its own (the head groundsman can go sooner).
Config.NEXT_GROUND_DELAY = 25
-- Up to this many players can share one ground (the party). The first one in
-- is the head groundsman: the server plays THEIR career.
Config.PARTY_SIZE = 4

---------------------------------------------------------------- tools
-- action:  "click" = you snip by clicking/tapping the grass (hold to keep
--                    snipping); radius in metres, rate = snips a second.
--          "hold"  = hold the mouse / the MOW button to run it; it uses
--                    power (battery or fuel) and you swap or recharge.
-- bag:     clippings it holds before you must empty it at a skip.
-- power:   seconds of mowing on one battery / tank.
Config.TOOLS = {
	{ name = "Scissors",           action = "click", radius = 0.9, rate = 4,  bag = 40,    power = 0,   speed = 0,  cost = 0,         kind = "hand",    colour = "#C0C6CC", pay = 1 },
	{ name = "Garden shears",      action = "click", radius = 1.7, rate = 3,  bag = 90,    power = 0,   speed = 0,  cost = 150,       kind = "hand",    colour = "#2E7D32", pay = 1 },
	{ name = "Electric push mower",action = "hold",  radius = 1.1,            bag = 220,   power = 60,  speed = 1,  cost = 900,       kind = "push",    colour = "#D32F2F", pay = 1, fuel = "battery" },
	{ name = "Petrol mower",       action = "hold",  radius = 1.5,            bag = 450,   power = 90,  speed = 2,  cost = 6500,      kind = "push",    colour = "#F57C00", pay = 1, fuel = "fuel" },
	{ name = "Pro cylinder mower", action = "hold",  radius = 2.0,            bag = 900,   power = 120, speed = 3,  cost = 40000,     kind = "push",    colour = "#1B5E20", pay = 1.25, fuel = "battery" },
	{ name = "Ride-on mower",      action = "hold",  radius = 2.9,            bag = 2500,  power = 180, speed = 8,  cost = 250000,    kind = "rideon",  colour = "#FBC02D", pay = 1.25, fuel = "fuel" },
	{ name = "Tractor gang mower", action = "hold",  radius = 4.6,            bag = 7000,  power = 240, speed = 11, cost = 2000000,   kind = "tractor", colour = "#2E7D32", pay = 1.4, fuel = "fuel" },
	{ name = "Mega harvester",     action = "hold",  radius = 8,              bag = 25000, power = 300, speed = 14, cost = 18000000,  kind = "tractor", colour = "#E53935", pay = 1.6, fuel = "fuel" },
}
-- How far from you a click tool can reach (studs).
Config.CLICK_REACH = 14

---------------------------------------------------------------- upgrades (cash)
-- cost = base * growth^(level-1). Cheap and many (Chop A Forest style nodes).
Config.UPGRADE_ORDER = { "Sharp", "Bag", "Power", "Speed", "Pay", "Snip" }
Config.UPGRADES = {
	Sharp = { name = "Sharper blades", icon = "🔪", base = 45, growth = 1.30, max = 30, desc = "+6% cutting size" },
	Bag   = { name = "Bigger bag",     icon = "🎒", base = 30, growth = 1.27, max = 40, desc = "+25% bag space" },
	Power = { name = "Bigger battery", icon = "🔋", base = 70, growth = 1.30, max = 30, desc = "+20% mowing time" },
	Speed = { name = "Faster legs",    icon = "👟", base = 40, growth = 1.32, max = 20, desc = "+1.5 walk speed" },
	Pay   = { name = "Better contract",icon = "💷", base = 90, growth = 1.36, max = 40, desc = "+15% pay" },
	Snip  = { name = "Quick hands",    icon = "✂️", base = 25, growth = 1.30, max = 20, desc = "+10% snips a second" },
}
function Config.upgradeCost(key, level)
	local u = Config.UPGRADES[key]
	return math.floor(u.base * (u.growth ^ (level - 1)) + 0.5)
end

---------------------------------------------------------------- perks (stars)
-- Stars come from golden turf, section clears, grades and the Mole King.
-- Perks are permanent and survive a new season.
Config.PERK_ORDER = { "Green", "Pockets", "Lucky", "Legs" }
Config.PERKS = {
	Green   = { name = "Green fingers", icon = "🌱", base = 5,  growth = 1.5, max = 15, desc = "+10% pay forever" },
	Pockets = { name = "Deep pockets",  icon = "👖", base = 4,  growth = 1.5, max = 15, desc = "+15% bag forever" },
	Lucky   = { name = "Lucky turf",    icon = "🍀", base = 6,  growth = 1.6, max = 10, desc = "+30% golden turf pay" },
	Legs    = { name = "Marathon legs", icon = "🏃", base = 5,  growth = 1.6, max = 10, desc = "+1 walk speed forever" },
}
function Config.perkCost(key, level)
	local u = Config.PERKS[key]
	return math.floor(u.base * (u.growth ^ (level - 1)) + 0.5)
end

---------------------------------------------------------------- the maths
local function tool(i) return Config.TOOLS[i or 1] or Config.TOOLS[1] end
function Config.cutRadiusMetres(d)
	return tool(d.Tool).radius * (1 + 0.06 * ((d.Up.Sharp or 1) - 1))
end
function Config.bagSize(d)
	local base = tool(d.Tool).bag
	return math.floor(base * (1 + 0.25 * ((d.Up.Bag or 1) - 1)) * (1 + 0.15 * ((d.Perk.Pockets or 1) - 1)))
end
function Config.powerSeconds(d)
	return tool(d.Tool).power * (1 + 0.2 * ((d.Up.Power or 1) - 1))
end
function Config.walkSpeed(d)
	return 16 + 1.5 * ((d.Up.Speed or 1) - 1) + ((d.Perk.Legs or 1) - 1) + tool(d.Tool).speed
end
function Config.snipRate(d)
	return (tool(d.Tool).rate or 3) * (1 + 0.1 * ((d.Up.Snip or 1) - 1))
end
-- Pay for one square of grass on ground number i (1 = the first League Two
-- ground). Rises 4.5% a ground, so the top flight pays ~50x the bottom.
function Config.groundPay(i)
	return 1.045 ^ ((i or 1) - 1)
end
function Config.payMultiplier(d)
	return (1 + 0.15 * ((d.Up.Pay or 1) - 1))
		* (1 + 0.10 * ((d.Perk.Green or 1) - 1))
		* tool(d.Tool).pay
		* (1 + 1.0 * (d.Season - 1))          -- each new season pays double, triple...
		* (0.5 + (d.Rating or 40) / 100)      -- a better reputation, a better wage
end

---------------------------------------------------------------- ratings and grades
-- After every ground an inspector grades your work against a par time.
Config.START_RATING = 40
Config.GRADES = {
	{ letter = "S", under = 0.8, rating = 3,   stars = 10, colour = "#FFD54F", words = "Immaculate. The best pitch I've ever seen." },
	{ letter = "A", under = 1.1, rating = 2,   stars = 6,  colour = "#81C784", words = "Lovely stripes. Quick work." },
	{ letter = "B", under = 1.6, rating = 1,   stars = 4,  colour = "#4FC3F7", words = "A good, honest job." },
	{ letter = "C", under = 2.4, rating = 0.5, stars = 2,  colour = "#FFB74D", words = "It'll do. Took a while." },
	{ letter = "D", under = math.huge, rating = 0.2, stars = 1, colour = "#E57373", words = "Every blade's cut... eventually." },
}
-- Signing fee from the next club = this many squares of its grass at its pay.
Config.SIGNING_FEE_CELLS = 400

---------------------------------------------------------------- the pitch
Config.PITCH_CONDITION = {
	["Cup Final"]      = { puddles = 0, mud = 0, bumps = 0,  lines = 0, goals = 0, dry = 0 },
	["Premier League"] = { puddles = 0, mud = 0, bumps = 2,  lines = 0, goals = 0, dry = 1 },
	["Championship"]   = { puddles = 2, mud = 1, bumps = 4,  lines = 2, goals = 0, dry = 2 },
	["League One"]     = { puddles = 5, mud = 3, bumps = 7,  lines = 4, goals = 1, dry = 3 },
	["League Two"]     = { puddles = 8, mud = 5, bumps = 9,  lines = 6, goals = 2, dry = 4 },
}
Config.JOB_PAY = { puddle = 60, mud = 90, bump = 40, line = 50, goal = 250, dry = 50 } -- in squares of grass
Config.SECTION_BONUS = 0.3   -- clearing a section pays 30% of its squares again
Config.SECTION_STARS = 1
Config.GOLDEN_PAY = 25       -- a golden square pays 25 normal squares and a star
-- The Mole King: when the last blade falls, moles pop up. Bonk them all.
Config.MOLES = { ["League Two"] = 6, ["League One"] = 8, ["Championship"] = 10, ["Premier League"] = 12, ["Cup Final"] = 16 }
Config.MOLE_STARS = 3

Config.MAX_FANS = 5000
Config.FAN_FILL = { ["Cup Final"] = 1, ["Premier League"] = 0.95, ["Championship"] = 0.8, ["League One"] = 0.6, ["League Two"] = 0.45 }

---------------------------------------------------------------- daily reward
-- Come back each day: day 1..7 of a streak, then it stays at day 7.
Config.DAILY = { cashSquares = 150, stars = 2 } -- times the streak day

---------------------------------------------------------------- monetisation
-- Make each Game Pass on create.roblox.com (your game -> Monetization ->
-- Passes), then paste its id here. 0 = the pass is off and hidden.
-- Suggested prices are what the top "clean everything" games charge.
Config.PASSES = {
	DoubleCash   = { id = 0, name = "2x Cash",          icon = "💷", price = "449 R$", desc = "Every pound you earn is doubled" },
	SellAnywhere = { id = 0, name = "Sell Anywhere",    icon = "🗑", price = "149 R$", desc = "Empty your bag from anywhere (press Q)" },
	InfiniteBag  = { id = 0, name = "Bottomless Bag",   icon = "🎒", price = "99 R$",  desc = "x3 bag space on every tool" },
	EndlessPower = { id = 0, name = "Endless Battery",  icon = "🔋", price = "299 R$", desc = "Your mower never runs flat" },
}
-- Developer products (bought again and again): id 0 = off.
Config.PRODUCTS = {
	StarPack = { id = 0, name = "25 Stars", icon = "⭐", stars = 25 },
}

---------------------------------------------------------------- sounds
-- Built-in sounds by default. For a real mower engine and a crowd, find one
-- in Studio's Toolbox (Audio tab: "lawn mower", "crowd cheer"), right-click
-- it, Copy Asset ID and paste it here as "rbxassetid://123".
Config.SOUNDS = {
	mower = "",
	crowd = "",
	music = "",
	complete = "rbxasset://sounds/electronicpingshort.wav",
	snip = "rbxasset://sounds/swordslash.wav",
	cash = "rbxasset://sounds/electronicpingshort.wav",
	splash = "rbxasset://sounds/impact_water.mp3",
	job = "rbxasset://sounds/electronicpingshort.wav",
	bonk = "rbxasset://sounds/swordlunge.wav",
	click = "rbxasset://sounds/button.wav",
}

return Config
