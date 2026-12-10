-- GrassServer (Script in ServerScriptService)
-- Owns the one true grass state. Reads every player's mower position ten
-- times a second, cuts the cells under it, pays cash, saves progress, runs
-- the weather and moves the server up the pyramid when a ground is done.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local Lighting = game:GetService("Lighting")
local DataStoreService = game:GetService("DataStoreService")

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
local CutEvent = remote("RemoteEvent", "Cut")            -- server -> all: { cell indices }
local StadiumEvent = remote("RemoteEvent", "Stadium")    -- server -> all: clubId
local AnnounceEvent = remote("RemoteEvent", "Announce")  -- server -> all/one: kind, a, b
local PickEvent = remote("RemoteEvent", "Pick")          -- client -> server: clubId
local GetState = remote("RemoteFunction", "GetState")    -- client -> server
local BuyUpgrade = remote("RemoteFunction", "Buy")       -- client -> server: "Size" | "Speed" | "Cash"
remotes.Parent = folder

---------------------------------------------------------------- the current ground
local state = {
	club = nil, grid = nil, model = nil,
	cut = {}, cutCount = 0, version = 0,
	loading = true, completing = false,
	weather = "Sunny",
}

local function cutString()
	local t = table.create and table.create(state.grid.total) or {}
	for i = 1, state.grid.total do
		t[i] = state.cut[i] and "1" or "0"
	end
	return table.concat(t)
end

GetState.OnServerInvoke = function()
	while state.loading do task.wait(0.2) end
	return state.club.id, cutString(), state.version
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
pcall(function() store = DataStoreService:GetDataStore("GrassCutter_v1") end)
local data = {} -- [player] = { Cash, Size, Speed, CashLv, Cells, Grounds }

local function defaults()
	return { Cash = 0, Size = 1, Speed = 1, CashLv = 1, Cells = 0, Grounds = 0 }
end

local function pushStats(player)
	local d = data[player]
	if not d then return end
	player:SetAttribute("Cash", d.Cash)
	player:SetAttribute("SizeLv", d.Size)
	player:SetAttribute("SpeedLv", d.Speed)
	player:SetAttribute("CashLv", d.CashLv)
	local ls = player:FindFirstChild("leaderstats")
	if ls then
		ls.Cash.Value = math.floor(d.Cash)
		ls.Grounds.Value = d.Grounds
		ls.Cut.Value = d.Cells
	end
end

local function save(player)
	local d = data[player]
	if not (store and d) then return end
	pcall(function() store:SetAsync("p_" .. player.UserId, d) end)
end

---------------------------------------------------------------- the mower
local function mowerRadius(player)
	local d = data[player]
	return Config.cutRadiusMetres(d and d.Size or 1) * S
end

local function giveMower(player)
	local char = player.Character
	if not char then return end
	local hrp = char:FindFirstChild("HumanoidRootPart")
	local hum = char:FindFirstChildOfClass("Humanoid")
	if not (hrp and hum) then return end
	local old = char:FindFirstChild("Mower")
	if old then old:Destroy() end
	hum.WalkSpeed = Config.walkSpeed(data[player] and data[player].Speed or 1)

	local r = mowerRadius(player)
	local width = math.max(3, r * 2)
	local depth = math.max(2.5, math.min(r, 8))
	local mower = Instance.new("Model")
	mower.Name = "Mower"
	local hue = (player.UserId % 360) / 360
	local body = Color3.fromHSV(hue, 0.75, 0.95)
	local floorY = -(hum.HipHeight + hrp.Size.Y / 2)
	local deckCF = hrp.CFrame * CFrame.new(0, floorY + 0.7, -(2 + depth / 2))
	local function p(size, cf, color, mat, shape)
		local q = Instance.new("Part")
		q.Size = size; q.CFrame = cf; q.Color = color; q.Material = mat or Enum.Material.SmoothPlastic
		if shape then q.Shape = shape end
		q.CanCollide = false; q.CanQuery = false; q.CanTouch = false; q.Massless = true; q.Anchored = false
		q.TopSurface = Enum.SurfaceType.Smooth; q.BottomSurface = Enum.SurfaceType.Smooth
		q.Parent = mower
		local w = Instance.new("WeldConstraint")
		w.Part0 = hrp; w.Part1 = q; w.Parent = q
		return q
	end
	-- cutting deck, engine, fuel cap, grass bag, wheels, handle
	local deck = p(Vector3.new(width, 0.7, depth), deckCF, body, Enum.Material.SmoothPlastic)
	deck.Name = "Deck"
	p(Vector3.new(width + 0.1, 0.2, depth + 0.1), deckCF * CFrame.new(0, -0.3, 0), Color3.fromRGB(30, 30, 32), Enum.Material.Metal)
	p(Vector3.new(1.3, 1.5, 1.5), deckCF * CFrame.new(0, 0.95, -0.1) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(45, 45, 50), Enum.Material.Metal, Enum.PartType.Cylinder)
	p(Vector3.new(0.3, 0.5, 0.5), deckCF * CFrame.new(0, 1.75, -0.1) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(230, 40, 40), Enum.Material.SmoothPlastic, Enum.PartType.Cylinder)
	p(Vector3.new(math.min(width * 0.7, 2.6), 1.3, 1.4), deckCF * CFrame.new(0, 0.7, depth / 2 + 0.6), Color3.fromRGB(40, 70, 40), Enum.Material.Fabric)
	for _, sx in ipairs({ -1, 1 }) do
		for _, sz in ipairs({ -1, 1 }) do
			local wheel = p(Vector3.new(0.4, 1.1, 1.1), deckCF * CFrame.new(sx * (width / 2 + 0.15), -0.1, sz * (depth / 2 - 0.4)), Color3.fromRGB(25, 25, 25), Enum.Material.Rubber, Enum.PartType.Cylinder)
			p(Vector3.new(0.42, 0.5, 0.5), wheel.CFrame, Color3.fromRGB(200, 200, 200), Enum.Material.Metal, Enum.PartType.Cylinder)
		end
	end
	local barY = (hrp.CFrame * CFrame.new(0, -0.2, -0.9)).Position
	for _, sx in ipairs({ -0.9, 0.9 }) do
		local a = (deckCF * CFrame.new(sx, 0.3, depth / 2 - 0.2)).Position
		local b = (hrp.CFrame * CFrame.new(sx, -0.2, -0.9)).Position
		local len = (b - a).Magnitude
		p(Vector3.new(0.18, 0.18, len), CFrame.lookAt((a + b) / 2, b), Color3.fromRGB(60, 60, 60), Enum.Material.Metal)
	end
	p(Vector3.new(2.1, 0.22, 0.22), CFrame.new(barY) * (hrp.CFrame - hrp.CFrame.Position), Color3.fromRGB(20, 20, 20), Enum.Material.Rubber)
	if Config.SOUNDS.mower ~= "" then
		local s = Instance.new("Sound")
		s.SoundId = Config.SOUNDS.mower; s.Looped = true; s.Volume = 0.25; s.RollOffMaxDistance = 80
		s.Parent = deck
		s:Play()
	end
	mower.Parent = char
end

---------------------------------------------------------------- cutting
local lastPos = {}
local pendingCut = {}

local function payPerCell(player)
	local d = data[player]
	local div = Config.DIVISION_PAY[state.club.division] or 1
	return div * Config.cashMultiplier(d.CashLv) * (workspace:GetAttribute("WeatherMult") or 1)
end

local function cutAt(player, x, z, r)
	local g = state.grid
	local reach = r + math.max(g.csx, g.csz) * 0.35
	local ix0 = math.max(0, math.floor((x - reach + g.gx) / g.csx))
	local ix1 = math.min(g.nx - 1, math.floor((x + reach + g.gx) / g.csx))
	local iz0 = math.max(0, math.floor((z - reach + g.gz) / g.csz))
	local iz1 = math.min(g.nz - 1, math.floor((z + reach + g.gz) / g.csz))
	local count = 0
	local r2 = reach * reach
	for iz = iz0, iz1 do
		local cz = -g.gz + (iz + 0.5) * g.csz
		for ix = ix0, ix1 do
			local cx = -g.gx + (ix + 0.5) * g.csx
			local dx, dz = cx - x, cz - z
			if dx * dx + dz * dz <= r2 then
				local idx = iz * g.nx + ix + 1
				if not state.cut[idx] then
					state.cut[idx] = true
					state.cutCount = state.cutCount + 1
					pendingCut[#pendingCut + 1] = idx
					count = count + 1
				end
			end
		end
	end
	return count
end

local completeStadium -- defined below

local function mowTick()
	if state.loading or state.completing then return end
	local g = state.grid
	for _, player in ipairs(Players:GetPlayers()) do
		local d = data[player]
		local char = player.Character
		local deck = char and char:FindFirstChild("Mower") and char.Mower:FindFirstChild("Deck")
		local hum = char and char:FindFirstChildOfClass("Humanoid")
		if d and deck and hum and hum.Health > 0 then
			local pos = deck.Position
			local r = mowerRadius(player)
			local onPitch = pos.Y < 8 and math.abs(pos.X) < g.gx + r and math.abs(pos.Z) < g.gz + r
			if onPitch then
				local cells = 0
				local from = lastPos[player]
				if from and (from - pos).Magnitude < 60 then
					local dist = (Vector3.new(pos.X, 0, pos.Z) - Vector3.new(from.X, 0, from.Z)).Magnitude
					local steps = math.max(1, math.ceil(dist / math.max(1, r * 0.8)))
					for i = 1, steps do
						local p = from:Lerp(pos, i / steps)
						cells = cells + cutAt(player, p.X, p.Z, r)
					end
				else
					cells = cutAt(player, pos.X, pos.Z, r)
				end
				if cells > 0 then
					d.Cash = d.Cash + cells * payPerCell(player)
					d.Cells = d.Cells + cells
					pushStats(player)
				end
			end
			lastPos[player] = pos
		end
	end
	if #pendingCut > 0 then
		CutEvent:FireAllClients(pendingCut)
		pendingCut = {}
		workspace:SetAttribute("Progress", state.cutCount)
		if state.cutCount >= g.total then completeStadium() end
	end
end

---------------------------------------------------------------- loading a ground
local function respawnAll()
	for _, player in ipairs(Players:GetPlayers()) do
		task.spawn(function() player:LoadCharacter() end)
	end
end

local function loadStadium(club)
	state.loading = true
	state.version = state.version + 1
	if state.model then state.model:Destroy() end
	local model, grid = Builder.build(club, workspace)
	state.model, state.grid, state.club = model, grid, club
	state.cut, state.cutCount = {}, 0
	pendingCut = {}
	lastPos = {}
	workspace:SetAttribute("ClubId", club.id)
	workspace:SetAttribute("Total", grid.total)
	workspace:SetAttribute("Progress", 0)
	workspace:SetAttribute("BladesPerCell", grid.bladesPerCell)
	setWeather(rollWeather(club))
	state.loading = false
	state.completing = false
	StadiumEvent:FireAllClients(club.id, state.version)
	respawnAll()
	print(("[GrassCutter] Loaded %s (%s): %d grass cells, weather %s"):format(club.stadium, club.name, grid.total, state.weather))
end

completeStadium = function()
	if state.completing then return end
	state.completing = true
	local club = state.club
	local i = Clubs.indexOf(club.id) or 0
	local nextClub = Clubs.list[(i % Clubs.count) + 1]
	local bonusPerCell = Config.DIVISION_PAY[club.division] or 1
	for _, player in ipairs(Players:GetPlayers()) do
		local d = data[player]
		if d then
			d.Cash = d.Cash + Config.COMPLETE_BONUS_CELLS * bonusPerCell * Config.cashMultiplier(d.CashLv)
			d.Grounds = d.Grounds + 1
			pushStats(player)
			save(player)
		end
	end
	local promoted = nextClub.division ~= club.division
	AnnounceEvent:FireAllClients("complete", club.stadium, nextClub.stadium, promoted and nextClub.division or nil)
	task.delay(Config.NEXT_STADIUM_DELAY, function()
		if state.club == club then loadStadium(nextClub) end
	end)
end

---------------------------------------------------------------- players
local function canPick(player)
	if Config.ANYONE_CAN_PICK or RunService:IsStudio() then return true end
	if game.CreatorType == Enum.CreatorType.User and player.UserId == game.CreatorId then return true end
	return table.find(Config.ADMINS, player.UserId) ~= nil
end

local function findClub(text)
	text = string.lower(text)
	if Clubs.get(text) then return Clubs.get(text) end
	for _, c in ipairs(Clubs.list) do
		if string.find(string.lower(c.name), text, 1, true) or string.find(string.lower(c.stadium), text, 1, true) then return c end
	end
	return nil
end

local function pick(player, clubId)
	if typeof(clubId) ~= "string" then return end
	if not canPick(player) then
		AnnounceEvent:FireClient(player, "info", "Only the host can change the stadium")
		return
	end
	local club = findClub(clubId)
	if club then
		AnnounceEvent:FireAllClients("info", player.DisplayName .. " picked " .. club.stadium)
		loadStadium(club)
	end
end
PickEvent.OnServerEvent:Connect(pick)

BuyUpgrade.OnServerInvoke = function(player, key)
	local d = data[player]
	local field = ({ Size = "Size", Speed = "Speed", Cash = "CashLv" })[key]
	if not (d and field) then return false end
	local level = d[field]
	if level >= Config.UPGRADES[key].max then return false, "max" end
	local cost = Config.upgradeCost(key, level + 1)
	if d.Cash < cost then return false, "cash" end
	d.Cash = d.Cash - cost
	d[field] = level + 1
	pushStats(player)
	if key ~= "Cash" then giveMower(player) end
	return true
end

local function onPlayerAdded(player)
	local d = defaults()
	if store then
		local ok, saved = pcall(function() return store:GetAsync("p_" .. player.UserId) end)
		if ok and type(saved) == "table" then
			for k, v in pairs(saved) do d[k] = v end
		end
	end
	data[player] = d
	local ls = Instance.new("Folder")
	ls.Name = "leaderstats"
	for _, n in ipairs({ "Cash", "Grounds", "Cut" }) do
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
	player.Chatted:Connect(function(msg)
		local arg = string.match(msg, "^[/!]stadium%s+(.+)$")
		if arg then pick(player, arg) end
	end)
	if player.Character then giveMower(player) end
end
Players.PlayerAdded:Connect(onPlayerAdded)
for _, p in ipairs(Players:GetPlayers()) do task.spawn(onPlayerAdded, p) end

Players.PlayerRemoving:Connect(function(player)
	save(player)
	data[player] = nil
	lastPos[player] = nil
end)

game:BindToClose(function()
	for _, player in ipairs(Players:GetPlayers()) do save(player) end
end)

---------------------------------------------------------------- loops
local startClub = (Config.START_CLUB and Clubs.get(Config.START_CLUB)) or Clubs.list[1]
loadStadium(startClub)

task.spawn(function()
	while true do
		task.wait(0.1)
		local ok, err = pcall(mowTick)
		if not ok then warn("[GrassCutter] mow tick: " .. tostring(err)) end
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
		task.wait(120)
		for _, player in ipairs(Players:GetPlayers()) do save(player) end
	end
end)
