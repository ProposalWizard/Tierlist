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

-- Upgrades: level 1 is free. cost = base * growth^(level-1)
Config.UPGRADES = {
	Size  = { name = "Mower size",  base = 40,  growth = 1.55, max = 25 },
	Speed = { name = "Speed",       base = 30,  growth = 1.50, max = 20 },
	Cash  = { name = "Cash per cut",base = 60,  growth = 1.60, max = 30 },
}
function Config.cutRadiusMetres(level) return 0.8 + 0.25 * (level - 1) end
function Config.walkSpeed(level) return 16 + 1.5 * (level - 1) end
function Config.cashMultiplier(level) return 1 + 0.3 * (level - 1) end
function Config.upgradeCost(key, level)
	local u = Config.UPGRADES[key]
	return math.floor(u.base * (u.growth ^ (level - 1)) + 0.5)
end

-- Cash per cell, by division (bigger grounds pay more).
Config.DIVISION_PAY = {
	["League Two"] = 1, ["League One"] = 1.5, ["Championship"] = 2, ["Premier League"] = 3,
}

-- Finishing a stadium pays everyone in the server this many cells' worth.
Config.COMPLETE_BONUS_CELLS = 1500

-- Optional sounds. Find one in Studio's Toolbox (Audio tab, e.g. search
-- "lawn mower"), right-click it, Copy Asset ID, paste it as "rbxassetid://123".
Config.SOUNDS = {
	mower = "",      -- loops while you mow
	complete = "",   -- stadium finished
	cut = "",        -- tiny snip, played now and then
}

return Config
