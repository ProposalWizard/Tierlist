-- GrassServer (Script in ServerScriptService)
-- The one true game state. Owns the grass, every player's career, bag,
-- battery, cash and stars, the Mole King, the inspector's grade, the scout's
-- offer and the climb from League Two to the Cup Final at Wembley.
--
-- A server is a PARTY of up to Config.PARTY_SIZE players on one ground.
-- The first player in is the HEAD GROUNDSMAN: the server plays their career
-- (their ground, their saved half-cut pitch). Everyone else is crew: they
-- earn full pay, and if they are on the same ground in their own career it
-- counts for them too. "My own pitch" sends a player to a private server.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Lighting = game:GetService("Lighting")
local DataStoreService = game:GetService("DataStoreService")
local MarketplaceService = game:GetService("MarketplaceService")
local TeleportService = game:GetService("TeleportService")

local folder = ReplicatedStorage:WaitForChild("GrassCutter")
local Config = require(folder:WaitForChild("Config"))
local Clubs = require(folder:WaitForChild("Clubs"))
local Builder = require(folder:WaitForChild("StadiumBuilder"))
local S = Config.STUDS_PER_METRE

---------------------------------------------------------------- remotes
local remotes = Instance.new("Folder")
remotes.Name = "Remotes"
local function remote(class, name)
	local r = Instance.new(class)
	r.Name = name
	r.Parent = remotes
	return r
end
local CutEvent = remote("RemoteEvent", "Cut")            -- server -> all: { cell indices }, cutter's UserId
local StadiumEvent = remote("RemoteEvent", "Stadium")    -- server -> all: clubId, version
local AnnounceEvent = remote("RemoteEvent", "Announce")  -- server -> all/one: kind, a, b, c
local SnipEvent = remote("RemoteEvent", "Snip")          -- client -> server: Vector3 (click tools)
local EngineEvent = remote("RemoteEvent", "Engine")      -- client -> server: boolean (hold tools)
local ActEvent = remote("RemoteEvent", "Act")            -- client -> server: "swap" | "sell" | "next" | "ownpitch" | "buypass" | "buyproduct"
local BonkEvent = remote("RemoteEvent", "Bonk")          -- client -> server: mole part
local GetState = remote("RemoteFunction", "GetState")    -- client -> server
local BuyEvent = remote("RemoteFunction", "Buy")         -- client -> server: kind, key
local AdminEvent = remote("RemoteFunction", "Admin")     -- client -> server: action, arg
remotes.Parent = folder

---------------------------------------------------------------- the current ground
local state = {
	club = nil, index = 1, grid = nil, model = nil,
	cut = {}, cutCount = 0, version = 0, jobs = {}, jobsLeft = 0,
	golden = {}, secLeft = {}, secTotal = {},
	stations = {},
	loading = true, phase = "cut", -- "cut" | "moles" | "done"
	weather = "Sunny", elapsed = 0, par = 600,
	lead = nil, moles = {},
}

local function cutString()
	local t = table.create(state.grid.total)
	for i = 1, state.grid.total do
		t[i] = state.cut[i] and "1" or "0"
	end
	return table.concat(t)
end

-- Run-length code for saving a half-cut pitch: "12,40,3,..." alternating
-- runs of uncut then cut squares.
local function encodeCut()
	local out, run, cur = {}, 0, false
	for i = 1, state.grid.total do
		local v = state.cut[i] == true
		if v == cur then
			run = run + 1
		else
			out[#out + 1] = tostring(run)
			cur = v
			run = 1
		end
	end
	out[#out + 1] = tostring(run)
	return table.concat(out, ",")
end
local function decodeCut(str, total)
	local cut, i, cur = {}, 1, false
	for n in string.gmatch(str or "", "%d+") do
		local k = tonumber(n) or 0
		if cur then
			for j = i, math.min(total, i + k - 1) do cut[j] = true end
		end
		i = i + k
		cur = not cur
	end
	return cut
end

---------------------------------------------------------------- weather
local CLIMATES = {
	london    = { Sunny = 4, Cloudy = 4, Rain = 3, Fog = 1, Night = 3, Sunset = 2 },
	south     = { Sunny = 5, Cloudy = 3, Rain = 2, Fog = 1, Night = 3, Sunset = 2 },
	southwest = { Sunny = 3, Cloudy = 3, Rain = 4, Storm = 1, Fog = 2, Night = 2, Sunset = 2 },
	coast     = { Sunny = 3, Cloudy = 3, Rain = 3, Storm = 2, Fog = 2, Night = 2, Sunset = 3 },
	east      = { Sunny = 4, Cloudy = 4, Rain = 2, Fog = 2, Night = 3, Sunset = 2, Snow = 1 },
	midlands  = { Sunny = 3, Cloudy = 4, Rain = 3, Fog = 1, Night = 3, Sunset = 2, Snow = 1 },
	northwest = { Sunny = 1, Cloudy = 3, Rain = 6, Storm = 2, Fog = 1, Night = 3, Sunset = 1, Snow = 1 },
	northeast = { Sunny = 2, Cloudy = 4, Rain = 3, Storm = 1, Fog = 2, Night = 3, Snow = 2 },
	yorkshire = { Sunny = 2, Cloudy = 4, Rain = 4, Fog = 2, Night = 3, Snow = 2, Sunset = 1 },
	wales     = { Sunny = 1, Cloudy = 3, Rain = 6, Storm = 2, Fog = 2, Night = 2 },
	highmoor  = { Sunny = 1, Cloudy = 3, Rain = 4, Storm = 2, Fog = 3, Night = 2, Snow = 3 },
}
local WEATHER = {
	Sunny  = { clock = 14,   cover = 0.3,  density = 0.25, haze = 0, bright = 3,   mult = 1 },
	Cloudy = { clock = 13,   cover = 0.8,  density = 0.35, haze = 1, bright = 1.8, mult = 1.1 },
	Rain   = { clock = 13.5, cover = 0.95, density = 0.4,  haze = 2, bright = 1.2, mult = 1.5 },
	Storm  = { clock = 17,   cover = 1,    density = 0.45, haze = 3, bright = 0.8, mult = 2 },
	Fog    = { clock = 10,   cover = 0.6,  density = 0.62, haze = 6, bright = 1.4, mult = 1.25 },
	Snow   = { clock = 12,   cover = 0.9,  density = 0.45, haze = 2, bright = 1.6, mult = 2 },
	Night  = { clock = 19.4, cover = 0.3,  density = 0.28, haze = 0, bright = 2.4, mult = 1.5, lights = true },
	Sunset = { clock = 17.9, cover = 0.4,  density = 0.3,  haze = 1, bright = 2,   mult = 1.2, lights = true },
}

local atmosphere = Lighting:FindFirstChildOfClass("Atmosphere") or Instance.new("Atmosphere")
atmosphere.Parent = Lighting
local bloom = Lighting:FindFirstChildOfClass("BloomEffect") or Instance.new("BloomEffect")
bloom.Intensity = 0.45; bloom.Size = 28; bloom.Threshold = 1.8
bloom.Parent = Lighting
local grade = Lighting:FindFirstChildOfClass("ColorCorrectionEffect") or Instance.new("ColorCorrectionEffect")
grade.Saturation = 0.12; grade.Contrast = 0.08; grade.Brightness = 0.02
grade.Parent = Lighting
local rays = Lighting:FindFirstChildOfClass("SunRaysEffect") or Instance.new("SunRaysEffect")
rays.Intensity = 0.05; rays.Spread = 0.6
rays.Parent = Lighting
pcall(function()
	Lighting.EnvironmentDiffuseScale = 1
	Lighting.EnvironmentSpecularScale = 1
	Lighting.ShadowSoftness = 0.25
end)
local terrain = workspace:FindFirstChildOfClass("Terrain")
local clouds = (terrain and terrain:FindFirstChildOfClass("Clouds")) or Instance.new("Clouds")
if terrain then clouds.Parent = terrain end

local function setWeather(name)
	local w = WEATHER[name]
	state.weather = name
	Lighting.ClockTime = w.clock
	Lighting.Brightness = w.bright
	Lighting.GlobalShadows = true
	if name == "Night" then
		-- a floodlit evening: the sky still holds a little blue and the pitch stays bright
		Lighting.OutdoorAmbient = Color3.fromRGB(150, 155, 175)
		Lighting.Ambient = Color3.fromRGB(95, 100, 115)
		Lighting.ExposureCompensation = 0.4
	else
		Lighting.ExposureCompensation = 0
		Lighting.OutdoorAmbient = Color3.fromRGB(128, 128, 128)
		Lighting.Ambient = Color3.fromRGB(45, 45, 50)
	end
	rays.Intensity = (name == "Sunny" or name == "Sunset") and 0.06 or 0
	atmosphere.Density = w.density
	atmosphere.Haze = w.haze
	atmosphere.Color = (name == "Fog" or name == "Rain" or name == "Storm") and Color3.fromRGB(190, 195, 200) or Color3.fromRGB(199, 220, 235)
	clouds.Cover = w.cover
	clouds.Density = 0.7
	if state.model then
		for _, d in ipairs(state.model:GetDescendants()) do
			if d.Name == "NightLight" then d.Enabled = w.lights == true or name == "Storm" or name == "Fog" end
		end
	end
	workspace:SetAttribute("Weather", name)
	workspace:SetAttribute("WeatherMult", w.mult)
end

local function rollWeather(club)
	local weights = CLIMATES[club.climate] or CLIMATES.midlands
	local total = 0
	for _, v in pairs(weights) do total = total + v end
	local r = math.random() * total
	for name, v in pairs(weights) do
		r = r - v
		if r <= 0 then return name end
	end
	return "Sunny"
end


---------------------------------------------------------------- player data
local store = nil
pcall(function() store = DataStoreService:GetDataStore("GrassCutter_v5") end)
local data = {}     -- [player] = career table (saved)
local loaded = {}   -- [player] = true once their save loaded (never save over a failed load)
local engineWant = {} -- [player] = holding the mow button
local lastSnip = {}

local function defaults()
	local up, perk = {}, {}
	for _, k in ipairs(Config.UPGRADE_ORDER) do up[k] = 1 end
	for _, k in ipairs(Config.PERK_ORDER) do perk[k] = 1 end
	return {
		Version = 5,
		Cash = 0, Stars = 0, Season = 1, Ground = 1, Rating = Config.START_RATING,
		Tool = 1, Up = up, Perk = perk, Grades = "", Cells = 0,
		Bag = 0, BagValue = 0, Power = 0, Spares = 0,
		Daily = { day = 0, streak = 0 }, Quest = 1, QuestN = 0,
		Save = nil, -- { ground = i, cut = "rle", jobs = "1,4", secs = 0 }
		Pass = {},
		Tut = false, -- finished the tutorial
	}
end

local function isAdmin(player)
	if RunService:IsStudio() then return true end
	if game.CreatorType == Enum.CreatorType.User and player.UserId == game.CreatorId then return true end
	return table.find(Config.ADMINS, player.UserId) ~= nil
end

local function toolOf(d) return Config.TOOLS[d.Tool] or Config.TOOLS[1] end

local function bagMax(d)
	local n = Config.bagSize(d)
	if d.Pass.InfiniteBag then n = n * 3 end
	return n
end

local function powerMax(d) return Config.powerSeconds(d) end

local function pushStats(player)
	local d = data[player]
	if not d then return end
	player:SetAttribute("Cash", d.Cash)
	player:SetAttribute("Stars", d.Stars)
	player:SetAttribute("Rating", math.floor(d.Rating * 10 + 0.5) / 10)
	player:SetAttribute("Season", d.Season)
	player:SetAttribute("Ground", d.Ground)
	player:SetAttribute("Grades", d.Grades)
	player:SetAttribute("Tool", d.Tool)
	player:SetAttribute("Bag", d.Bag)
	player:SetAttribute("BagMax", bagMax(d))
	player:SetAttribute("BagValue", d.BagValue)
	player:SetAttribute("Power", d.Power)
	player:SetAttribute("PowerMax", powerMax(d))
	player:SetAttribute("Spares", d.Spares)
	player:SetAttribute("Quest", d.Quest)
	player:SetAttribute("QuestN", d.QuestN)
	for k, v in pairs(d.Up) do player:SetAttribute("Up_" .. k, v) end
	for k, v in pairs(d.Perk) do player:SetAttribute("Perk_" .. k, v) end
	for k in pairs(Config.PASSES) do player:SetAttribute("Pass_" .. k, d.Pass[k] == true) end
	player:SetAttribute("TutDone", d.Tut == true or (d.Cells or 0) > 300)
	player:SetAttribute("IsAdmin", isAdmin(player))
	player:SetAttribute("Lead", state.lead == player)
	local ls = player:FindFirstChild("leaderstats")
	if ls then
		ls.Cash.Value = math.floor(d.Cash)
		ls.Ground.Value = d.Ground
		ls.Rating.Value = math.floor(d.Rating)
	end
end

local function save(player)
	local d = data[player]
	if not (store and d and loaded[player]) then return end
	-- the head groundsman's half-cut pitch is saved with their career
	if state.lead == player and state.grid and state.phase == "cut" and state.index == d.Ground then
		local jobs = {}
		for i, j in ipairs(state.jobs) do if j.done then jobs[#jobs + 1] = tostring(i) end end
		d.Save = { ground = d.Ground, cut = encodeCut(), jobs = table.concat(jobs, ","), secs = math.floor(state.elapsed) }
	end
	local copy = table.clone(d)
	copy.Pass = nil -- passes are checked fresh every join
	local ok, err = pcall(function()
		store:UpdateAsync("p_" .. player.UserId, function() return copy end)
	end)
	if not ok then warn("[GrassCutter] save failed for " .. player.Name .. ": " .. tostring(err)) end
end

-- the tutorial / quest chain (shown on the left of the screen)
local QUESTS = {
	{ text = "Snip 20 clumps of grass", need = 20, kind = "cells" },
	{ text = "Empty your bag at a skip 🗑", need = 1, kind = "sell" },
	{ text = "Buy the garden shears", need = 2, kind = "tool" },
	{ text = "Clear a whole section of the pitch", need = 1, kind = "section" },
	{ text = "Fix a pitch job (hold E on it)", need = 1, kind = "job" },
	{ text = "Buy the electric push mower", need = 3, kind = "tool" },
	{ text = "Charge or swap your battery ⚡", need = 1, kind = "charge" },
	{ text = "Finish the ground: EVERY blade", need = 1, kind = "ground" },
	{ text = "Reach a 50 rating", need = 50, kind = "rating" },
	{ text = "Buy the ride-on mower", need = 6, kind = "tool" },
}
folder:SetAttribute("QuestCount", #QUESTS)
for i, q in ipairs(QUESTS) do folder:SetAttribute("Quest" .. i, q.text .. "|" .. q.need) end

local addCash -- defined below
local function questEvent(player, kind, amount)
	local d = data[player]
	if not d then return end
	local q = QUESTS[d.Quest]
	if not q or q.kind ~= kind then return end
	if kind == "tool" then
		d.QuestN = d.Tool
	elseif kind == "rating" then
		d.QuestN = math.floor(d.Rating)
	else
		d.QuestN = d.QuestN + (amount or 1)
	end
	if d.QuestN >= q.need then
		local reward = math.floor(60 * d.Quest * Config.groundPay(d.Ground))
		d.Quest = d.Quest + 1
		d.QuestN = 0
		d.Stars = d.Stars + 1
		addCash(player, reward, true)
		AnnounceEvent:FireClient(player, "quest", q.text, reward)
		-- the next one may already be done (e.g. you bought shears early)
		local nq = QUESTS[d.Quest]
		if nq and (nq.kind == "tool" or nq.kind == "rating") then task.defer(questEvent, player, nq.kind) end
	end
	pushStats(player)
end

addCash = function(player, amount, raw)
	local d = data[player]
	if not d then return end
	if not raw and d.Pass.DoubleCash then amount = amount * 2 end
	d.Cash = d.Cash + amount
end

-- what one square of grass is worth to this player right now
local function squareValue(d)
	return Config.groundPay(state.index) * Config.payMultiplier(d) * (workspace:GetAttribute("WeatherMult") or 1)
end

---------------------------------------------------------------- the tools you hold
local function giveMower(player)
	local char = player.Character
	if not char then return end
	local hrp = char:FindFirstChild("HumanoidRootPart")
	local hum = char:FindFirstChildOfClass("Humanoid")
	if not (hrp and hum) then return end
	local d = data[player]
	if not d then return end
	local old = char:FindFirstChild("Mower")
	if old then old:Destroy() end
	hum.WalkSpeed = Config.walkSpeed(d)

	local tool = toolOf(d)
	local colour = Color3.fromHex(tool.colour)
	local r = Config.cutRadiusMetres(d) * S
	local mower = Instance.new("Model")
	mower.Name = "Mower"
	local floorY = -(hum.HipHeight + hrp.Size.Y / 2)
	local function p(anchor, size, cf, color, mat, shape)
		local q = Instance.new("Part")
		q.Size = size; q.CFrame = cf; q.Color = color; q.Material = mat or Enum.Material.SmoothPlastic
		if shape then q.Shape = shape end
		q.CanCollide = false; q.CanQuery = false; q.CanTouch = false; q.Massless = true; q.Anchored = false
		q.TopSurface = Enum.SurfaceType.Smooth; q.BottomSurface = Enum.SurfaceType.Smooth
		q.Parent = mower
		local w = Instance.new("WeldConstraint")
		w.Part0 = anchor; w.Part1 = q; w.Parent = q
		return q
	end
	local DARK = Color3.fromRGB(35, 35, 38)
	local STEEL = Color3.fromRGB(200, 204, 210)
	local CYL = Enum.PartType.Cylinder

	if tool.kind == "hand" then
		-- the cutting point sits on the ground just in front of you
		local deck = p(hrp, Vector3.new(0.2, 0.2, 0.2), hrp.CFrame * CFrame.new(0, floorY + 0.4, -1.8), DARK)
		deck.Name = "Deck"; deck.Transparency = 1
		local hand = char:FindFirstChild("RightHand") or char:FindFirstChild("Right Arm") or hrp
		local long = tool.name == "Garden shears" and 2.4 or 1.2
		local base = hand.CFrame * CFrame.new(0, -0.5 - long / 2, -0.2)
		for _, a in ipairs({ -14, 14 }) do
			p(hand, Vector3.new(0.12, long, 0.05), base * CFrame.Angles(0, 0, math.rad(a)), STEEL, Enum.Material.Metal)
		end
		for _, sx in ipairs({ -0.3, 0.3 }) do
			p(hand, Vector3.new(0.12, 0.45, 0.45), hand.CFrame * CFrame.new(sx, -0.35, -0.2) * CFrame.Angles(0, math.rad(90), 0), colour, Enum.Material.SmoothPlastic, CYL)
		end
	else
		local big = tool.kind == "rideon" or tool.kind == "tractor"
		local width = math.max(2.4, r * 2)
		local depth = big and 3 or math.max(2.4, math.min(r, 5))
		local ahead = big and (tool.kind == "tractor" and 13 or 6) or 2
		local deckCF = hrp.CFrame * CFrame.new(0, floorY + 0.6, -(ahead + depth / 2))
		local deck = p(hrp, Vector3.new(width, 0.6, depth), deckCF, tool.kind == "tractor" and DARK or colour)
		deck.Name = "Deck"
		p(hrp, Vector3.new(width + 0.1, 0.2, depth + 0.1), deckCF * CFrame.new(0, -0.25, 0), DARK, Enum.Material.Metal)
		for _, sx in ipairs({ -1, 1 }) do
			for _, sz in ipairs({ -1, 1 }) do
				local wheel = p(hrp, Vector3.new(0.4, 1, 1), deckCF * CFrame.new(sx * (width / 2 + 0.15), -0.1, sz * (depth / 2 - 0.4)), Color3.fromRGB(25, 25, 25), Enum.Material.Rubber, CYL)
				p(hrp, Vector3.new(0.42, 0.45, 0.45), wheel.CFrame, STEEL, Enum.Material.Metal, CYL)
			end
		end
		if tool.kind == "push" then
			p(hrp, Vector3.new(1.3, 1.5, 1.5), deckCF * CFrame.new(0, 0.9, -0.1) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(45, 45, 50), Enum.Material.Metal, CYL)
			p(hrp, Vector3.new(0.3, 0.5, 0.5), deckCF * CFrame.new(0, 1.7, -0.1) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(230, 40, 40), Enum.Material.SmoothPlastic, CYL)
			p(hrp, Vector3.new(math.min(width * 0.7, 2.6), 1.3, 1.4), deckCF * CFrame.new(0, 0.7, depth / 2 + 0.6), Color3.fromRGB(40, 70, 40), Enum.Material.Fabric)
			if tool.name == "Pro cylinder mower" then
				p(hrp, Vector3.new(width, 1.1, 1.1), deckCF * CFrame.new(0, 0, depth / 2 + 0.3) , STEEL, Enum.Material.Metal, CYL)
			end
			for _, sx in ipairs({ -0.9, 0.9 }) do
				local a = (deckCF * CFrame.new(sx, 0.3, depth / 2 - 0.2)).Position
				local b = (hrp.CFrame * CFrame.new(sx, -0.2, -0.9)).Position
				p(hrp, Vector3.new(0.18, 0.18, (b - a).Magnitude), CFrame.lookAt((a + b) / 2, b), Color3.fromRGB(60, 60, 60), Enum.Material.Metal)
			end
			p(hrp, Vector3.new(2.1, 0.22, 0.22), hrp.CFrame * CFrame.new(0, -0.2, -0.9), Color3.fromRGB(20, 20, 20), Enum.Material.Rubber)
		else
			-- ride-on / tractor: a body between you and the cutting deck
			local bodyLen = ahead - 1
			local bodyW = tool.kind == "tractor" and 5 or 3.4
			local bodyCF = hrp.CFrame * CFrame.new(0, floorY + 2.2, -(bodyLen / 2 + 0.8))
			p(hrp, Vector3.new(bodyW, 2.4, bodyLen), bodyCF, colour)
			p(hrp, Vector3.new(bodyW * 0.8, 1, bodyLen * 0.5), bodyCF * CFrame.new(0, 1.6, -bodyLen * 0.2), colour:Lerp(Color3.new(0, 0, 0), 0.2))
			for _, sx in ipairs({ -1, 1 }) do
				local rw = tool.kind == "tractor" and 4 or 2.4
				p(hrp, Vector3.new(1, rw, rw), bodyCF * CFrame.new(sx * (bodyW / 2 + 0.5), -2.2 + rw / 2, bodyLen / 2 - rw / 2), Color3.fromRGB(25, 25, 25), Enum.Material.Rubber, CYL)
				p(hrp, Vector3.new(0.8, 1.4, 1.4), bodyCF * CFrame.new(sx * (bodyW / 2 + 0.4), -1.5, -bodyLen / 2 + 0.8), Color3.fromRGB(25, 25, 25), Enum.Material.Rubber, CYL)
			end
			if tool.kind == "tractor" then
				p(hrp, Vector3.new(bodyW * 0.9, 3.2, 3.2), bodyCF * CFrame.new(0, 2.8, bodyLen / 2 - 1.8), Color3.fromRGB(150, 190, 210), Enum.Material.Glass)
				p(hrp, Vector3.new(0.5, 3, 0.5), bodyCF * CFrame.new(bodyW * 0.3, 2.6, -bodyLen * 0.3), DARK, Enum.Material.Metal)
				for i = -1, 1 do
					p(hrp, Vector3.new(width / 3 - 0.3, 1.1, 1.1), deckCF * CFrame.new(i * width / 3, 0.3, 0), STEEL, Enum.Material.Metal, CYL)
				end
			else
				p(hrp, Vector3.new(2, 0.3, 1.6), hrp.CFrame * CFrame.new(0, -0.6, -1.2), DARK) -- seat
				p(hrp, Vector3.new(1.4, 0.15, 1.4), hrp.CFrame * CFrame.new(0, 0.6, -2.2) * CFrame.Angles(math.rad(60), 0, 0), DARK, Enum.Material.SmoothPlastic, CYL)
			end
		end
	end
	local deck = mower:FindFirstChild("Deck")
	if deck and tool.action == "hold" then
		-- exhaust smoke and a spray of clippings: switched on by each player's
		-- own screen while that mower's engine runs (the Engine attribute)
		local smoke = Instance.new("ParticleEmitter")
		smoke.Name = "Exhaust"
		smoke.Enabled = false
		smoke.Rate = 18
		smoke.Lifetime = NumberRange.new(0.6, 1.2)
		smoke.Speed = NumberRange.new(2, 4)
		smoke.Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.4), NumberSequenceKeypoint.new(1, 1.6) })
		smoke.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0.5), NumberSequenceKeypoint.new(1, 1) })
		smoke.Color = ColorSequence.new(Color3.fromRGB(120, 120, 120))
		smoke.EmissionDirection = Enum.NormalId.Top
		smoke.Parent = deck
		local spray = Instance.new("ParticleEmitter")
		spray.Name = "Spray"
		spray.Enabled = false
		spray.Rate = 60
		spray.Lifetime = NumberRange.new(0.4, 0.8)
		spray.Speed = NumberRange.new(10, 18)
		spray.SpreadAngle = Vector2.new(35, 35)
		spray.Acceleration = Vector3.new(0, -50, 0)
		spray.Size = NumberSequence.new(0.35, 0.1)
		spray.Rotation = NumberRange.new(0, 360)
		spray.RotSpeed = NumberRange.new(-400, 400)
		spray.Color = ColorSequence.new(Color3.fromRGB(190, 255, 90), Color3.fromRGB(60, 170, 40))
		spray.EmissionDirection = Enum.NormalId.Back
		spray.Parent = deck
		if Config.SOUNDS.mower ~= "" then
			local s = Instance.new("Sound")
			s.Name = "EngineSound"
			s.SoundId = Config.SOUNDS.mower; s.Looped = true; s.Volume = 0.3; s.RollOffMaxDistance = 90
			s.Parent = deck
		end
	end
	mower.Parent = char
end


---------------------------------------------------------------- cutting
local pendingCut = {}
local lastPos = {}
local completeGround -- defined below
local startMoles -- defined below

-- Cut every square whose centre is within r studs of (x, z). Pays into the
-- cutter's bag. Returns how many squares were cut.
local function cutAt(player, x, z, r)
	local g = state.grid
	local d = data[player]
	if not (g and d) then return 0 end
	local room = bagMax(d) - d.Bag
	if room <= 0 then return 0 end
	local reach = r + math.max(g.csx, g.csz) * 0.35
	local ix0 = math.max(0, math.floor((x - reach + g.gx) / g.csx))
	local ix1 = math.min(g.nx - 1, math.floor((x + reach + g.gx) / g.csx))
	local iz0 = math.max(0, math.floor((z - reach + g.gz) / g.csz))
	local iz1 = math.min(g.nz - 1, math.floor((z + reach + g.gz) / g.csz))
	local count, golden = 0, 0
	local r2 = reach * reach
	local clearedSections = {}
	for iz = iz0, iz1 do
		local cz = -g.gz + (iz + 0.5) * g.csz
		for ix = ix0, ix1 do
			if count >= room then break end
			local cx = -g.gx + (ix + 0.5) * g.csx
			local dx, dz = cx - x, cz - z
			if dx * dx + dz * dz <= r2 then
				local idx = iz * g.nx + ix + 1
				if not state.cut[idx] then
					state.cut[idx] = true
					state.cutCount = state.cutCount + 1
					pendingCut[#pendingCut + 1] = idx
					count = count + 1
					if state.golden[idx] then golden = golden + 1 end
					local sec = Builder.sectionOf(g, idx)
					state.secLeft[sec] = state.secLeft[sec] - 1
					if state.secLeft[sec] == 0 then clearedSections[#clearedSections + 1] = sec end
				end
			end
		end
	end
	if count > 0 then
		local v = squareValue(d)
		d.Bag = d.Bag + count
		d.BagValue = d.BagValue + count * v
		d.Cells = d.Cells + count
		if golden > 0 then
			local gp = golden * Config.GOLDEN_PAY * v * (1 + 0.3 * ((d.Perk.Lucky or 1) - 1))
			addCash(player, gp)
			d.Stars = d.Stars + golden
			AnnounceEvent:FireClient(player, "golden", gp, golden)
		end
		for _, sec in ipairs(clearedSections) do
			local bonus = state.secTotal[sec] * Config.SECTION_BONUS * v
			addCash(player, bonus)
			d.Stars = d.Stars + Config.SECTION_STARS
			AnnounceEvent:FireAllClients("section", player.DisplayName, sec, bonus, player.UserId)
			questEvent(player, "section")
		end
		questEvent(player, "cells", count)
		if d.Bag >= bagMax(d) then AnnounceEvent:FireClient(player, "bagfull") end
	end
	return count
end

local function isDone()
	return state.grid and state.cutCount >= state.grid.total and state.jobsLeft <= 0
end

local function flushCuts(byPlayer)
	if #pendingCut > 0 then
		CutEvent:FireAllClients(pendingCut, byPlayer and byPlayer.UserId or 0)
		pendingCut = {}
		workspace:SetAttribute("Progress", state.cutCount)
		if state.phase == "cut" and isDone() then startMoles() end
	end
end

-- click tools: the client sends where it clicked; the server checks reach and rate
SnipEvent.OnServerEvent:Connect(function(player, pos)
	if typeof(pos) ~= "Vector3" or state.loading or state.phase ~= "cut" then return end
	local d = data[player]
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if not (d and hrp) then return end
	local tool = toolOf(d)
	if tool.action ~= "click" then return end
	local now = os.clock()
	if now - (lastSnip[player] or 0) < 0.85 / Config.snipRate(d) then return end
	lastSnip[player] = now
	local r = Config.cutRadiusMetres(d) * S
	local flat = Vector3.new(pos.X - hrp.Position.X, 0, pos.Z - hrp.Position.Z)
	if flat.Magnitude > Config.CLICK_REACH + r + 4 then return end -- +4: you moved a little since you clicked
	if d.Bag >= bagMax(d) then
		AnnounceEvent:FireClient(player, "bagfull")
		return
	end
	local n = cutAt(player, pos.X, pos.Z, r)
	if n > 0 then
		pushStats(player)
		flushCuts(player)
	end
end)

EngineEvent.OnServerEvent:Connect(function(player, on)
	engineWant[player] = on == true
end)

-- empty the bag: cash for every square in it
local function sell(player, where)
	local d = data[player]
	if not d or d.Bag <= 0 then return end
	local amount = d.BagValue
	local squares = d.Bag
	d.Bag, d.BagValue = 0, 0
	addCash(player, amount)
	pushStats(player)
	AnnounceEvent:FireClient(player, "sold", amount, squares, where)
	questEvent(player, "sell")
end

local charging = {}
local fullWarned = {}
local function tick(dt)
	if state.loading or not state.grid then return end
	local g = state.grid
	if state.phase == "cut" then state.elapsed = state.elapsed + dt end
	for _, player in ipairs(Players:GetPlayers()) do
		local d = data[player]
		local char = player.Character
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		if d and hum and hrp and hum.Health > 0 then
			local tool = toolOf(d)
			-- skips and chargers
			for _, st in ipairs(state.stations) do
				local dx, dz = hrp.Position.X - st.pos.X, hrp.Position.Z - st.pos.Z
				if dx * dx + dz * dz < 81 then
					if st.kind == "sell" and d.Bag > 0 then
						sell(player, "skip")
					elseif st.kind == "charge" and tool.action == "hold" and d.Power < powerMax(d) then
						d.Power = math.min(powerMax(d), d.Power + powerMax(d) * dt * 0.8)
						if not charging[player] then
							charging[player] = true
							AnnounceEvent:FireClient(player, "charging")
						end
						if d.Power >= powerMax(d) then
							charging[player] = nil
							AnnounceEvent:FireClient(player, "charged")
							questEvent(player, "charge")
						end
						pushStats(player)
					end
				end
			end
			-- mud and puddles slow you down until they are cleared
			local slow = 1
			for _, j in ipairs(state.jobs) do
				if j.slow and not j.done then
					local dx, dz = hrp.Position.X - j.x, hrp.Position.Z - j.z
					if dx * dx + dz * dz < j.r * j.r then slow = math.min(slow, j.slow) end
				end
			end
			local want = Config.walkSpeed(d) * slow
			if math.abs(hum.WalkSpeed - want) > 0.1 then hum.WalkSpeed = want end

			-- hold tools: mow while the engine runs and there is power
			local running = false
			if tool.action == "hold" and engineWant[player] and state.phase == "cut" then
				if d.Pass.EndlessPower then d.Power = powerMax(d) end
				if d.Bag >= bagMax(d) then
					-- a full bag: the blades stop, the battery is saved
					if not fullWarned[player] then
						fullWarned[player] = true
						AnnounceEvent:FireClient(player, "bagfull")
					end
				elseif d.Power > 0 then
					fullWarned[player] = nil
					running = true
					d.Power = math.max(0, d.Power - dt)
					if d.Power <= 0 then
						AnnounceEvent:FireClient(player, "flat", tool.fuel or "battery", d.Spares)
					end
				end
			end
			if player:GetAttribute("Engine") ~= running then player:SetAttribute("Engine", running) end
			local deck = char:FindFirstChild("Mower") and char.Mower:FindFirstChild("Deck")
			if running and deck then
				local pos = deck.Position
				local r = Config.cutRadiusMetres(d) * S
				local onPitch = pos.Y < 10 and math.abs(pos.X) < g.gx + r and math.abs(pos.Z) < g.gz + r
				if onPitch then
					local cells = 0
					local from = lastPos[player]
					if from and (from - pos).Magnitude < 80 then
						local dist = (Vector3.new(pos.X, 0, pos.Z) - Vector3.new(from.X, 0, from.Z)).Magnitude
						local steps = math.max(1, math.ceil(dist / math.max(1, r * 0.8)))
						for i = 1, steps do
							local p = from:Lerp(pos, i / steps)
							cells = cells + cutAt(player, p.X, p.Z, r)
						end
					else
						cells = cutAt(player, pos.X, pos.Z, r)
					end
					if cells > 0 then flushCuts(player) end
				end
				lastPos[player] = pos
			else
				lastPos[player] = nil
			end
			if running then
				-- the battery bar moves smoothly without flooding attributes
				player:SetAttribute("Power", math.floor(d.Power * 10) / 10)
				player:SetAttribute("Bag", d.Bag)
				player:SetAttribute("BagValue", d.BagValue)
			end
		end
	end
end

---------------------------------------------------------------- loading a ground
local function respawnAll()
	for _, player in ipairs(Players:GetPlayers()) do
		task.spawn(function() player:LoadCharacter() end)
	end
end

-- Par time: how long a decent groundsman with your kit would take.
local function parFor(d, g, jobs)
	local tool = toolOf(d)
	local cellArea = g.csx * g.csz
	local seconds
	if tool.action == "click" then
		local r = Config.cutRadiusMetres(d) * S
		local perSnip = math.max(1, math.pi * r * r / cellArea)
		seconds = g.total / (Config.snipRate(d) * perSnip * 0.55)
	else
		local width = 2 * Config.cutRadiusMetres(d) * S
		seconds = g.total * cellArea / (width * Config.walkSpeed(d) * 0.55)
	end
	local trips = g.total / math.max(1, bagMax(d))
	return seconds + trips * 18 + #jobs * 12 + 40
end

local function clearMoles()
	for _, m in ipairs(state.moles) do if m.Parent then m:Destroy() end end
	state.moles = {}
end

local function loadGround(index, restore)
	state.loading = true
	state.version = state.version + 1
	local myVersion = state.version
	clearMoles()
	if state.model then state.model:Destroy() end
	index = math.clamp(index, 1, Clubs.count)
	local club = Clubs.list[index]
	local model, grid, ctx = Builder.build(club, workspace)
	state.model, state.grid, state.club, state.index = model, grid, club, index
	state.cut, state.cutCount = {}, 0
	state.golden = Builder.goldenCells(club, grid)
	state.stations = ctx.stations or {}
	state.elapsed = 0
	state.phase = "cut"
	pendingCut = {}
	lastPos = {}
	-- sections
	state.secLeft, state.secTotal = {}, {}
	for idx = 1, grid.total do
		local sec = Builder.sectionOf(grid, idx)
		state.secTotal[sec] = (state.secTotal[sec] or 0) + 1
	end
	-- jobs
	local jobs = ctx.jobs or {}
	state.jobs = jobs
	state.jobsLeft = #jobs
	for _, j in ipairs(jobs) do
		j.prompt.Triggered:Connect(function(player)
			if j.done or state.version ~= myVersion or state.phase ~= "cut" then return end
			j.done = true
			state.jobsLeft = state.jobsLeft - 1
			workspace:SetAttribute("JobsLeft", state.jobsLeft)
			j.prompt:Destroy()
			if j.kind == "line" then
				j.part.Color = Color3.fromRGB(245, 245, 245); j.part.Transparency = 0
			elseif j.kind == "goal" then
				j.part.CFrame = j.fixed
				for _, n in ipairs(j.nets) do n.Transparency = 0.6 end
			else
				j.part:Destroy()
			end
			local d = data[player]
			if d then
				addCash(player, (Config.JOB_PAY[j.kind] or 50) * squareValue(d))
				pushStats(player)
				questEvent(player, "job")
			end
			AnnounceEvent:FireAllClients("job", player.DisplayName, j.label, j.kind)
			if isDone() then startMoles() end
		end)
	end
	-- restore a half-cut pitch from the head groundsman's save
	if restore and restore.ground == index then
		state.cut = decodeCut(restore.cut, grid.total)
		for idx in pairs(state.cut) do
			state.cutCount = state.cutCount + 1
		end
		for n in string.gmatch(restore.jobs or "", "%d+") do
			local j = jobs[tonumber(n)]
			if j and not j.done then
				j.done = true
				state.jobsLeft = state.jobsLeft - 1
				j.prompt:Destroy()
				if j.kind == "line" then
					j.part.Color = Color3.fromRGB(245, 245, 245); j.part.Transparency = 0
				elseif j.kind == "goal" then
					j.part.CFrame = j.fixed
					for _, nn in ipairs(j.nets) do nn.Transparency = 0.6 end
				else
					j.part:Destroy()
				end
			end
		end
		state.elapsed = restore.secs or 0
	end
	for sec, total in pairs(state.secTotal) do state.secLeft[sec] = total end
	for idx in pairs(state.cut) do
		local sec = Builder.sectionOf(grid, idx)
		state.secLeft[sec] = state.secLeft[sec] - 1
	end
	local leadData = state.lead and data[state.lead]
	state.par = leadData and parFor(leadData, grid, jobs) or 600

	workspace:SetAttribute("ClubId", club.id)
	workspace:SetAttribute("GroundIndex", index)
	workspace:SetAttribute("Total", grid.total)
	workspace:SetAttribute("Progress", state.cutCount)
	workspace:SetAttribute("BladesPerCell", grid.bladesPerCell)
	workspace:SetAttribute("JobsLeft", state.jobsLeft)
	workspace:SetAttribute("Phase", "cut")
	workspace:SetAttribute("Par", math.floor(state.par))
	workspace:SetAttribute("LeadName", state.lead and state.lead.DisplayName or "")
	setWeather(rollWeather(club))
	state.loading = false
	StadiumEvent:FireAllClients(club.id, state.version)
	respawnAll()
	print(("[GrassCutter] Ground %d/%d %s (%s): %d squares, x%.2f size, weather %s"):format(index, Clubs.count, club.stadium, club.name, grid.total, club.scale or 1, state.weather))
	if isDone() then task.defer(startMoles) end
end

---------------------------------------------------------------- the Mole King
-- When the last blade falls, moles pop up all over the pitch. Bonk them all
-- (click them, or run into them) and the inspector arrives.
local function placeMole(m)
	local g = state.grid
	local x = (math.random() * 2 - 1) * (g.L / 2 - 6)
	local z = (math.random() * 2 - 1) * (g.W / 2 - 6)
	m.CFrame = CFrame.new(x, 0.9, z)
	m:SetAttribute("Pop", os.clock())
end

local function bonk(player, m)
	if state.phase ~= "moles" or not m or not m.Parent or m:GetAttribute("Bonked") then return end
	m:SetAttribute("Bonked", true)
	AnnounceEvent:FireAllClients("bonk", player.DisplayName, m.Position)
	task.delay(0.3, function() if m.Parent then m:Destroy() end end)
	local left = 0
	for _, o in ipairs(state.moles) do if o.Parent and not o:GetAttribute("Bonked") then left = left + 1 end end
	workspace:SetAttribute("MolesLeft", left)
	if left == 0 then completeGround() end
end

startMoles = function()
	if state.phase ~= "cut" then return end
	state.phase = "moles"
	workspace:SetAttribute("Phase", "moles")
	local n = Config.MOLES[state.club.division] or 8
	local king = math.random(1, n)
	local moleFolder = Instance.new("Folder")
	moleFolder.Name = "Moles"
	moleFolder.Parent = state.model
	for i = 1, n do
		local m = Instance.new("Part")
		m.Name = "Mole"
		m.Shape = Enum.PartType.Ball
		local big = i == king
		m.Size = big and Vector3.new(5, 5, 5) or Vector3.new(3, 3, 3)
		m.Color = big and Color3.fromRGB(70, 50, 40) or Color3.fromRGB(90, 70, 55)
		m.Material = Enum.Material.Fabric
		m.Anchored = true
		m.CanCollide = false
		m:SetAttribute("King", big)
		placeMole(m)
		m.Parent = moleFolder
		table.insert(state.moles, m)
	end
	workspace:SetAttribute("MolesLeft", n)
	AnnounceEvent:FireAllClients("moles", n)
	-- moles duck and pop up somewhere else every few seconds: a chase
	local myVersion = state.version
	task.spawn(function()
		while state.phase == "moles" and state.version == myVersion do
			task.wait(3.5)
			for _, m in ipairs(state.moles) do
				if m.Parent and not m:GetAttribute("Bonked") and math.random() < 0.5 then placeMole(m) end
			end
		end
	end)
end

BonkEvent.OnServerEvent:Connect(function(player, m)
	if typeof(m) ~= "Instance" or not m:IsA("BasePart") or m.Name ~= "Mole" then return end
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not hrp then return end
	if (hrp.Position - m.Position).Magnitude > Config.CLICK_REACH + 20 then return end
	bonk(player, m)
end)

---------------------------------------------------------------- full time: grade, rating, scout
local nextTimer = 0
local function gradeFor(ratio)
	for _, gr in ipairs(Config.GRADES) do
		if ratio <= gr.under then return gr end
	end
	return Config.GRADES[#Config.GRADES]
end

local function setGradeAt(grades, i, letter)
	if #grades < i then grades = grades .. string.rep("-", i - #grades) end
	return string.sub(grades, 1, i - 1) .. letter .. string.sub(grades, i + 1)
end

local loadForLead -- defined below
completeGround = function()
	if state.phase == "done" then return end
	state.phase = "done"
	workspace:SetAttribute("Phase", "done")
	clearMoles()
	local club, index = state.club, state.index
	local ratio = state.elapsed / math.max(1, state.par)
	local gr = gradeFor(ratio)
	local nextIndex = index + 1
	local seasonOver = nextIndex > Clubs.count
	local nextClub = seasonOver and Clubs.list[1] or Clubs.list[nextIndex]
	for _, player in ipairs(Players:GetPlayers()) do
		local d = data[player]
		if d then
			local mine = d.Ground == index
			local fee = Config.SIGNING_FEE_CELLS * Config.groundPay(seasonOver and 1 or nextIndex) * Config.payMultiplier(d)
			local result = {
				grade = gr.letter, words = gr.words, colour = gr.colour,
				time = math.floor(state.elapsed), par = math.floor(state.par),
				club = club.id, nextClub = nextClub.id, seasonOver = seasonOver,
				mine = mine, lead = state.lead == player,
			}
			if mine then
				local before = d.Rating
				d.Rating = math.min(99, d.Rating + gr.rating)
				d.Stars = d.Stars + gr.stars + Config.MOLE_STARS
				d.Grades = setGradeAt(d.Grades, index, gr.letter)
				addCash(player, fee)
				d.Save = nil
				if seasonOver then
					d.Season = d.Season + 1
					d.Ground = 1
					d.Grades = ""
				else
					d.Ground = nextIndex
				end
				result.ratingFrom, result.ratingTo = before, d.Rating
				result.stars = gr.stars + Config.MOLE_STARS
				result.fee = fee
				questEvent(player, "ground")
				questEvent(player, "rating")
			else
				-- crew: helped on someone else's ground
				addCash(player, fee * 0.5)
				d.Stars = d.Stars + Config.MOLE_STARS
				result.fee = fee * 0.5
				result.stars = Config.MOLE_STARS
			end
			pushStats(player)
			AnnounceEvent:FireClient(player, "finished", result)
			task.spawn(save, player)
		end
	end
	local myVersion = state.version
	nextTimer = os.clock() + Config.NEXT_GROUND_DELAY
	task.delay(Config.NEXT_GROUND_DELAY, function()
		if state.version == myVersion and state.phase == "done" then loadForLead() end
	end)
end

-- the server plays the head groundsman's career
loadForLead = function()
	local lead = state.lead
	local d = lead and data[lead]
	if not d then
		loadGround(1, nil)
		return
	end
	loadGround(d.Ground, d.Save)
end

local function chooseLead()
	if state.lead and state.lead.Parent and data[state.lead] then return false end
	state.lead = nil
	for _, p in ipairs(Players:GetPlayers()) do
		if data[p] and loaded[p] then state.lead = p break end
	end
	if not state.lead then
		-- saves off (Studio without API access): play anyway, just don't save
		for _, p in ipairs(Players:GetPlayers()) do
			if data[p] then state.lead = p break end
		end
	end
	for _, p in ipairs(Players:GetPlayers()) do pushStats(p) end
	return true
end

---------------------------------------------------------------- buying
local function spareCost(d)
	return math.max(25, math.floor((toolOf(d).cost * 0.03) + 25 * Config.groundPay(d.Ground)))
end

BuyEvent.OnServerInvoke = function(player, kind, key)
	local d = data[player]
	if not d then return false end
	if kind == "tool" then
		local nextTool = Config.TOOLS[d.Tool + 1]
		if not nextTool then return false, "max" end
		if d.Cash < nextTool.cost then return false, "cash" end
		d.Cash = d.Cash - nextTool.cost
		d.Tool = d.Tool + 1
		d.Power = Config.powerSeconds(d)
		pushStats(player)
		giveMower(player)
		AnnounceEvent:FireClient(player, "tool", nextTool.name)
		questEvent(player, "tool")
		return true
	elseif kind == "up" then
		local u = Config.UPGRADES[key]
		if not u then return false end
		local level = d.Up[key] or 1
		if level >= u.max then return false, "max" end
		local cost = Config.upgradeCost(key, level + 1)
		if d.Cash < cost then return false, "cash" end
		d.Cash = d.Cash - cost
		d.Up[key] = level + 1
		pushStats(player)
		if key == "Sharp" or key == "Speed" then giveMower(player) end
		return true
	elseif kind == "perk" then
		local u = Config.PERKS[key]
		if not u then return false end
		local level = d.Perk[key] or 1
		if level >= u.max then return false, "max" end
		local cost = Config.perkCost(key, level + 1)
		if d.Stars < cost then return false, "stars" end
		d.Stars = d.Stars - cost
		d.Perk[key] = level + 1
		pushStats(player)
		if key == "Legs" then giveMower(player) end
		return true
	elseif kind == "spare" then
		local cost = spareCost(d)
		if d.Cash < cost then return false, "cash" end
		d.Cash = d.Cash - cost
		d.Spares = d.Spares + 1
		pushStats(player)
		return true
	end
	return false
end

ActEvent.OnServerEvent:Connect(function(player, what, arg)
	local d = data[player]
	if not d then return end
	if what == "swap" then
		if d.Spares > 0 and toolOf(d).action == "hold" and d.Power < powerMax(d) then
			d.Spares = d.Spares - 1
			d.Power = powerMax(d)
			pushStats(player)
			AnnounceEvent:FireClient(player, "swapped", toolOf(d).fuel or "battery")
			questEvent(player, "charge")
		end
	elseif what == "tutdone" then
		d.Tut = true
		pushStats(player)
	elseif what == "sell" then
		if d.Pass.SellAnywhere then sell(player, "anywhere") end
	elseif what == "next" then
		if state.lead == player and state.phase == "done" then loadForLead() end
	elseif what == "ownpitch" then
		if RunService:IsStudio() then
			AnnounceEvent:FireClient(player, "info", "Private pitches work once the game is published")
			return
		end
		save(player)
		local ok, err = pcall(function()
			local code = TeleportService:ReserveServer(game.PlaceId)
			TeleportService:TeleportToPrivateServer(game.PlaceId, code, { player })
		end)
		if not ok then AnnounceEvent:FireClient(player, "info", "Couldn't open a private pitch: " .. tostring(err)) end
	elseif what == "buypass" then
		local p = Config.PASSES[arg]
		if p and p.id ~= 0 then MarketplaceService:PromptGamePassPurchase(player, p.id) end
	elseif what == "buyproduct" then
		local p = Config.PRODUCTS[arg]
		if p and p.id ~= 0 then MarketplaceService:PromptProductPurchase(player, p.id) end
	end
end)

-- passes bought during play
MarketplaceService.PromptGamePassPurchaseFinished:Connect(function(player, passId, bought)
	if not bought or not data[player] then return end
	for key, p in pairs(Config.PASSES) do
		if p.id == passId then
			data[player].Pass[key] = true
			pushStats(player)
			AnnounceEvent:FireClient(player, "info", "Thanks! " .. p.name .. " is on")
		end
	end
end)

-- developer products: Roblox calls this for every purchase, even after a crash
MarketplaceService.ProcessReceipt = function(info)
	local player = Players:GetPlayerByUserId(info.PlayerId)
	local d = player and data[player]
	if not d then return Enum.ProductPurchaseDecision.NotProcessedYet end
	for _, p in pairs(Config.PRODUCTS) do
		if p.id == info.ProductId then
			d.Stars = d.Stars + (p.stars or 0)
			pushStats(player)
			save(player)
			AnnounceEvent:FireClient(player, "info", "+" .. (p.stars or 0) .. " ⭐ Thank you!")
			return Enum.ProductPurchaseDecision.PurchaseGranted
		end
	end
	return Enum.ProductPurchaseDecision.NotProcessedYet
end

---------------------------------------------------------------- admin panel
AdminEvent.OnServerInvoke = function(player, action, arg)
	if not isAdmin(player) then return false, "not admin" end
	local d = data[player]
	if not d then return false end
	if action == "goto" then
		local i = typeof(arg) == "string" and Clubs.indexOf(arg) or nil
		if not i then return false, "no such ground" end
		d.Ground = i
		d.Save = nil
		state.lead = player -- the admin takes over the server's career
		for _, p in ipairs(Players:GetPlayers()) do pushStats(p) end
		AnnounceEvent:FireAllClients("info", "Admin: going to " .. Clubs.list[i].stadium)
		loadForLead()
	elseif action == "cash" then
		d.Cash = d.Cash + (tonumber(arg) or 1e6)
	elseif action == "stars" then
		d.Stars = d.Stars + (tonumber(arg) or 100)
	elseif action == "tools" then
		d.Tool = #Config.TOOLS
		d.Power = Config.powerSeconds(d)
		giveMower(player)
	elseif action == "toolprev" then
		d.Tool = math.max(1, d.Tool - 1)
		giveMower(player)
	elseif action == "rating" then
		d.Rating = math.min(99, d.Rating + 10)
	elseif action == "finish" or action == "almost" then
		-- cut every square (or all but 40) and do every job
		local keep = action == "almost" and 40 or 0
		local left = {}
		for idx = 1, state.grid.total do if not state.cut[idx] then left[#left + 1] = idx end end
		for k = 1, #left - keep do
			local idx = left[k]
			state.cut[idx] = true
			state.cutCount = state.cutCount + 1
			local sec = Builder.sectionOf(state.grid, idx)
			state.secLeft[sec] = state.secLeft[sec] - 1
			pendingCut[#pendingCut + 1] = idx
		end
		if action == "finish" then
			for _, j in ipairs(state.jobs) do
				if not j.done then
					j.done = true
					state.jobsLeft = state.jobsLeft - 1
					pcall(function() j.prompt:Destroy() end)
					if j.kind ~= "line" and j.kind ~= "goal" then pcall(function() j.part:Destroy() end) end
				end
			end
			workspace:SetAttribute("JobsLeft", 0)
		end
		flushCuts(player)
	elseif action == "moles" then
		for _, m in ipairs(state.moles) do bonk(player, m) end
	elseif action == "weather" then
		local names = { "Sunny", "Cloudy", "Rain", "Storm", "Fog", "Snow", "Night", "Sunset" }
		local cur = table.find(names, state.weather) or 0
		setWeather(names[(cur % #names) + 1])
		AnnounceEvent:FireAllClients("weather", state.weather)
	elseif action == "bag" then
		d.Bag = bagMax(d)
		d.BagValue = d.BagValue + 100
	elseif action == "reset" then
		local fresh = defaults()
		fresh.Pass = d.Pass
		data[player] = fresh
		d = fresh
		if state.lead == player then loadForLead() end
		giveMower(player)
	else
		return false, "unknown"
	end
	pushStats(player)
	return true
end

---------------------------------------------------------------- players
local function dailyReward(player)
	local d = data[player]
	local today = math.floor(os.time() / 86400)
	if d.Daily.day >= today then return end
	if d.Daily.day == today - 1 then d.Daily.streak = math.min(7, d.Daily.streak + 1) else d.Daily.streak = 1 end
	d.Daily.day = today
	local day = d.Daily.streak
	local cash = Config.DAILY.cashSquares * day * Config.groundPay(d.Ground)
	d.Cash = d.Cash + cash
	d.Stars = d.Stars + Config.DAILY.stars * day
	task.delay(6, function()
		if player.Parent then AnnounceEvent:FireClient(player, "daily", day, cash, Config.DAILY.stars * day) end
	end)
end

local function checkPasses(player)
	local d = data[player]
	for key, p in pairs(Config.PASSES) do
		if p.id ~= 0 then
			local ok, owns = pcall(function() return MarketplaceService:UserOwnsGamePassAsync(player.UserId, p.id) end)
			d.Pass[key] = ok and owns or false
		end
	end
end

local function onPlayerAdded(player)
	local d = defaults()
	local ok = true
	if store then
		local saved
		ok, saved = pcall(function() return store:GetAsync("p_" .. player.UserId) end)
		if ok and type(saved) == "table" then
			for k, v in pairs(saved) do d[k] = v end
			-- new upgrade or perk lines added since the save
			for _, k in ipairs(Config.UPGRADE_ORDER) do d.Up[k] = d.Up[k] or 1 end
			for _, k in ipairs(Config.PERK_ORDER) do d.Perk[k] = d.Perk[k] or 1 end
			d.Pass = {}
			d.Ground = math.clamp(tonumber(d.Ground) or 1, 1, Clubs.count)
			d.Tool = math.clamp(tonumber(d.Tool) or 1, 1, #Config.TOOLS)
		end
	end
	if not player.Parent then return end
	data[player] = d
	loaded[player] = ok -- a failed load plays on defaults but never saves over the real data
	if not ok then
		task.delay(5, function() AnnounceEvent:FireClient(player, "info", "Roblox couldn't load your save. Progress this visit won't be saved.") end)
	end
	checkPasses(player)
	if d.Power <= 0 then d.Power = Config.powerSeconds(d) end
	dailyReward(player)

	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	for _, n in ipairs({ "Cash", "Ground", "Rating" }) do
		local v = Instance.new("NumberValue")
		v.Name = n
		v.Parent = ls
	end
	ls.Parent = player
	pushStats(player)
	player.CharacterAdded:Connect(function(char)
		char:WaitForChild("HumanoidRootPart")
		char:WaitForChild("Humanoid")
		task.wait(0.2)
		lastPos[player] = nil
		giveMower(player)
	end)
	if player.Character then giveMower(player) end
	-- the first player in becomes head groundsman: load their career
	if chooseLead() or state.club == nil then
		loadForLead()
	else
		player:LoadCharacter()
	end
end
Players.PlayerAdded:Connect(onPlayerAdded)
for _, p in ipairs(Players:GetPlayers()) do task.spawn(onPlayerAdded, p) end

Players.PlayerRemoving:Connect(function(player)
	save(player)
	data[player] = nil
	loaded[player] = nil
	lastPos[player] = nil
	engineWant[player] = nil
	lastSnip[player] = nil
	charging[player] = nil
	fullWarned[player] = nil
	if state.lead == player then
		state.lead = nil
		if chooseLead() and state.lead then
			AnnounceEvent:FireAllClients("info", state.lead.DisplayName .. " is head groundsman now")
			loadForLead()
		end
	end
end)

game:BindToClose(function()
	for _, player in ipairs(Players:GetPlayers()) do save(player) end
end)

---------------------------------------------------------------- loops
GetState.OnServerInvoke = function()
	while state.loading or not state.grid do task.wait(0.2) end
	return state.club.id, cutString(), state.version
end

-- nobody here yet (Studio, a fresh server): show the first ground
task.delay(3, function()
	if state.club == nil then loadGround(1, nil) end
end)

task.spawn(function()
	local last = os.clock()
	while true do
		task.wait(0.1)
		local now = os.clock()
		local dt = math.min(0.5, now - last)
		last = now
		local ok, err = pcall(tick, dt)
		if not ok then warn("[GrassCutter] tick: " .. tostring(err)) end
		-- running into a mole bonks it
		local okM, errM = pcall(function()
		if state.phase == "moles" then
			for _, player in ipairs(Players:GetPlayers()) do
				local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
				if hrp then
					for _, m in ipairs(state.moles) do
						if m.Parent and not m:GetAttribute("Bonked") then
							local dx, dz = hrp.Position.X - m.Position.X, hrp.Position.Z - m.Position.Z
							if dx * dx + dz * dz < 20 then bonk(player, m) end
						end
					end
				end
			end
		end
		end)
		if not okM then warn("[GrassCutter] moles: " .. tostring(errM)) end
	end
end)

task.spawn(function()
	while true do
		task.wait(Config.WEATHER_EVERY)
		if not state.loading and state.club then
			setWeather(rollWeather(state.club))
			AnnounceEvent:FireAllClients("weather", state.weather)
		end
	end
end)

task.spawn(function()
	while true do
		task.wait(90)
		for _, player in ipairs(Players:GetPlayers()) do task.spawn(save, player) end
	end
end)

-- bag, cash and battery numbers for players who are not mowing
task.spawn(function()
	while true do
		task.wait(1)
		for _, player in ipairs(Players:GetPlayers()) do
			if not player:GetAttribute("Engine") then pushStats(player) end
		end
	end
end)
