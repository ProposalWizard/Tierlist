-- Config (ModuleScript in ReplicatedStorage.GrassCutter)
-- Every number you might want to tweak lives here.
local Config = {}

-- World scale: how many Roblox studs make one real metre.
-- A Roblox character is about 5 studs tall, so 3 studs a metre keeps a
-- 105 m pitch at 315 studs: big enough to feel like a real ground.
Config.STUDS_PER_METRE = 3

-- How the long grass is drawn.
--   "terrain": Roblox's own swaying 3D grass blades (the real-grass look).
--               Each cut square is 4 studs (about 1.3 m), the terrain grid size.
--   "blocks":  short flat blocks, smaller squares; use if terrain grass is
--               off on a device or you want finer cutting.
Config.GRASS_STYLE = "terrain"
-- Blade length of the terrain grass, 0.1 to 1 (1 = longest, most "uncut").
Config.GRASS_LENGTH = 1
-- Uncut grass stands on a raised turf this many studs thick; mowing takes it
-- down to the short stripes. Keep at 1.5 or below so players can step onto it.
Config.TURF_HEIGHT = 1.4
-- Square size in metres for "blocks" style (0.75 = about 17,000 squares).
Config.CELL_METRES = 0.75

-- Grass outside the white lines (metres) that also has to be cut.
Config.END_MARGIN_METRES = 4
Config.SIDE_MARGIN_METRES = 3

-- Estimated real blades of grass per square metre, only for the big
-- "blades cut" counter (a real pitch has tens of thousands per square metre).
Config.BLADES_PER_SQ_METRE = 20000

-- First stadium the server loads (club id from Clubs.lua).
-- nil = start at the bottom of League Two and climb the pyramid.
Config.START_CLUB = nil

-- Seconds of celebration before the next stadium loads.
Config.NEXT_STADIUM_DELAY = 12

-- Who may pick the stadium from the Stadiums menu.
-- The game's owner and anyone testing in Studio always can.
-- Put extra Roblox user ids here, e.g. {12345678}.
Config.ADMINS = {}
-- true = every player can pick (good for a private server with friends).
Config.ANYONE_CAN_PICK = false

-- Weather changes this often (seconds).
Config.WEATHER_EVERY = 180

-- Your cutting tool. You start with scissors; each one is bought once.
-- radius = metres either side of the cutting point. speed = extra walk speed.
Config.TOOLS = {
	{ name = "Scissors",          radius = 0.35, speed = 0,  cost = 0,        kind = "hand",    colour = "#C0C6CC" },
	{ name = "Garden shears",     radius = 0.6,  speed = 0,  cost = 120,      kind = "hand",    colour = "#2E7D32" },
	{ name = "Push mower",        radius = 0.9,  speed = 1,  cost = 900,      kind = "push",    colour = "#D32F2F" },
	{ name = "Petrol mower",      radius = 1.3,  speed = 2,  cost = 6000,     kind = "push",    colour = "#F57C00" },
	{ name = "Pro cylinder mower",radius = 1.8,  speed = 3,  cost = 35000,    kind = "push",    colour = "#1B5E20" },
	{ name = "Ride-on mower",     radius = 2.6,  speed = 7,  cost = 200000,   kind = "rideon",  colour = "#FBC02D" },
	{ name = "Tractor gang mower",radius = 4.2,  speed = 10, cost = 1500000,  kind = "tractor", colour = "#2E7D32" },
	{ name = "Mega harvester",    radius = 7.5,  speed = 12, cost = 12000000, kind = "tractor", colour = "#E53935" },
}

-- Upgrades: level 1 is free. cost = base * growth^(level-1)
Config.UPGRADES = {
	Size  = { name = "Sharper blades", base = 40, growth = 1.45, max = 25 },
	Speed = { name = "Speed",       base = 30,  growth = 1.50, max = 20 },
	Cash  = { name = "Cash per cut",base = 60,  growth = 1.60, max = 30 },
}
function Config.cutRadiusMetres(level, tool)
	local t = Config.TOOLS[tool or 1] or Config.TOOLS[1]
	return t.radius * (1 + 0.06 * (level - 1))
end
function Config.walkSpeed(level) return 16 + 1.5 * (level - 1) end
function Config.cashMultiplier(level) return 1 + 0.3 * (level - 1) end
function Config.upgradeCost(key, level)
	local u = Config.UPGRADES[key]
	return math.floor(u.base * (u.growth ^ (level - 1)) + 0.5)
end

-- How rough each division's pitch is. Lower leagues: more puddles to drain,
-- mud to re-turf (it slows you down), bumps to flatten, faded lines to
-- repaint and broken goals to fix. A ground is only finished when every job
-- AND every blade is done.
Config.PITCH_CONDITION = {
	["Premier League"] = { puddles = 0, mud = 0, bumps = 2,  lines = 0, goals = 0 },
	["Championship"]   = { puddles = 2, mud = 1, bumps = 4,  lines = 2, goals = 0 },
	["League One"]     = { puddles = 5, mud = 3, bumps = 7,  lines = 4, goals = 1 },
	["League Two"]     = { puddles = 9, mud = 5, bumps = 10, lines = 7, goals = 2 },
}
-- Pay for each job, in "squares of grass" (multiplied like grass pay).
Config.JOB_PAY = { puddle = 60, mud = 90, bump = 40, line = 50, goal = 250 }

-- Fans in the seats (drawn on each player's device only).
Config.MAX_FANS = 3500
Config.FAN_FILL = { ["Premier League"] = 0.95, ["Championship"] = 0.8, ["League One"] = 0.6, ["League Two"] = 0.45 }

-- Cash per cell, by division (bigger grounds pay more).
Config.DIVISION_PAY = {
	["League Two"] = 1, ["League One"] = 1.5, ["Championship"] = 2, ["Premier League"] = 3,
}

-- Finishing a stadium pays everyone in the server this many cells' worth.
Config.COMPLETE_BONUS_CELLS = 1500

-- Optional sounds. Find one in Studio's Toolbox (Audio tab, e.g. search
-- "lawn mower"), right-click it, Copy Asset ID, paste it as "rbxassetid://123".
-- The defaults are sounds built into every Roblox install.
Config.SOUNDS = {
	mower = "",                                        -- loops while you mow (add your own)
	complete = "rbxasset://sounds/electronicpingshort.wav", -- played as a rising jingle
	cut = "rbxasset://sounds/swordslash.wav",          -- the snip, pitched up
	cash = "rbxasset://sounds/electronicpingshort.wav",
	splash = "rbxasset://sounds/impact_water.mp3",     -- draining a puddle
	job = "rbxasset://sounds/electronicpingshort.wav",
	crowd = "",                                        -- crowd cheer (add your own)
}

return Config
