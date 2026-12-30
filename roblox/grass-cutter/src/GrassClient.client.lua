-- GrassClient (LocalScript in StarterPlayer.StarterPlayerScripts)
-- Everything you see and touch: the grass (terrain far away, real 3D blades
-- close up), snipping and mowing with their animations, the HUD, shop,
-- perks, career, store, the inspector and scout, the Mole King, the intro,
-- the admin panel, fans, weather and screen shake. The server owns every
-- number; this script only shows it and sends what you want to do.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local UserInputService = game:GetService("UserInputService")
local Lighting = game:GetService("Lighting")
local SoundService = game:GetService("SoundService")
local Debris = game:GetService("Debris")

local player = Players.LocalPlayer
local folder = ReplicatedStorage:WaitForChild("GrassCutter")
local Config = require(folder:WaitForChild("Config"))
local Clubs = require(folder:WaitForChild("Clubs"))
local Builder = require(folder:WaitForChild("StadiumBuilder"))
local remotes = folder:WaitForChild("Remotes")
local CutEvent = remotes:WaitForChild("Cut")
local StadiumEvent = remotes:WaitForChild("Stadium")
local AnnounceEvent = remotes:WaitForChild("Announce")
local SnipEvent = remotes:WaitForChild("Snip")
local EngineEvent = remotes:WaitForChild("Engine")
local ActEvent = remotes:WaitForChild("Act")
local BonkEvent = remotes:WaitForChild("Bonk")
local GetState = remotes:WaitForChild("GetState")
local BuyEvent = remotes:WaitForChild("Buy")
local AdminEvent = remotes:WaitForChild("Admin")
local S = Config.STUDS_PER_METRE

---------------------------------------------------------------- numbers
local function comma(n)
	local s = tostring(math.floor(n))
	local out = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	if out:sub(1, 1) == "," then out = out:sub(2) end
	return out
end
local SUFFIX = { "K", "M", "B", "T", "Qa", "Qi", "Sx", "Sp", "Oc", "No", "Dc" }
local function short(n)
	n = tonumber(n) or 0
	if n < 10000 then return comma(n) end
	local i = 0
	local v = n
	while v >= 1000 and i < #SUFFIX do
		v = v / 1000
		i = i + 1
	end
	v = math.floor(v * 10) / 10 -- round down first, so 999,950 never shows as "1000.0K"
	if v >= 1000 and i < #SUFFIX then v = math.floor(v / 100) / 10; i = i + 1 end
	return string.format("%.1f", v):gsub("%.0$", "") .. SUFFIX[i]
end
local function money(n) return "£" .. short(n) end
local function attr(name, default) local v = player:GetAttribute(name) if v == nil then return default end return v end
local function toolNow() return Config.TOOLS[attr("Tool", 1)] or Config.TOOLS[1] end

---------------------------------------------------------------- sound
local function play(id, speed, volume, parent)
	if not id or id == "" then return end
	local snd = Instance.new("Sound")
	snd.SoundId = id
	snd.PlaybackSpeed = speed or 1
	snd.Volume = volume or 0.4
	snd.Parent = parent or SoundService
	snd:Play()
	Debris:AddItem(snd, 4)
end
local function jingle(up)
	local notes = up and { 1, 1.26, 1.5, 2, 2.52 } or { 1, 1.26, 1.5, 2 }
	for i, sp in ipairs(notes) do
		task.delay((i - 1) * 0.12, function() play(Config.SOUNDS.complete, sp, 0.5) end)
	end
end
if Config.SOUNDS.music ~= "" then
	local m = Instance.new("Sound")
	m.SoundId = Config.SOUNDS.music; m.Looped = true; m.Volume = 0.15; m.Parent = SoundService
	m:Play()
end

---------------------------------------------------------------- screen shake (decaying trauma, game-feel skill)
local trauma = 0
local function shake(amount) trauma = math.min(1, trauma + amount) end
RunService:BindToRenderStep("GrassShake", Enum.RenderPriority.Camera.Value + 1, function(dt)
	if trauma <= 0 then return end
	trauma = math.max(0, trauma - dt * 1.6)
	local s = trauma * trauma
	local t = os.clock() * 30
	local cam = workspace.CurrentCamera
	cam.CFrame = cam.CFrame * CFrame.Angles(math.rad(1.2) * s * math.sin(t * 1.7), math.rad(1.2) * s * math.sin(t * 2.3), math.rad(0.8) * s * math.sin(t * 1.1))
end)

---------------------------------------------------------------- the grass
local terrain = workspace:FindFirstChildOfClass("Terrain")
local useTerrain = Config.GRASS_STYLE == "terrain" and terrain ~= nil
local grassFolder = nil
local bladeFolder = nil
local cells = {}      -- blocks style: every square's part. terrain style: cut tiles.
local cutLocal = {}
local tutSignals = { sold = 0, shop = 0, bought = 0 } -- the tutorial listens to these
local titleUp = false -- the title screen is showing
local nudge -- a short "why nothing happened" line, defined with the HUD
local markers = {}
local golden = {}
local grid, club = nil, nil
local buildVersion = 0
local highlighted = false
local TURF = Config.TURF_HEIGHT or 1.4

-- Long grass: dark, olive and scruffy. Cut grass: bright, clean, two-tone stripes.
local UNCUT = Color3.fromRGB(62, 86, 30)
local STRIPE_LIGHT = Color3.fromRGB(150, 232, 86)
local STRIPE_DARK = Color3.fromRGB(58, 168, 52)
local FLASH = Color3.fromRGB(235, 255, 170)
local GOLD = Color3.fromRGB(255, 205, 50)
local BLADE_COLOURS = {
	Color3.fromRGB(58, 92, 28), Color3.fromRGB(72, 110, 34), Color3.fromRGB(86, 124, 40),
	Color3.fromRGB(66, 100, 30), Color3.fromRGB(98, 132, 46), Color3.fromRGB(80, 96, 34),
}

if useTerrain then
	pcall(function() terrain.Decoration = true end)
	pcall(function() terrain.GrassLength = Config.GRASS_LENGTH end)
	pcall(function()
		terrain:SetMaterialColor(Enum.Material.Grass, UNCUT)
		terrain:SetMaterialColor(Enum.Material.Ground, Color3.fromRGB(70, 140, 50))
	end)
end

-- Mowing stripes run across the pitch, 5.5 m wide (times the ground's size).
local function stripeColour(x, idx)
	local band = math.floor((x + grid.L / 2) / (5.5 * S * (grid.scale or 1))) % 2
	local c = band == 0 and STRIPE_LIGHT or STRIPE_DARK
	return c:Lerp(Color3.fromRGB(170, 240, 110), ((idx * 7919) % 97) / 97 * 0.05)
end

local function newPart(size, pos, color, parent)
	local p = Instance.new("Part")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = Enum.Material.Grass
	p.Size = size
	p.Position = pos
	p.Color = color
	p.Parent = parent or grassFolder
	return p
end

---------------- real blades close to you
-- Each uncut square near you grows a tuft of thin, tapered, swaying blades.
-- Further away Roblox's terrain grass takes over. When a square is cut its
-- blades fly off (snipped tops spin away; mowed blades spray backwards).
local B = Config.BLADES
local bladePool = {}
local tufts = {}       -- [cell index] = { parts = {...}, base = {CFrame...}, h = {...}, phase = n }
local tuftCount = 0
local flying = 0

local function takeBlade()
	local p = table.remove(bladePool)
	if p then return p end
	p = Instance.new("WedgePart")
	p.Anchored = true
	p.CanCollide = false
	p.CanQuery = false
	p.CanTouch = false
	p.CastShadow = false
	p.Material = Enum.Material.SmoothPlastic
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	return p
end
local function giveBack(p)
	p.Parent = nil
	p.Transparency = 0
	if #bladePool < 4000 then table.insert(bladePool, p) else p:Destroy() end
end

local function growTuft(idx)
	if tufts[idx] or cutLocal[idx] or not bladeFolder then return end
	local x, z = Builder.cellCenter(grid, idx)
	local rng = Random.new(idx * 7919 + 17)
	local t = { parts = {}, base = {}, h = {}, phase = rng:NextNumber(0, 6.28) }
	local isGold = golden[idx]
	for k = 1, B.perCell do
		local p = takeBlade()
		local h = rng:NextNumber(B.height[1], B.height[2])
		local w = rng:NextNumber(0.35, 0.6)
		p.Size = Vector3.new(0.12, h, w)
		local bx = x + rng:NextNumber(-1.9, 1.9)
		local bz = z + rng:NextNumber(-1.9, 1.9)
		-- the blade's foot on the turf, turned and leaning a little
		local foot = CFrame.new(bx, TURF - 0.25, bz) * CFrame.Angles(0, rng:NextNumber(0, 6.28), 0)
			* CFrame.Angles(rng:NextNumber(-0.25, 0.25), 0, rng:NextNumber(-0.25, 0.25))
		p.CFrame = foot * CFrame.new(0, h / 2, 0)
		if isGold then
			p.Color = GOLD
			p.Material = Enum.Material.Neon
		else
			p.Color = BLADE_COLOURS[rng:NextInteger(1, #BLADE_COLOURS)]:Lerp(Color3.fromRGB(150, 170, 70), rng:NextNumber(0, 0.15))
			p.Material = Enum.Material.SmoothPlastic
		end
		p.Parent = bladeFolder
		t.parts[k] = p
		t.base[k] = foot
		t.h[k] = h
	end
	tufts[idx] = t
	tuftCount = tuftCount + 1
end

local function dropTuft(idx)
	local t = tufts[idx]
	if not t then return end
	for _, p in ipairs(t.parts) do giveBack(p) end
	tufts[idx] = nil
	tuftCount = tuftCount - 1
end

-- the cut: blades leave with a little show
local flyInfo = TweenInfo.new(0.55, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local function cutTuft(idx, style, from)
	local t = tufts[idx]
	if not t then return end
	tufts[idx] = nil
	tuftCount = tuftCount - 1
	if flying > 600 then
		for _, p in ipairs(t.parts) do giveBack(p) end
		return
	end
	for k, p in ipairs(t.parts) do
		flying = flying + 1
		local h = t.h[k]
		local goal
		if style == "snip" then
			-- the top half is snipped off and tumbles away
			local pos = p.Position + Vector3.new(math.random() * 4 - 2, 2 + math.random() * 3, math.random() * 4 - 2)
			goal = { CFrame = CFrame.new(pos) * CFrame.Angles(math.random() * 6, math.random() * 6, math.random() * 6), Size = Vector3.new(0.1, h * 0.4, 0.3), Transparency = 1 }
		else
			-- mowed: sucked under the deck and sprayed out of the back
			local away = from and (p.Position - from) or Vector3.new(0, 0, 1)
			away = Vector3.new(away.X, 0, away.Z)
			if away.Magnitude < 0.1 then away = Vector3.new(0, 0, 1) end
			local pos = p.Position + away.Unit * (3 + math.random() * 5) + Vector3.new(0, 1 + math.random() * 3, 0)
			goal = { CFrame = CFrame.new(pos) * CFrame.Angles(math.random() * 6, math.random() * 6, math.random() * 6), Size = Vector3.new(0.08, 0.3, 0.2), Transparency = 1 }
		end
		local tw = TweenService:Create(p, flyInfo, goal)
		tw.Completed:Connect(function()
			flying = flying - 1
			giveBack(p)
		end)
		tw:Play()
	end
end

-- keep tufts on every uncut square near you, none far away
local function refreshTufts()
	if not (grid and bladeFolder) then return end
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	local cam = workspace.CurrentCamera
	local centre = hrp and hrp.Position or (cam and cam.Focus.Position) or Vector3.zero
	local R = B.radius
	local ix0 = math.max(0, math.floor((centre.X - R + grid.gx) / grid.csx))
	local ix1 = math.min(grid.nx - 1, math.floor((centre.X + R + grid.gx) / grid.csx))
	local iz0 = math.max(0, math.floor((centre.Z - R + grid.gz) / grid.csz))
	local iz1 = math.min(grid.nz - 1, math.floor((centre.Z + R + grid.gz) / grid.csz))
	local want = {}
	for iz = iz0, iz1 do
		local cz = -grid.gz + (iz + 0.5) * grid.csz
		for ix = ix0, ix1 do
			local cx = -grid.gx + (ix + 0.5) * grid.csx
			local dx, dz = cx - centre.X, cz - centre.Z
			if dx * dx + dz * dz <= R * R then
				local idx = iz * grid.nx + ix + 1
				if not cutLocal[idx] then
					want[idx] = true
					growTuft(idx)
				end
			end
		end
	end
	for idx in pairs(tufts) do
		if not want[idx] then dropTuft(idx) end
	end
end

-- sway: every blade bends in the wind and away from your legs
local swayParts, swayCFs = {}, {}
local function swayTufts()
	if not B.sway or tuftCount == 0 then return end
	local now = os.clock()
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	local hx, hz = hrp and hrp.Position.X or 1e9, hrp and hrp.Position.Z or 1e9
	local wind = (workspace:GetAttribute("Weather") == "Storm" and 0.3) or 0.1
	local n = 0
	for _, t in pairs(tufts) do
		local a = math.sin(now * 1.7 + t.phase) * wind
		local b = math.cos(now * 1.3 + t.phase * 0.7) * wind * 0.6
		for k, p in ipairs(t.parts) do
			local foot = t.base[k]
			local fx, fz = foot.X, foot.Z
			local dx, dz = fx - hx, fz - hz
			local d2 = dx * dx + dz * dz
			local bendX, bendZ = a, b
			if d2 < 9 then
				-- pushed flat as you walk through
				local push = (1 - math.sqrt(d2) / 3) * 0.9
				local len = math.sqrt(d2) + 0.01
				bendX = bendX + (dz / len) * push
				bendZ = bendZ - (dx / len) * push
			end
			n = n + 1
			swayParts[n] = p
			swayCFs[n] = CFrame.new(fx, foot.Y, fz) * CFrame.Angles(bendX, 0, bendZ) * (foot - foot.Position) * CFrame.new(0, t.h[k] / 2, 0)
		end
	end
	for i = n + 1, #swayParts do swayParts[i] = nil; swayCFs[i] = nil end
	workspace:BulkMoveTo(swayParts, swayCFs, Enum.BulkMoveMode.FireCFrameChanged)
end

-- A fresh cut flashes bright, pops up and settles into its stripe colour.
local popInfo = TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out)
local function pop(p, colour, x, z)
	p.Color = FLASH
	p.Material = Enum.Material.Neon
	p.Size = Vector3.new(p.Size.X, 0.7, p.Size.Z)
	p.Position = Vector3.new(x, 0.35, z)
	TweenService:Create(p, popInfo, { Color = colour, Size = Vector3.new(p.Size.X, 0.2, p.Size.Z), Position = Vector3.new(x, 0.1, z) }):Play()
	task.delay(0.45, function() if p.Parent then p.Material = Enum.Material.Grass end end)
end

local function cutSquare(idx, live, style, from)
	local x, z = Builder.cellCenter(grid, idx)
	if live then cutTuft(idx, style, from) else dropTuft(idx) end
	if useTerrain then
		if cells[idx] then return end
		terrain:FillBlock(CFrame.new(x, 2, z), Vector3.new(4, 4, 4), Enum.Material.Air)
		local colour = stripeColour(x, idx)
		cells[idx] = newPart(Vector3.new(grid.csx + 0.02, 0.2, grid.csz + 0.02), Vector3.new(x, 0.1, z), colour)
		if live then pop(cells[idx], colour, x, z) end
	else
		local p = cells[idx]
		if p then
			p.Size = Vector3.new(p.Size.X, 0.2, p.Size.Z)
			p.Position = Vector3.new(x, 0.1, z)
			p.Color = stripeColour(x, idx)
			if live then pop(p, p.Color, x, z) end
		end
	end
	local m = markers[idx]
	if m then m:Destroy(); markers[idx] = nil end
end

local function buildGrass(clubId, cutStr)
	buildVersion = buildVersion + 1
	local myVersion = buildVersion
	if grassFolder then grassFolder:Destroy() end
	if bladeFolder then bladeFolder:Destroy() end
	tufts, tuftCount, bladePool = {}, 0, {}
	cells, cutLocal, markers, highlighted = {}, {}, {}, false
	club = Clubs.get(clubId)
	grid = Builder.grid(club)
	golden = Builder.goldenCells(club, grid)
	grassFolder = Instance.new("Folder")
	grassFolder.Name = "LocalGrass"
	grassFolder.Parent = workspace
	bladeFolder = Instance.new("Folder")
	bladeFolder.Name = "LocalBlades"
	bladeFolder.Parent = workspace
	if cutStr then
		for i = 1, #cutStr do
			if string.byte(cutStr, i) == 49 then cutLocal[i] = true end
		end
	end
	if useTerrain then
		terrain:Clear()
		-- firm ground, then a raised layer of long grass on top that cutting takes away
		terrain:FillBlock(CFrame.new(0, -2, 0), Vector3.new(2 * grid.gx, 4, 2 * grid.gz), Enum.Material.Ground)
		terrain:FillBlock(CFrame.new(0, TURF / 2, 0), Vector3.new(2 * grid.gx, TURF, 2 * grid.gz), Enum.Material.Grass)
		local n = 0
		for idx in pairs(cutLocal) do
			if myVersion ~= buildVersion then return end
			cutSquare(idx)
			n = n + 1
			if n % 400 == 0 then task.wait() end
		end
	else
		local rng = Random.new(#clubId * 7919)
		for idx = 1, grid.total do
			if myVersion ~= buildVersion then return end
			local x, z = Builder.cellCenter(grid, idx)
			local h = TURF * rng:NextNumber(0.9, 1.05)
			cells[idx] = newPart(Vector3.new(grid.csx * 1.02, h, grid.csz * 1.02), Vector3.new(x, h / 2, z),
				UNCUT:Lerp(Color3.fromRGB(110, 150, 60), rng:NextNumber() * 0.25))
			if cutLocal[idx] then cutSquare(idx) end
			if idx % 700 == 0 then task.wait() end
		end
	end
	-- golden turf: a gold glow over each golden square still standing
	for idx in pairs(golden) do
		if not cutLocal[idx] then
			local x, z = Builder.cellCenter(grid, idx)
			local p = newPart(Vector3.new(grid.csx * 0.9, 0.15, grid.csz * 0.9), Vector3.new(x, TURF + 0.05, z), GOLD)
			p.Material = Enum.Material.Neon
			p.Transparency = 0.35
			local l = Instance.new("PointLight")
			l.Color = GOLD; l.Brightness = 1.5; l.Range = 10
			l.Parent = p
			markers[idx] = p
		end
	end
end

-- Find-the-last-blades mode: a glowing pink pole stands on every square left.
local function highlightLeft()
	if highlighted or not grid then return end
	highlighted = true
	for idx = 1, grid.total do
		if not cutLocal[idx] then
			local x, z = Builder.cellCenter(grid, idx)
			if markers[idx] then markers[idx]:Destroy() end
			local p = newPart(Vector3.new(0.6, 16, 0.6), Vector3.new(x, 8, z), Color3.fromRGB(255, 60, 200))
			p.Material = Enum.Material.Neon
			markers[idx] = p
		end
	end
end

task.spawn(function()
	while true do
		task.wait(0.2)
		local ok, err = pcall(refreshTufts)
		if not ok then warn("[GrassCutter] blades: " .. tostring(err)) end
	end
end)

---------------------------------------------------------------- clippings
local clipPart = Instance.new("Part")
clipPart.Anchored = true; clipPart.CanCollide = false; clipPart.CanQuery = false; clipPart.CanTouch = false
clipPart.Transparency = 1; clipPart.Size = Vector3.new(1, 1, 1); clipPart.Name = "Clippings"
clipPart.Parent = workspace
local clip = Instance.new("ParticleEmitter")
clip.Color = ColorSequence.new(Color3.fromRGB(190, 255, 90), Color3.fromRGB(60, 170, 40))
clip.Size = NumberSequence.new(0.4, 0.1)
clip.LightEmission = 0.4
clip.Rotation = NumberRange.new(0, 360)
clip.RotSpeed = NumberRange.new(-300, 300)
clip.Lifetime = NumberRange.new(0.5, 1.1)
clip.Speed = NumberRange.new(8, 16)
clip.SpreadAngle = Vector2.new(60, 60)
clip.Acceleration = Vector3.new(0, -40, 0)
clip.EmissionDirection = Enum.NormalId.Top
clip.Rate = 0
clip.Parent = clipPart

local onCutsArrived -- HUD hook, set below
CutEvent.OnClientEvent:Connect(function(list, byUserId)
	if not grid then return end
	local mine = byUserId == player.UserId
	local style = (mine and toolNow().action == "click") and "snip" or "mow"
	local from = nil
	local cutter = Players:GetPlayerByUserId(byUserId or 0)
	local deck = cutter and cutter.Character and cutter.Character:FindFirstChild("Mower") and cutter.Character.Mower:FindFirstChild("Deck")
	if deck then from = deck.Position end
	local sx, sz, n = 0, 0, 0
	local live = #list <= 300 -- a giant batch (admin "finish") skips the show
	for k, idx in ipairs(list) do
		if not cutLocal[idx] then
			cutLocal[idx] = true
			cutSquare(idx, live, style, from)
			if not live and k % 500 == 0 then task.wait() end
			local x, z = Builder.cellCenter(grid, idx)
			sx, sz, n = sx + x, sz + z, n + 1
		end
	end
	if n > 0 then
		local char = player.Character
		local hrp = char and char:FindFirstChild("HumanoidRootPart")
		local c = Vector3.new(sx / n, 1.4, sz / n)
		if hrp and (c - hrp.Position).Magnitude < 60 then
			clipPart.Position = c
			clip:Emit(math.min(60, 6 + n * 4))
		end
		if onCutsArrived then onCutsArrived(n, mine) end
	end
end)

---------------------------------------------------------------- your hands: snip, mow, bonk
-- Click tools: click / tap the grass to snip (hold to keep snipping).
-- Hold tools:  hold the mouse, R2, or press the big MOW button on a phone.
-- R: swap in a spare battery.  Q: empty your bag anywhere (with the pass).
local rayParams = RaycastParams.new()
rayParams.FilterType = Enum.RaycastFilterType.Exclude

local aimRing = Instance.new("Part")
aimRing.Name = "AimRing"
aimRing.Shape = Enum.PartType.Cylinder
aimRing.Anchored = true; aimRing.CanCollide = false; aimRing.CanQuery = false; aimRing.CanTouch = false
aimRing.Material = Enum.Material.Neon
aimRing.Transparency = 0.55
aimRing.CastShadow = false
aimRing.Parent = workspace

-- screenPos is in GUI space (InputObject.Position): ScreenPointToRay.
local GuiService = game:GetService("GuiService")
local function pointerRay(screenPos)
	local cam = workspace.CurrentCamera
	local ray = cam:ScreenPointToRay(screenPos.X, screenPos.Y)
	local ignore = { aimRing }
	if player.Character then table.insert(ignore, player.Character) end
	if bladeFolder then table.insert(ignore, bladeFolder) end
	local fans = workspace:FindFirstChild("LocalFans")
	if fans then table.insert(ignore, fans) end
	rayParams.FilterDescendantsInstances = ignore
	return workspace:Raycast(ray.Origin, ray.Direction * 500, rayParams)
end

-- the arm chops down: a quick snip with the right arm
local function armChop()
	local char = player.Character
	if not char then return end
	local upper = char:FindFirstChild("RightUpperArm")
	local motor = upper and upper:FindFirstChild("RightShoulder")
	if not motor then
		local torso = char:FindFirstChild("Torso")
		motor = torso and torso:FindFirstChild("Right Shoulder")
	end
	if not (motor and motor:IsA("Motor6D")) then return end
	local rest = motor:GetAttribute("RestC0")
	if not rest then
		rest = motor.C0
		motor:SetAttribute("RestC0", rest)
	end
	local down = TweenService:Create(motor, TweenInfo.new(0.07, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { C0 = rest * CFrame.Angles(math.rad(-75), 0, math.rad(10)) })
	down:Play()
	down.Completed:Connect(function()
		TweenService:Create(motor, TweenInfo.new(0.14, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { C0 = rest }):Play()
	end)
end

-- the scissors closing on the grass you clicked, drawn where you clicked
local function snipFx(pos)
	local a = newPart(Vector3.new(0.12, 0.12, 2.2), pos + Vector3.new(0, TURF + 0.6, 0), Color3.fromRGB(220, 225, 232), workspace)
	local b = newPart(Vector3.new(0.12, 0.12, 2.2), pos + Vector3.new(0, TURF + 0.6, 0), Color3.fromRGB(220, 225, 232), workspace)
	a.Material = Enum.Material.Metal; b.Material = Enum.Material.Metal
	local base = CFrame.new(pos + Vector3.new(0, TURF + 0.6, 0))
	a.CFrame = base * CFrame.Angles(0, math.rad(35), 0)
	b.CFrame = base * CFrame.Angles(0, math.rad(-35), 0)
	TweenService:Create(a, TweenInfo.new(0.09), { CFrame = base * CFrame.Angles(0, math.rad(3), 0) }):Play()
	TweenService:Create(b, TweenInfo.new(0.09), { CFrame = base * CFrame.Angles(0, math.rad(-3), 0) }):Play()
	task.delay(0.18, function()
		TweenService:Create(a, TweenInfo.new(0.2), { Transparency = 1 }):Play()
		TweenService:Create(b, TweenInfo.new(0.2), { Transparency = 1 }):Play()
	end)
	Debris:AddItem(a, 0.5)
	Debris:AddItem(b, 0.5)
end

local holding = false
local lastPointer = Vector2.new(0, 0)
local lastSnipAt = 0
local busyWithUi = false
local cinema = false -- intro / inspection camera running

-- Where a click lands. The square under the pointer if it's long grass in reach.
-- Otherwise the nearest long square in reach, closest to where you pointed,
-- so a click on the grass always cuts something (players don't aim like we do).
local function snipTarget(hitPos, hrp, reach)
	local here = hrp.Position
	local p = hitPos or (here + hrp.CFrame.LookVector * 4)
	local flat = Vector3.new(p.X - here.X, 0, p.Z - here.Z)
	if flat.Magnitude > reach then flat = flat.Unit * reach end
	local aim = here + flat
	local g = grid
	if not g then return nil end
	local best, bx, bz, bestD = nil, 0, 0, math.huge
	local ix0 = math.max(0, math.floor((here.X - reach + g.gx) / g.csx))
	local ix1 = math.min(g.nx - 1, math.floor((here.X + reach + g.gx) / g.csx))
	local iz0 = math.max(0, math.floor((here.Z - reach + g.gz) / g.csz))
	local iz1 = math.min(g.nz - 1, math.floor((here.Z + reach + g.gz) / g.csz))
	local r2 = reach * reach
	for iz = iz0, iz1 do
		for ix = ix0, ix1 do
			local idx = iz * g.nx + ix + 1
			if not cutLocal[idx] then
				local cx, cz = Builder.cellCenter(g, idx)
				local ex, ez = cx - here.X, cz - here.Z
				if ex * ex + ez * ez <= r2 then
					local dx, dz = cx - aim.X, cz - aim.Z
					local dd = dx * dx + dz * dz
					if dd < bestD then best, bx, bz, bestD = idx, cx, cz, dd end
				end
			end
		end
	end
	if not best then return nil end
	return Vector3.new(bx, 0, bz)
end

local function trySnip(screenPos)
	if cinema then return end
	local hit = pointerRay(screenPos)
	-- moles first: bonk!
	if hit and hit.Instance and hit.Instance.Name == "Mole" then
		BonkEvent:FireServer(hit.Instance)
		armChop()
		return
	end
	if toolNow().action ~= "click" then return end
	local now = os.clock()
	local rate = Config.TOOLS[attr("Tool", 1)].rate * (1 + 0.1 * (attr("Up_Snip", 1) - 1))
	if now - lastSnipAt < 1 / rate then return end
	if workspace:GetAttribute("Phase") ~= "cut" then return end
	if attr("Bag", 0) >= attr("BagMax", 1) then
		if nudge then nudge("🗑 Your bag is FULL! Follow the glowing trail to the skip") end
		return
	end
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not hrp then return end
	local r = Config.TOOLS[attr("Tool", 1)].radius * (1 + 0.06 * (attr("Up_Sharp", 1) - 1)) * S
	local target = snipTarget(hit and hit.Position, hrp, Config.CLICK_REACH + r - 0.5)
	if not target then
		if nudge then nudge("🚶 No long grass near you. Walk onto the dark, long grass!") end
		return
	end
	lastSnipAt = now
	SnipEvent:FireServer(target)
	armChop()
	snipFx(target)
	play(Config.SOUNDS.snip, 2.2 + math.random() * 0.5, 0.25)
end

local engineOn = false
local function setEngine(on)
	if on == engineOn then return end
	engineOn = on
	EngineEvent:FireServer(on)
end

UserInputService.InputBegan:Connect(function(input, processed)
	if processed then return end
	local t = input.UserInputType
	if t == Enum.UserInputType.MouseButton1 or t == Enum.UserInputType.Touch then
		holding = true
		lastPointer = Vector2.new(input.Position.X, input.Position.Y)
		trySnip(lastPointer)
		if toolNow().action == "hold" and t == Enum.UserInputType.MouseButton1 then setEngine(true) end
	elseif input.KeyCode == Enum.KeyCode.ButtonR2 then
		setEngine(true)
	elseif input.KeyCode == Enum.KeyCode.R then
		ActEvent:FireServer("swap")
	elseif input.KeyCode == Enum.KeyCode.Q then
		ActEvent:FireServer("sell")
	end
end)
UserInputService.InputChanged:Connect(function(input)
	local t = input.UserInputType
	if t == Enum.UserInputType.MouseMovement or t == Enum.UserInputType.Touch then
		lastPointer = Vector2.new(input.Position.X, input.Position.Y)
	end
end)
UserInputService.InputEnded:Connect(function(input)
	local t = input.UserInputType
	if t == Enum.UserInputType.MouseButton1 or t == Enum.UserInputType.Touch then
		holding = false
		if t == Enum.UserInputType.MouseButton1 then setEngine(false) end
	elseif input.KeyCode == Enum.KeyCode.ButtonR2 then
		setEngine(false)
	end
end)

-- hold to keep snipping; the ring shows what you'll cut (green = in reach)
RunService.RenderStepped:Connect(function()
	local tool = toolNow()
	if tool.action == "click" and not cinema and not busyWithUi then
		local pos = lastPointer
		if not UserInputService.TouchEnabled then
			pos = UserInputService:GetMouseLocation() - GuiService:GetGuiInset() -- mouse location counts the top bar; GUI space doesn't
		end
		if holding then trySnip(pos) end
		local hit = pointerRay(pos)
		local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
		local r = tool.radius * (1 + 0.06 * (attr("Up_Sharp", 1) - 1)) * S
		local target = hrp and snipTarget(hit and hit.Position, hrp, Config.CLICK_REACH + r - 0.5)
		if target then
			aimRing.Size = Vector3.new(0.15, math.max(r * 2, 3), math.max(r * 2, 3))
			aimRing.CFrame = CFrame.new(target.X, TURF + 0.15, target.Z) * CFrame.Angles(0, 0, math.rad(90))
			aimRing.Color = Color3.fromRGB(120, 255, 120)
			aimRing.Transparency = 0.35 + 0.2 * math.sin(os.clock() * 8)
		else
			aimRing.Transparency = 1
		end
	else
		aimRing.Transparency = 1
	end
end)

-- everyone's mowers: smoke, spray, engine sound and a little rumble
task.spawn(function()
	while true do
		task.wait(0.15)
		for _, p in ipairs(Players:GetPlayers()) do
			local on = p:GetAttribute("Engine") == true
			local deck = p.Character and p.Character:FindFirstChild("Mower") and p.Character.Mower:FindFirstChild("Deck")
			if deck then
				local ex = deck:FindFirstChild("Exhaust")
				local sp = deck:FindFirstChild("Spray")
				local snd = deck:FindFirstChild("EngineSound")
				if ex then ex.Enabled = on end
				if sp then sp.Enabled = on end
				if snd then
					if on and not snd.IsPlaying then snd:Play() elseif not on and snd.IsPlaying then snd:Stop() end
				end
			end
		end
		if attr("Engine", false) then shake(0.05) end
	end
end)

---------------------------------------------------------------- HUD toolkit
local gui = Instance.new("ScreenGui")
gui.Name = "GrassHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = false
gui.ZIndexBehavior = Enum.ZIndexBehavior.Sibling
gui.Parent = player:WaitForChild("PlayerGui")
-- phones: shrink the whole HUD so it fits a small landscape screen
local uiScale = Instance.new("UIScale")
uiScale.Parent = gui
local function fitScreen()
	local vp = workspace.CurrentCamera.ViewportSize
	uiScale.Scale = math.clamp(math.min(vp.Y / 720, vp.X / 1100), 0.55, 1)
end
fitScreen()
workspace.CurrentCamera:GetPropertyChangedSignal("ViewportSize"):Connect(fitScreen)

local DARK = Color3.fromRGB(16, 21, 31)
local MID = Color3.fromRGB(34, 42, 58)
local GREEN = Color3.fromRGB(70, 190, 90)
local GOLDC = Color3.fromRGB(255, 205, 60)
local RED = Color3.fromRGB(225, 70, 70)
local WHITE = Color3.new(1, 1, 1)

local function corner(o, r) local c = Instance.new("UICorner"); c.CornerRadius = UDim.new(0, r or 10); c.Parent = o; return c end
local function stroke(o, th, col) local s = Instance.new("UIStroke"); s.Thickness = th or 2; s.Color = col or Color3.new(0, 0, 0); s.Transparency = 0.25; s.ApplyStrokeMode = Enum.ApplyStrokeMode.Contextual; s.Parent = o; return s end
local function pad(o, n) local p = Instance.new("UIPadding"); p.PaddingLeft = UDim.new(0, n); p.PaddingRight = UDim.new(0, n); p.PaddingTop = UDim.new(0, n); p.PaddingBottom = UDim.new(0, n); p.Parent = o; return p end
local function frame(parent, props)
	local f = Instance.new("Frame")
	f.BackgroundColor3 = DARK
	f.BackgroundTransparency = 0.12
	f.BorderSizePixel = 0
	for k, v in pairs(props or {}) do f[k] = v end
	f.Parent = parent
	return f
end
local function text(parent, props)
	local t = Instance.new("TextLabel")
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.GothamBold
	t.TextColor3 = WHITE
	t.TextScaled = true
	for k, v in pairs(props) do t[k] = v end
	t.Parent = parent
	return t
end
local function button(parent, props, onClick)
	local b = Instance.new("TextButton")
	b.BackgroundColor3 = GREEN
	b.TextColor3 = WHITE
	b.Font = Enum.Font.GothamBlack
	b.TextScaled = true
	b.AutoButtonColor = true
	for k, v in pairs(props) do b[k] = v end
	b.Parent = parent
	corner(b, 10)
	if onClick then
		b.MouseButton1Click:Connect(function()
			play(Config.SOUNDS.click, 1.2, 0.3)
			-- squash and spring back
			local s = b.Size
			b.Size = UDim2.new(s.X.Scale * 0.94, s.X.Offset * 0.94, s.Y.Scale * 0.94, s.Y.Offset * 0.94)
			TweenService:Create(b, TweenInfo.new(0.18, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Size = s }):Play()
			onClick(b)
		end)
	end
	return b
end
local function bar(parent, props, colour)
	local back = frame(parent, props)
	back.BackgroundColor3 = MID
	back.BackgroundTransparency = 0
	corner(back, 8)
	local fill = frame(back, { Size = UDim2.new(0, 0, 1, 0), BackgroundColor3 = colour, BackgroundTransparency = 0 })
	corner(fill, 8)
	local label = text(back, { Size = UDim2.new(1, -10, 1, -4), Position = UDim2.new(0, 5, 0, 2), ZIndex = 3, Text = "" })
	stroke(label, 1.5)
	return back, fill, label
end
local function flashRed(b)
	local old = b.BackgroundColor3
	b.BackgroundColor3 = RED
	task.delay(0.25, function() b.BackgroundColor3 = old end)
end

---------------------------------------------------------------- top: the ground and the progress
local top = frame(gui, { Size = UDim2.new(0.46, 0, 0, 92), Position = UDim2.new(0.27, 0, 0, 6) })
corner(top, 14)
local tc = Instance.new("UISizeConstraint"); tc.MinSize = Vector2.new(330, 92); tc.Parent = top
local title = text(top, { Size = UDim2.new(1, -20, 0, 26), Position = UDim2.new(0, 10, 0, 6), Font = Enum.Font.GothamBlack, Text = "Loading the ground..." })
local sub = text(top, { Size = UDim2.new(1, -20, 0, 16), Position = UDim2.new(0, 10, 0, 32), TextColor3 = Color3.fromRGB(190, 200, 215), Text = "" })
local _, progFill, progText = bar(top, { Size = UDim2.new(1, -20, 0, 26), Position = UDim2.new(0, 10, 0, 56) }, GREEN)
local phaseChip = text(gui, { Size = UDim2.new(0.3, 0, 0, 28), Position = UDim2.new(0.35, 0, 0, 102), Text = "", BackgroundTransparency = 0.2, BackgroundColor3 = Color3.fromRGB(120, 40, 160) })
corner(phaseChip, 10)
phaseChip.Visible = false

---------------------------------------------------------------- right: cash, stars, rating
local wallet = frame(gui, { Size = UDim2.new(0, 220, 0, 128), Position = UDim2.new(1, -230, 0, 6) })
corner(wallet, 14)
local cashLabel = text(wallet, { Size = UDim2.new(1, -16, 0, 40), Position = UDim2.new(0, 8, 0, 6), Font = Enum.Font.GothamBlack, TextColor3 = Color3.fromRGB(120, 255, 120), Text = "£0" })
stroke(cashLabel, 2)
local starLabel = text(wallet, { Size = UDim2.new(0.5, -8, 0, 28), Position = UDim2.new(0, 8, 0, 50), TextColor3 = GOLDC, Text = "⭐ 0" })
local ratingBadge = text(wallet, { Size = UDim2.new(0.5, -8, 0, 28), Position = UDim2.new(0.5, 0, 0, 50), Text = "OVR 40", BackgroundTransparency = 0, BackgroundColor3 = Color3.fromRGB(40, 110, 200) })
corner(ratingBadge, 8)
local seasonLabel = text(wallet, { Size = UDim2.new(1, -16, 0, 20), Position = UDim2.new(0, 8, 0, 84), TextColor3 = Color3.fromRGB(190, 200, 215), Text = "" })
local weatherChip = text(wallet, { Size = UDim2.new(1, -16, 0, 18), Position = UDim2.new(0, 8, 0, 106), TextColor3 = Color3.fromRGB(190, 220, 255), Text = "" })

---------------------------------------------------------------- left: the quest card
local questCard = frame(gui, { Size = UDim2.new(0, 250, 0, 78), Position = UDim2.new(0, 10, 0, 140) })
corner(questCard, 12)
stroke(questCard, 2, GOLDC)
local questTitle = text(questCard, { Size = UDim2.new(1, -16, 0, 16), Position = UDim2.new(0, 8, 0, 6), TextColor3 = GOLDC, Text = "📋 JOB" , TextXAlignment = Enum.TextXAlignment.Left })
local questText = text(questCard, { Size = UDim2.new(1, -16, 0, 22), Position = UDim2.new(0, 8, 0, 24), Text = "", TextXAlignment = Enum.TextXAlignment.Left })
local _, questFill, questNum = bar(questCard, { Size = UDim2.new(1, -16, 0, 18), Position = UDim2.new(0, 8, 0, 52) }, GOLDC)

---------------------------------------------------------------- bottom: tool, bag, battery
local kit = frame(gui, { Size = UDim2.new(0, 420, 0, 96), Position = UDim2.new(0.5, -210, 1, -106) })
corner(kit, 14)
local toolLabel = text(kit, { Size = UDim2.new(1, -16, 0, 22), Position = UDim2.new(0, 8, 0, 4), Font = Enum.Font.GothamBlack, Text = "" })
local bagBack, bagFill, bagText = bar(kit, { Size = UDim2.new(1, -16, 0, 28), Position = UDim2.new(0, 8, 0, 30) }, Color3.fromRGB(110, 200, 70))
local powBack, powFill, powText = bar(kit, { Size = UDim2.new(1, -110, 0, 24), Position = UDim2.new(0, 8, 0, 64) }, Color3.fromRGB(80, 220, 255))
local swapBtn = button(kit, { Size = UDim2.new(0, 90, 0, 24), Position = UDim2.new(1, -98, 0, 64), Text = "🔋 Swap (R)", BackgroundColor3 = Color3.fromRGB(40, 120, 170) }, function()
	ActEvent:FireServer("swap")
end)
local hintLabel = text(gui, { Size = UDim2.new(0, 420, 0, 22), Position = UDim2.new(0.5, -210, 1, -132), Text = "", TextColor3 = Color3.fromRGB(255, 235, 140) })
stroke(hintLabel, 2)

-- the big MOW button (phones, tablets; also clickable on a computer)
local mowBtn = button(gui, { Size = UDim2.new(0, 120, 0, 120), Position = UDim2.new(1, -140, 1, -250), Text = "MOW", BackgroundColor3 = Color3.fromRGB(200, 60, 50) })
corner(mowBtn, 60)
stroke(mowBtn, 4, WHITE)
local mowToggled = false
mowBtn.MouseButton1Click:Connect(function()
	mowToggled = not mowToggled
	setEngine(mowToggled)
	mowBtn.Text = mowToggled and "STOP" or "MOW"
	mowBtn.BackgroundColor3 = mowToggled and Color3.fromRGB(60, 170, 70) or Color3.fromRGB(200, 60, 50)
end)
local sellBtn = button(gui, { Size = UDim2.new(0, 120, 0, 44), Position = UDim2.new(1, -140, 1, -300), Text = "🗑 SELL (Q)", BackgroundColor3 = Color3.fromRGB(200, 150, 30), Visible = false }, function()
	ActEvent:FireServer("sell")
end)

---------------------------------------------------------------- left: the menu buttons
local menu = frame(gui, { Size = UDim2.new(0, 120, 0, 0), Position = UDim2.new(0, 10, 0, 228), BackgroundTransparency = 1, AutomaticSize = Enum.AutomaticSize.Y })
local menuList = Instance.new("UIListLayout"); menuList.Padding = UDim.new(0, 6); menuList.Parent = menu
local panels = {}
local function closeAll() for _, p in pairs(panels) do p.Visible = false end busyWithUi = false end
local function makePanel(name, titleText)
	local p = frame(gui, { Size = UDim2.new(0, 470, 0.72, 0), Position = UDim2.new(0.5, -235, 0.14, 0), Visible = false, ZIndex = 20, BackgroundTransparency = 0.04 })
	corner(p, 16)
	stroke(p, 3, Color3.fromRGB(90, 110, 140))
	text(p, { Size = UDim2.new(1, -70, 0, 34), Position = UDim2.new(0, 14, 0, 10), Font = Enum.Font.GothamBlack, Text = titleText, TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 21 })
	button(p, { Size = UDim2.new(0, 40, 0, 40), Position = UDim2.new(1, -50, 0, 8), Text = "✕", BackgroundColor3 = RED, ZIndex = 21 }, closeAll)
	local body = Instance.new("ScrollingFrame")
	body.Size = UDim2.new(1, -20, 1, -64); body.Position = UDim2.new(0, 10, 0, 56)
	body.BackgroundTransparency = 1; body.BorderSizePixel = 0; body.ScrollBarThickness = 8; body.ZIndex = 21
	body.AutomaticCanvasSize = Enum.AutomaticSize.Y; body.CanvasSize = UDim2.new(0, 0, 0, 0)
	body.Parent = p
	local l = Instance.new("UIListLayout"); l.Padding = UDim.new(0, 6); l.SortOrder = Enum.SortOrder.LayoutOrder; l.Parent = body
	panels[name] = p
	return p, body
end
local function openPanel(name)
	local p = panels[name]
	local was = p.Visible
	closeAll()
	p.Visible = not was
	busyWithUi = p.Visible
	if p.Visible then
		p.Size = UDim2.new(0, 430, 0.66, 0)
		TweenService:Create(p, TweenInfo.new(0.25, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Size = UDim2.new(0, 470, 0.72, 0) }):Play()
	end
end
local function menuButton(label, colour, onClick)
	return button(menu, { Size = UDim2.new(1, 0, 0, 42), Text = label, BackgroundColor3 = colour }, onClick)
end

-- a row in a panel: big label on the left, a buy button on the right
local function row(body, order, h)
	local r = frame(body, { Size = UDim2.new(1, -10, 0, h or 64), BackgroundColor3 = MID, BackgroundTransparency = 0, LayoutOrder = order, ZIndex = 22 })
	corner(r, 10)
	local name = text(r, { Size = UDim2.new(0.62, -10, 0, 26), Position = UDim2.new(0, 10, 0, 6), Text = "", TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 23 })
	local desc = text(r, { Size = UDim2.new(0.62, -10, 0, 18), Position = UDim2.new(0, 10, 0, 36), Text = "", TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = Color3.fromRGB(180, 190, 205), Font = Enum.Font.Gotham, ZIndex = 23 })
	local buy = button(r, { Size = UDim2.new(0.38, -10, 1, -14), Position = UDim2.new(0.62, 0, 0, 7), Text = "", ZIndex = 23 })
	return r, name, desc, buy
end

---------------------------------------------------------------- the shop (cash)
local _, shopBody = makePanel("shop", "🛒 GROUNDSMAN SHOP")
local shopRows = {}
do
	local r, name, desc, buy = row(shopBody, 1, 78)
	r.BackgroundColor3 = Color3.fromRGB(70, 50, 20)
	buy.MouseButton1Click:Connect(function()
		local ok = BuyEvent:InvokeServer("tool")
		if not ok then flashRed(buy) end
	end)
	shopRows.tool = { name = name, desc = desc, buy = buy }
	for i, key in ipairs(Config.UPGRADE_ORDER) do
		local _, n2, d2, b2 = row(shopBody, 1 + i)
		b2.MouseButton1Click:Connect(function()
			local ok = BuyEvent:InvokeServer("up", key)
			if not ok then flashRed(b2) end
		end)
		shopRows[key] = { name = n2, desc = d2, buy = b2 }
	end
	local _, n3, d3, b3 = row(shopBody, 20)
	b3.MouseButton1Click:Connect(function()
		local ok = BuyEvent:InvokeServer("spare")
		if not ok then flashRed(b3) end
	end)
	shopRows.spare = { name = n3, desc = d3, buy = b3 }
end

local function refreshShop()
	local cash = attr("Cash", 0)
	local ti = attr("Tool", 1)
	local nextTool = Config.TOOLS[ti + 1]
	local t = shopRows.tool
	if nextTool then
		t.name.Text = "🛠 NEXT: " .. nextTool.name
		t.desc.Text = (nextTool.action == "click" and "Click to snip" or ("Hold to mow · " .. nextTool.power .. "s " .. (nextTool.fuel or "battery"))) .. " · bag " .. short(nextTool.bag)
		t.buy.Text = money(nextTool.cost)
		t.buy.BackgroundColor3 = cash >= nextTool.cost and Color3.fromRGB(230, 140, 20) or Color3.fromRGB(80, 70, 60)
	else
		t.name.Text = "🛠 " .. Config.TOOLS[ti].name
		t.desc.Text = "The biggest machine there is"
		t.buy.Text = "MAX"
		t.buy.BackgroundColor3 = Color3.fromRGB(80, 80, 90)
	end
	for _, key in ipairs(Config.UPGRADE_ORDER) do
		local u = Config.UPGRADES[key]
		local lv = attr("Up_" .. key, 1)
		local rr = shopRows[key]
		rr.name.Text = u.icon .. " " .. u.name .. "  Lv " .. lv
		rr.desc.Text = u.desc
		if lv >= u.max then
			rr.buy.Text = "MAX"; rr.buy.BackgroundColor3 = Color3.fromRGB(80, 80, 90)
		else
			local cost = Config.upgradeCost(key, lv + 1)
			rr.buy.Text = money(cost)
			rr.buy.BackgroundColor3 = cash >= cost and GREEN or Color3.fromRGB(60, 70, 80)
		end
	end
	local sp = shopRows.spare
	local cost = math.max(25, math.floor((Config.TOOLS[ti].cost * 0.03) + 25 * Config.groundPay(attr("Ground", 1))))
	sp.name.Text = "🔋 Spare " .. (Config.TOOLS[ti].fuel == "fuel" and "fuel can" or "battery") .. "  (have " .. attr("Spares", 0) .. ")"
	sp.desc.Text = "Press R to swap it in. No walk to the charger."
	sp.buy.Text = money(cost)
	sp.buy.BackgroundColor3 = cash >= cost and GREEN or Color3.fromRGB(60, 70, 80)
end

---------------------------------------------------------------- perks (stars)
local _, perkBody = makePanel("perks", "⭐ PERKS (paid in stars, kept forever)")
local perkRows = {}
for i, key in ipairs(Config.PERK_ORDER) do
	local _, n, d, b = row(perkBody, i)
	b.MouseButton1Click:Connect(function()
		local ok = BuyEvent:InvokeServer("perk", key)
		if not ok then flashRed(b) end
	end)
	perkRows[key] = { name = n, desc = d, buy = b }
end
text(perkBody, { Size = UDim2.new(1, -10, 0, 60), LayoutOrder = 99, Text = "Stars come from golden turf, clearing sections, your inspector grade, bonking moles, daily rewards and jobs.", TextColor3 = Color3.fromRGB(190, 200, 215), Font = Enum.Font.Gotham, ZIndex = 22 })
local function refreshPerks()
	local stars = attr("Stars", 0)
	for _, key in ipairs(Config.PERK_ORDER) do
		local u = Config.PERKS[key]
		local lv = attr("Perk_" .. key, 1)
		local rr = perkRows[key]
		rr.name.Text = u.icon .. " " .. u.name .. "  Lv " .. lv
		rr.desc.Text = u.desc
		if lv >= u.max then
			rr.buy.Text = "MAX"; rr.buy.BackgroundColor3 = Color3.fromRGB(80, 80, 90)
		else
			local cost = Config.perkCost(key, lv + 1)
			rr.buy.Text = "⭐ " .. cost
			rr.buy.BackgroundColor3 = stars >= cost and Color3.fromRGB(200, 150, 20) or Color3.fromRGB(60, 70, 80)
		end
	end
end

---------------------------------------------------------------- career: the climb (no picking: you earn every ground)
local _, careerBody = makePanel("career", "🏆 YOUR CAREER")
local careerHead = text(careerBody, { Size = UDim2.new(1, -10, 0, 44), LayoutOrder = 0, Text = "", ZIndex = 22, TextColor3 = GOLDC })
local careerRows = {}
do
	local order = 1
	local lastDiv = nil
	for i, c in ipairs(Clubs.list) do
		if c.division ~= lastDiv then
			lastDiv = c.division
			order = order + 1
			text(careerBody, { Size = UDim2.new(1, -10, 0, 26), LayoutOrder = order, Text = string.upper(c.division), Font = Enum.Font.GothamBlack, TextColor3 = GOLDC, ZIndex = 22 })
		end
		order = order + 1
		local r = frame(careerBody, { Size = UDim2.new(1, -10, 0, 38), LayoutOrder = order, BackgroundTransparency = 0, ZIndex = 22 })
		corner(r, 8)
		local num = text(r, { Size = UDim2.new(0, 36, 1, -8), Position = UDim2.new(0, 6, 0, 4), Text = tostring(i), ZIndex = 23 })
		local nm = text(r, { Size = UDim2.new(1, -120, 1, -10), Position = UDim2.new(0, 46, 0, 5), Text = c.stadium .. "  ·  " .. c.name, TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 23 })
		local st = text(r, { Size = UDim2.new(0, 60, 1, -8), Position = UDim2.new(1, -66, 0, 4), Text = "🔒", ZIndex = 23 })
		careerRows[i] = { frame = r, num = num, name = nm, status = st, club = c }
	end
end
local function refreshCareer()
	local ground = attr("Ground", 1)
	local grades = attr("Grades", "")
	local done = 0
	for i, rr in ipairs(careerRows) do
		local g = string.sub(grades, i, i)
		local c = rr.club
		if i < ground and g ~= "" and g ~= "-" then
			done = done + 1
			local grade = nil
			for _, gr in ipairs(Config.GRADES) do if gr.letter == g then grade = gr end end
			rr.status.Text = g
			rr.status.TextColor3 = grade and Color3.fromHex(grade.colour) or WHITE
			rr.frame.BackgroundColor3 = Color3.fromHex(c.primary):Lerp(DARK, 0.55)
			rr.name.TextTransparency = 0
		elseif i == ground then
			rr.status.Text = "▶ NOW"
			rr.status.TextColor3 = GOLDC
			rr.frame.BackgroundColor3 = Color3.fromHex(c.primary)
			rr.name.TextTransparency = 0
		else
			rr.status.Text = "🔒"
			rr.status.TextColor3 = WHITE
			rr.frame.BackgroundColor3 = Color3.fromRGB(40, 44, 52)
			rr.name.TextTransparency = 0.45
		end
	end
	careerHead.Text = "Season " .. attr("Season", 1) .. "  ·  ground " .. ground .. " of " .. Clubs.count .. "  ·  OVR " .. math.floor(attr("Rating", 40))
		.. "\nCut every blade of every ground, in order. Wembley ends the season."
end

---------------------------------------------------------------- store (Robux): only passes you have set up
local _, storeBody = makePanel("store", "💎 STORE")
local storeRows = {}
do
	local i = 0
	for key, p in pairs(Config.PASSES) do
		if p.id ~= 0 then
			i = i + 1
			local _, n, d, b = row(storeBody, i)
			n.Text = p.icon .. " " .. p.name
			d.Text = p.desc
			b.BackgroundColor3 = Color3.fromRGB(30, 160, 90)
			b.MouseButton1Click:Connect(function() ActEvent:FireServer("buypass", key) end)
			storeRows[key] = b
		end
	end
	for key, p in pairs(Config.PRODUCTS) do
		if p.id ~= 0 then
			i = i + 1
			local _, n, d, b = row(storeBody, i)
			n.Text = p.icon .. " " .. p.name
			d.Text = "Spend on perks"
			b.Text = "Buy"
			b.BackgroundColor3 = Color3.fromRGB(200, 150, 20)
			b.MouseButton1Click:Connect(function() ActEvent:FireServer("buyproduct", key) end)
		end
	end
	if i == 0 then
		text(storeBody, { Size = UDim2.new(1, -10, 0, 80), Text = "No passes set up yet.\n(Owner: make them on create.roblox.com and paste the ids in Config.PASSES.)", TextColor3 = Color3.fromRGB(190, 200, 215), Font = Enum.Font.Gotham, ZIndex = 22 })
	end
end
local function refreshStore()
	for key, b in pairs(storeRows) do
		local owned = attr("Pass_" .. key, false)
		b.Text = owned and "OWNED ✓" or Config.PASSES[key].price
		b.BackgroundColor3 = owned and Color3.fromRGB(80, 80, 90) or Color3.fromRGB(30, 160, 90)
	end
	sellBtn.Visible = attr("Pass_SellAnywhere", false)
end

---------------------------------------------------------------- admin (owner / Studio only)
local _, adminBody = makePanel("admin", "🛠 ADMIN CHEATS")
do
	local grid2 = frame(adminBody, { Size = UDim2.new(1, -10, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, LayoutOrder = 1, ZIndex = 22 })
	local gl = Instance.new("UIGridLayout"); gl.CellSize = UDim2.new(0.5, -6, 0, 40); gl.CellPadding = UDim2.new(0, 6, 0, 6); gl.Parent = grid2
	local actions = {
		{ "💷 +£1M", "cash", 1e6 }, { "💷 +£1B", "cash", 1e9 }, { "⭐ +100 stars", "stars", 100 }, { "🛠 All tools", "tools" },
		{ "🛠 Tool down", "toolprev" }, { "📈 +10 rating", "rating" }, { "✂️ Cut all but 40", "almost" }, { "✅ Finish ground", "finish" },
		{ "🐀 Bonk all moles", "moles" }, { "🌦 Next weather", "weather" }, { "🎒 Fill my bag", "bag" }, { "♻️ Reset my career", "reset" },
	}
	for _, a in ipairs(actions) do
		button(grid2, { Text = a[1], BackgroundColor3 = Color3.fromRGB(120, 60, 160), ZIndex = 23 }, function(b)
			local ok = AdminEvent:InvokeServer(a[2], a[3])
			if not ok then flashRed(b) end
		end)
	end
	text(adminBody, { Size = UDim2.new(1, -10, 0, 26), LayoutOrder = 2, Text = "JUMP TO ANY GROUND", Font = Enum.Font.GothamBlack, TextColor3 = GOLDC, ZIndex = 22 })
	local search = Instance.new("TextBox")
	search.Size = UDim2.new(1, -10, 0, 36); search.LayoutOrder = 3
	search.PlaceholderText = "Type to filter: club or ground..."
	search.Text = ""; search.ClearTextOnFocus = false
	search.BackgroundColor3 = MID; search.TextColor3 = WHITE; search.Font = Enum.Font.GothamBold; search.TextScaled = true; search.ZIndex = 23
	search.Parent = adminBody
	corner(search, 8)
	local list = {}
	for i, c in ipairs(Clubs.list) do
		local b = button(adminBody, { Size = UDim2.new(1, -10, 0, 34), LayoutOrder = 3 + i, Text = i .. ". " .. c.stadium .. "  ·  " .. c.name .. "  (" .. c.division .. ")", BackgroundColor3 = Color3.fromHex(c.primary), ZIndex = 23 }, function(b2)
			local ok = AdminEvent:InvokeServer("goto", c.id)
			if ok then closeAll() else flashRed(b2) end
		end)
		local bright = 0.299 * b.BackgroundColor3.R + 0.587 * b.BackgroundColor3.G + 0.114 * b.BackgroundColor3.B
		b.TextColor3 = bright > 0.55 and Color3.new(0, 0, 0) or WHITE
		b.TextXAlignment = Enum.TextXAlignment.Left
		list[i] = { b = b, key = string.lower(c.name .. " " .. c.stadium .. " " .. c.id) }
	end
	search:GetPropertyChangedSignal("Text"):Connect(function()
		local q = string.lower(search.Text)
		for _, e in ipairs(list) do e.b.Visible = q == "" or string.find(e.key, q, 1, true) ~= nil end
	end)
end

---------------------------------------------------------------- the menu
local shopBtn = menuButton("🛒 Shop", Color3.fromRGB(45, 140, 60), function() refreshShop(); openPanel("shop"); tutSignals.shop = tutSignals.shop + 1 end)
menuButton("⭐ Perks", Color3.fromRGB(200, 150, 20), function() refreshPerks(); openPanel("perks") end)
menuButton("🏆 Career", Color3.fromRGB(40, 90, 190), function() refreshCareer(); openPanel("career") end)
menuButton("💎 Store", Color3.fromRGB(30, 160, 130), function() refreshStore(); openPanel("store") end)
menuButton("👥 Invite", Color3.fromRGB(90, 90, 200), function()
	pcall(function() game:GetService("SocialService"):PromptGameInvite(player) end)
end)
menuButton("🏠 My pitch", Color3.fromRGB(110, 80, 60), function() ActEvent:FireServer("ownpitch") end)
local adminBtn = menuButton("🛠 Admin", Color3.fromRGB(120, 60, 160), function() openPanel("admin") end)
adminBtn.Visible = false

---------------------------------------------------------------- big centre messages
local banner = text(gui, { Size = UDim2.new(0.56, 0, 0, 74), Position = UDim2.new(0.22, 0, 0.2, 0), Font = Enum.Font.GothamBlack, Text = "", TextTransparency = 1, TextColor3 = Color3.fromRGB(255, 240, 120), ZIndex = 30 })
local bannerStroke = Instance.new("UIStroke"); bannerStroke.Thickness = 3; bannerStroke.Transparency = 1; bannerStroke.Parent = banner
local bannerToken = 0
local function announce(msg, seconds, colour)
	bannerToken = bannerToken + 1
	local my = bannerToken
	banner.Text = msg
	banner.TextColor3 = colour or Color3.fromRGB(255, 240, 120)
	banner.TextTransparency = 0
	bannerStroke.Transparency = 0
	banner.Size = UDim2.new(0.4, 0, 0, 52)
	TweenService:Create(banner, TweenInfo.new(0.35, Enum.EasingStyle.Back), { Size = UDim2.new(0.56, 0, 0, 74) }):Play()
	task.delay(seconds or 3, function()
		if my ~= bannerToken then return end
		TweenService:Create(banner, TweenInfo.new(0.5), { TextTransparency = 1 }):Play()
		TweenService:Create(bannerStroke, TweenInfo.new(0.5), { Transparency = 1 }):Play()
	end)
end

-- numbers that float up from a point on screen
local function floater(msg, colour, x, y, big)
	x, y = x / uiScale.Scale, y / uiScale.Scale -- screen pixels -> HUD units
	local t = text(gui, { Size = UDim2.new(0, big and 260 or 170, 0, big and 56 or 38), Position = UDim2.new(0, x, 0, y), Font = Enum.Font.GothamBlack, Text = msg, TextColor3 = colour, ZIndex = 31 })
	stroke(t, 2.5)
	t.Rotation = math.random(-8, 8)
	TweenService:Create(t, TweenInfo.new(1.1, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Position = UDim2.new(0, x + math.random(-30, 30), 0, y - 90), TextTransparency = 1 }):Play()
	Debris:AddItem(t, 1.2)
end

-- why nothing happened: a short line above the kit, at most once every 2 s
local lastNudge = 0
nudge = function(msg)
	if os.clock() - lastNudge < 2 then return end
	lastNudge = os.clock()
	announce(msg, 2.2, Color3.fromRGB(255, 220, 120))
end

-- confetti for big moments (2D, on screen)
local function confetti(n)
	local vp = workspace.CurrentCamera.ViewportSize / uiScale.Scale
	for _ = 1, n or 60 do
		local c = frame(gui, { Size = UDim2.new(0, math.random(6, 12), 0, math.random(10, 18)), Position = UDim2.new(0, math.random(0, vp.X), 0, -20), BackgroundColor3 = Color3.fromHSV(math.random(), 0.75, 1), BackgroundTransparency = 0, ZIndex = 29 })
		c.Rotation = math.random(0, 360)
		TweenService:Create(c, TweenInfo.new(math.random(15, 30) / 10, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { Position = UDim2.new(0, c.Position.X.Offset + math.random(-120, 120), 0, vp.Y + 30), Rotation = c.Rotation + math.random(-540, 540) }):Play()
		Debris:AddItem(c, 3.2)
	end
end

---------------------------------------------------------------- the guide arrow: bag full -> skip, flat -> charger
local guideAtt0 = Instance.new("Attachment")
local guideAtt1 = Instance.new("Attachment")
local guidePart = Instance.new("Part")
guidePart.Anchored = true; guidePart.CanCollide = false; guidePart.CanQuery = false; guidePart.CanTouch = false
guidePart.Transparency = 1; guidePart.Size = Vector3.new(1, 1, 1); guidePart.Name = "GuideTarget"
guidePart.Parent = workspace
guideAtt1.Parent = guidePart
local beam = Instance.new("Beam")
beam.Attachment0 = guideAtt0; beam.Attachment1 = guideAtt1
beam.FaceCamera = true; beam.Width0 = 0.7; beam.Width1 = 0.7
beam.LightEmission = 1; beam.Segments = 20; beam.CurveSize0 = 6; beam.CurveSize1 = -6
beam.Texture = "rbxasset://textures/particles/sparkles_main.dds"; beam.TextureMode = Enum.TextureMode.Wrap; beam.TextureLength = 3; beam.TextureSpeed = 2
beam.Enabled = false
beam.Parent = guidePart
local guideSign = Instance.new("BillboardGui")
guideSign.Size = UDim2.new(0, 220, 0, 60); guideSign.StudsOffset = Vector3.new(0, 9, 0); guideSign.AlwaysOnTop = true
guideSign.Adornee = guidePart; guideSign.Enabled = false; guideSign.Parent = player.PlayerGui -- billboards draw from PlayerGui, not inside a ScreenGui
local guideText = text(guideSign, { Size = UDim2.new(1, 0, 1, 0), Font = Enum.Font.GothamBlack, Text = "🗑 EMPTY HERE", TextColor3 = GOLDC })
stroke(guideText, 3)

local function nearestPad(name)
	local stadium = workspace:FindFirstChild("Stadium")
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not (stadium and hrp) then return nil end
	local best, bestD = nil, math.huge
	for _, d in ipairs(stadium:GetDescendants()) do
		if d.Name == name and d:IsA("BasePart") then
			local dist = (d.Position - hrp.Position).Magnitude
			if dist < bestD then best, bestD = d, dist end
		end
	end
	return best
end

local function updateGuide()
	local tool = toolNow()
	local full = attr("Bag", 0) >= attr("BagMax", 1)
	local flat = tool.action == "hold" and attr("Power", 1) <= 0 and attr("Spares", 0) == 0 and not attr("Pass_EndlessPower", false)
	local target, words, col = nil, nil, nil
	if full and not attr("Pass_SellAnywhere", false) then
		target, words, col = nearestPad("SellPad"), "🗑 EMPTY YOUR BAG HERE", GOLDC
	elseif flat then
		target, words, col = nearestPad("ChargePad"), "⚡ CHARGE HERE", Color3.fromRGB(80, 255, 140)
	end
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if target and hrp then
		guideAtt0.Parent = hrp
		guidePart.Position = target.Position + Vector3.new(0, 1, 0)
		beam.Color = ColorSequence.new(col)
		beam.Enabled = true
		guideSign.Enabled = true
		guideText.Text = words
		guideText.TextColor3 = col
	else
		beam.Enabled = false
		guideSign.Enabled = false
	end
end

---------------------------------------------------------------- refresh the HUD
local WEATHER_ICON = { Sunny = "☀️ Sunny", Cloudy = "☁️ Cloudy", Rain = "🌧️ Rain", Storm = "⛈️ Storm", Fog = "🌫️ Fog", Snow = "❄️ Snow", Night = "🌙 Night match", Sunset = "🌇 Sunset" }
local lastMilestone = 0
local MILESTONES = { 10, 25, 50, 75, 90, 99 }
local MILESTONE_TEXT = { [10] = "10% CUT! KEEP GOING", [25] = "25%! A QUARTER DONE", [50] = "HALF THE PITCH CUT!", [75] = "75%! THE STRIPES ARE COMING", [90] = "90%! NEARLY THERE", [99] = "99%! FIND THE LAST BLADES!" }
local cheer -- fans, defined below

local function refreshTop()
	if not club then return end
	local total = workspace:GetAttribute("Total") or 1
	local done = workspace:GetAttribute("Progress") or 0
	local frac = math.clamp(done / math.max(total, 1), 0, 1)
	local gi = workspace:GetAttribute("GroundIndex") or 1
	title.Text = string.upper(club.stadium) .. "  ·  " .. club.name
	sub.Text = club.division .. "  ·  ground " .. gi .. "/" .. Clubs.count .. "  ·  " .. comma(club.capacity) .. " seats  ·  " .. string.format("%.1fx size", club.scale or 1)
	progFill.Size = UDim2.new(frac, 0, 1, 0)
	progFill.BackgroundColor3 = Color3.fromHSV(0.25 + frac * 0.08, 0.7, 0.85)
	local bpc = workspace:GetAttribute("BladesPerCell") or 1
	progText.Text = string.format("%.1f%%", frac * 100) .. "  ·  " .. short((total - done) * bpc) .. " blades left"
	local phase = workspace:GetAttribute("Phase") or "cut"
	local jobs = workspace:GetAttribute("JobsLeft") or 0
	if phase == "moles" then
		phaseChip.Visible = true
		phaseChip.Text = "🐀 MOLES LEFT: " .. (workspace:GetAttribute("MolesLeft") or 0) .. "  (click or run into them!)"
		phaseChip.BackgroundColor3 = Color3.fromRGB(150, 60, 40)
	elseif jobs > 0 then
		phaseChip.Visible = true
		phaseChip.Text = "🧰 " .. jobs .. " pitch jobs left (hold E on them)"
		phaseChip.BackgroundColor3 = Color3.fromRGB(110, 60, 150)
	else
		phaseChip.Visible = false
	end
	if total - done <= 60 and total - done > 0 then highlightLeft() end
	if done == 0 then lastMilestone = 0 end
	for _, m in ipairs(MILESTONES) do
		if frac * 100 >= m and lastMilestone < m then
			lastMilestone = m
			if done > 0 and done < total then
				announce("🔥 " .. MILESTONE_TEXT[m], 2.2)
				play(Config.SOUNDS.job, 1.2, 0.5)
				if cheer then task.spawn(cheer, 0.6) end
			end
		end
	end
	local w = workspace:GetAttribute("Weather") or "Sunny"
	weatherChip.Text = (WEATHER_ICON[w] or w) .. "  ×" .. tostring(workspace:GetAttribute("WeatherMult") or 1) .. " pay"
	local stadium = workspace:FindFirstChild("Stadium")
	if stadium then
		for _, d in ipairs(stadium:GetDescendants()) do
			if d.Name == "ScreenText" and d:IsA("TextLabel") then
				d.Text = string.upper(club.short) .. "\n" .. string.format("%.1f%%", frac * 100) .. " CUT"
			end
		end
	end
end
for _, a in ipairs({ "Progress", "Weather", "JobsLeft", "Phase", "MolesLeft", "GroundIndex" }) do
	workspace:GetAttributeChangedSignal(a):Connect(refreshTop)
end

local shownCash = 0
local function refreshKit()
	local tool = toolNow()
	local bag, bagMax = attr("Bag", 0), math.max(1, attr("BagMax", 1))
	toolLabel.Text = "🛠 " .. tool.name .. (tool.action == "click" and "  ·  HOLD CLICK on long grass" or "  ·  HOLD CLICK to mow")
	bagFill.Size = UDim2.new(math.clamp(bag / bagMax, 0, 1), 0, 1, 0)
	local full = bag >= bagMax
	bagFill.BackgroundColor3 = full and RED or Color3.fromRGB(110, 200, 70)
	bagText.Text = "🎒 " .. short(bag) .. " / " .. short(bagMax) .. "  ·  worth " .. money(attr("BagValue", 0))
	local isHold = tool.action == "hold"
	powBack.Visible = isHold
	swapBtn.Visible = isHold
	mowBtn.Visible = isHold
	if not isHold and mowToggled then
		mowToggled = false
		mowBtn.Text = "MOW"
	end
	kit.Size = UDim2.new(0, 420, 0, isHold and 96 or 66)
	kit.Position = UDim2.new(0.5, -210, 1, isHold and -106 or -76)
	if isHold then
		local p, pm = attr("Power", 0), math.max(1, attr("PowerMax", 1))
		powFill.Size = UDim2.new(math.clamp(p / pm, 0, 1), 0, 1, 0)
		powFill.BackgroundColor3 = p / pm < 0.2 and RED or Color3.fromRGB(80, 220, 255)
		powText.Text = (tool.fuel == "fuel" and "⛽ " or "🔋 ") .. math.floor(p) .. "s  ·  spares " .. attr("Spares", 0)
	end
	if full then
		hintLabel.Text = attr("Pass_SellAnywhere", false) and "BAG FULL! Press Q to empty it" or "BAG FULL! Follow the sparkles to a skip 🗑"
	elseif isHold and attr("Power", 1) <= 0 and not attr("Pass_EndlessPower", false) then
		hintLabel.Text = attr("Spares", 0) > 0 and "FLAT! Press R to swap in a spare" or "FLAT! Follow the sparkles to a charger ⚡"
	elseif workspace:GetAttribute("Phase") == "cut" then
		local touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
		if tool.action == "click" then
			hintLabel.Text = touch and "✂️ Hold your finger on the dark, long grass to snip" or "✂️ HOLD LEFT CLICK on the dark, long grass to snip"
		else
			hintLabel.Text = touch and "Press MOW and drive over the long grass" or "HOLD LEFT CLICK and walk over the long grass to mow"
		end
	else
		hintLabel.Text = ""
	end
	updateGuide()
end

local function refreshWallet()
	local cash = attr("Cash", 0)
	starLabel.Text = "⭐ " .. short(attr("Stars", 0))
	local r = attr("Rating", 40)
	ratingBadge.Text = "OVR " .. math.floor(r)
	ratingBadge.BackgroundColor3 = r >= 85 and Color3.fromRGB(200, 150, 20) or (r >= 65 and Color3.fromRGB(60, 160, 80) or Color3.fromRGB(40, 110, 200))
	seasonLabel.Text = "Season " .. attr("Season", 1) .. "  ·  career ground " .. attr("Ground", 1) .. (attr("Lead", false) and "  ·  👑 head" or "  ·  crew")
	-- the cash counter rolls up instead of jumping
	local from = shownCash
	shownCash = cash
	if math.abs(cash - from) < 1 then
		cashLabel.Text = money(cash)
	else
		task.spawn(function()
			for i = 1, 8 do
				if shownCash ~= cash then return end
				cashLabel.Text = money(from + (cash - from) * i / 8)
				task.wait(0.03)
			end
		end)
	end
	adminBtn.Visible = attr("IsAdmin", false)
end

local function refreshQuest()
	local n = folder:GetAttribute("QuestCount") or 0
	local q = attr("Quest", 1)
	if q > n then
		questCard.Visible = false
		return
	end
	local raw = folder:GetAttribute("Quest" .. q) or "|1"
	local words, need = string.match(raw, "^(.*)|(%d+)$")
	need = tonumber(need) or 1
	local have = attr("QuestN", 0)
	if string.find(words or "", "Buy the") then have = attr("Tool", 1) end
	if string.find(words or "", "rating") then have = math.floor(attr("Rating", 40)) end
	questTitle.Text = "📋 JOB " .. q .. " of " .. n
	questText.Text = words or ""
	questFill.Size = UDim2.new(math.clamp(have / need, 0, 1), 0, 1, 0)
	questNum.Text = math.min(have, need) .. " / " .. need
end

local function refreshAll()
	refreshKit()
	refreshWallet()
	refreshQuest()
	for name, p in pairs(panels) do
		if p.Visible then
			if name == "shop" then refreshShop() elseif name == "perks" then refreshPerks() elseif name == "career" then refreshCareer() elseif name == "store" then refreshStore() end
		end
	end
end
local refreshQueued = false
player.AttributeChanged:Connect(function()
	if refreshQueued then return end
	refreshQueued = true
	task.defer(function()
		refreshQueued = false
		refreshAll()
	end)
end)

-- every cut you make: a snip sound and a little number by your bag
local cutBurst, cutBurstAt = 0, 0
onCutsArrived = function(n, mine)
	if not mine then return end
	cutBurst = cutBurst + n
	if os.clock() - cutBurstAt < 0.2 then return end
	cutBurstAt = os.clock()
	local vp = workspace.CurrentCamera.ViewportSize
	floater("+" .. cutBurst .. " 🌱", Color3.fromRGB(170, 255, 120), vp.X / 2 + math.random(-150, 120), vp.Y - 170)
	cutBurst = 0
	if toolNow().action == "hold" then play(Config.SOUNDS.snip, 3 + math.random(), 0.08) end
end

---------------------------------------------------------------- fans
-- Fans sit in the seats, front rows first, in club colours. Drawn on this
-- device only. They jump up on milestones, finished jobs and full-time.
local fanFolder = nil
local fans = {}
local fanVersion = 0
local SKIN = { Color3.fromRGB(255, 224, 189), Color3.fromRGB(241, 194, 125), Color3.fromRGB(224, 172, 105), Color3.fromRGB(198, 134, 66), Color3.fromRGB(141, 85, 36), Color3.fromRGB(92, 56, 32) }
local CASUAL = { Color3.fromRGB(30, 30, 35), Color3.fromRGB(120, 120, 125), Color3.fromRGB(25, 40, 80), Color3.fromRGB(235, 235, 235), Color3.fromRGB(80, 60, 40) }

local function fanPart(size, cf, col, shape)
	local p = Instance.new("Part")
	p.Anchored = true; p.CanCollide = false; p.CanQuery = false; p.CanTouch = false; p.CastShadow = false
	p.TopSurface = Enum.SurfaceType.Smooth; p.BottomSurface = Enum.SurfaceType.Smooth
	p.Material = Enum.Material.SmoothPlastic
	if shape then p.Shape = shape end
	p.Size = size; p.CFrame = cf; p.Color = col
	p.Parent = fanFolder
	return p
end

local function buildFans()
	fanVersion = fanVersion + 1
	local my = fanVersion
	if fanFolder then fanFolder:Destroy() end
	fans = {}
	if not club then return end
	fanFolder = Instance.new("Folder")
	fanFolder.Name = "LocalFans"
	fanFolder.Parent = workspace
	-- wait until the stands have arrived from the server and stopped growing
	local stadium, last, stable = nil, -1, 0
	for _ = 1, 40 do
		task.wait(0.5)
		if my ~= fanVersion then return end
		stadium = workspace:FindFirstChild("Stadium")
		local n = 0
		if stadium then
			for _, d in ipairs(stadium:GetChildren()) do if d.Name == "SeatPan" then n = n + 1 end end
		end
		if n > 0 and n == last then stable = stable + 1 else stable = 0 end
		last = n
		if stable >= 2 then break end
	end
	if not stadium then return end
	local pans = {}
	for _, d in ipairs(stadium:GetChildren()) do if d.Name == "SeatPan" then table.insert(pans, d) end end
	table.sort(pans, function(a, b) return a.Position.Y < b.Position.Y end)
	local fill = Config.FAN_FILL[club.division] or 0.6
	local primary, secondary = Color3.fromHex(club.primary), Color3.fromHex(club.secondary)
	local rng = Random.new(#club.id * 31)
	local spacing = 0.94 * S -- a fan in every other seat reads as a full row from the pitch
	local count = 0
	for _, pan in ipairs(pans) do
		if count >= Config.MAX_FANS then break end
		local n = math.floor(pan.Size.X / spacing)
		for i = 0, n - 1 do
			if count >= Config.MAX_FANS then break end
			if rng:NextNumber() < fill then
				local x = -pan.Size.X / 2 + (i + 0.5) * spacing + rng:NextNumber(-0.3, 0.3)
				local roll = rng:NextNumber()
				local shirt = roll < 0.6 and primary or (roll < 0.75 and secondary or CASUAL[rng:NextInteger(1, #CASUAL)])
				local base = pan.CFrame * CFrame.new(x, 0, 0)
				local body = fanPart(Vector3.new(1.3, 1.6, 0.8), base * CFrame.new(0, 0.85, 0.15), shirt)
				local head = fanPart(Vector3.new(0.95, 0.95, 0.95), base * CFrame.new(0, 2.15, 0.15), SKIN[rng:NextInteger(1, #SKIN)], Enum.PartType.Ball)
				table.insert(fans, { body, head, body.CFrame, head.CFrame })
				count = count + 1
				if count % 300 == 0 then
					task.wait()
					if my ~= fanVersion then return end
				end
			end
		end
	end
end

local jumpInfo = TweenInfo.new(0.22, Enum.EasingStyle.Quad, Enum.EasingDirection.Out, 1, true)
cheer = function(share)
	share = share or 0.7
	for _, f in ipairs(fans) do
		if math.random() < share then
			task.delay(math.random() * 0.5, function()
				if f[1].Parent then
					f[1].CFrame = f[3]; f[2].CFrame = f[4]
					TweenService:Create(f[1], jumpInfo, { CFrame = f[3] + Vector3.new(0, 1.3, 0) }):Play()
					TweenService:Create(f[2], jumpInfo, { CFrame = f[4] + Vector3.new(0, 1.3, 0) }):Play()
				end
			end)
		end
	end
	play(Config.SOUNDS.crowd, 1, 0.6)
end


---------------------------------------------------------------- the moles: pop up and down, with faces
local moleLooks = {}
local function dressMole(m)
	if moleLooks[m] then return end
	moleLooks[m] = true
	local king = m:GetAttribute("King")
	local bb = Instance.new("BillboardGui")
	bb.Size = UDim2.new(0, king and 120 or 70, 0, king and 120 or 70)
	bb.StudsOffset = Vector3.new(0, king and 4.5 or 3, 0)
	bb.AlwaysOnTop = true
	bb.Adornee = m
	bb.Parent = player.PlayerGui
	text(bb, { Size = UDim2.new(1, 0, 1, 0), Text = king and "👑🐀" or "🐀" })
	m.AncestryChanged:Connect(function()
		if not m.Parent then bb:Destroy() moleLooks[m] = nil end
	end)
end
task.spawn(function()
	while true do
		task.wait(0.05)
		local stadium = workspace:FindFirstChild("Stadium")
		local moles = stadium and stadium:FindFirstChild("Moles")
		if moles then
			local t = os.clock()
			for _, m in ipairs(moles:GetChildren()) do
				dressMole(m)
				-- bob up and down out of its hole (only this screen moves it)
				local popped = m:GetAttribute("Pop") or 0
				local base = m:GetAttribute("BaseY")
				if not base or m:GetAttribute("BaseFor") ~= popped then
					m:SetAttribute("BaseY", m.Position.Y)
					m:SetAttribute("BaseFor", popped)
					base = m.Position.Y
				end
				local rise = math.clamp((t - popped) * 4, 0, 1)
				local y = base - 2.5 + rise * 2.5 + math.sin(t * 6 + m.Position.X) * 0.4
				m.CFrame = CFrame.new(m.Position.X, y, m.Position.Z)
			end
		end
	end
end)

---------------------------------------------------------------- the camera shows
local function orbit(seconds, radius, height, focus)
	local cam = workspace.CurrentCamera
	cinema = true
	cam.CameraType = Enum.CameraType.Scriptable
	local t0 = os.clock()
	local a0 = math.random() * 6.28
	while os.clock() - t0 < seconds and cinema do
		local u = (os.clock() - t0) / seconds
		local a = a0 + u * 1.6
		local pos = focus + Vector3.new(math.cos(a) * radius, height * (1 - 0.35 * u), math.sin(a) * radius)
		cam.CFrame = CFrame.lookAt(pos, focus)
		RunService.RenderStepped:Wait()
	end
end
local function endCinema()
	cinema = false
	local cam = workspace.CurrentCamera
	cam.CameraType = Enum.CameraType.Custom
	local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
	if hum then cam.CameraSubject = hum end
end

-- the intro to each ground: a sweep over the stadium, its name in lights
local introCard = frame(gui, { Size = UDim2.new(1, 0, 1, 60), Position = UDim2.new(0, 0, 0, -60), BackgroundTransparency = 1, Visible = false, ZIndex = 40 })
local introTop = frame(introCard, { Size = UDim2.new(1, 0, 0.12, 0), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0, ZIndex = 40 })
local introBottom = frame(introCard, { Size = UDim2.new(1, 0, 0.12, 0), Position = UDim2.new(0, 0, 0.88, 0), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0, ZIndex = 40 })
local introBig = text(introCard, { Size = UDim2.new(0.8, 0, 0.12, 0), Position = UDim2.new(0.1, 0, 0.62, 0), Font = Enum.Font.GothamBlack, Text = "", ZIndex = 41 })
stroke(introBig, 4)
local introSmall = text(introCard, { Size = UDim2.new(0.7, 0, 0.06, 0), Position = UDim2.new(0.15, 0, 0.75, 0), Text = "", ZIndex = 41, TextColor3 = GOLDC })
stroke(introSmall, 3)
local introSkip = text(introCard, { Size = UDim2.new(0.3, 0, 0.035, 0), Position = UDim2.new(0.35, 0, 0.9, 0), Text = "click to skip", ZIndex = 41, TextColor3 = Color3.fromRGB(200, 200, 200) })
local firstIntro = true
local function playIntro()
	if not (club and grid) then return end
	introCard.Visible = true
	introBig.Text = string.upper(club.stadium)
	local gi = workspace:GetAttribute("GroundIndex") or 1
	if firstIntro and attr("Ground", 1) == 1 and attr("Season", 1) == 1 then
		introSmall.Text = "You're the new groundsman at " .. club.name .. ". Cut. Every. Blade."
	else
		introSmall.Text = club.name .. "  ·  " .. club.division .. "  ·  ground " .. gi .. " of " .. Clubs.count
	end
	firstIntro = false
	introBig.TextTransparency = 1
	TweenService:Create(introBig, TweenInfo.new(0.8), { TextTransparency = 0 }):Play()
	local skipConn = UserInputService.InputBegan:Connect(function(input)
		if input.UserInputType == Enum.UserInputType.MouseButton1 or input.UserInputType == Enum.UserInputType.Touch or input.KeyCode == Enum.KeyCode.Space then
			cinema = false
		end
	end)
	local radius = math.max(grid.gx, grid.gz) * 1.5
	orbit(5.5, radius, radius * 0.45, Vector3.new(0, 10, 0))
	skipConn:Disconnect()
	introCard.Visible = false
	endCinema()
	jingle()
end

---------------------------------------------------------------- full time: inspector's grade and the scout
local card = frame(gui, { Size = UDim2.new(0, 460, 0, 440), Position = UDim2.new(0.5, -230, 0.5, -220), Visible = false, ZIndex = 50, BackgroundTransparency = 0.02 })
corner(card, 18)
local cardStroke = stroke(card, 4, GOLDC)
local cardHead = text(card, { Size = UDim2.new(1, -20, 0, 30), Position = UDim2.new(0, 10, 0, 12), Font = Enum.Font.GothamBlack, Text = "INSPECTOR'S REPORT", TextColor3 = GOLDC, ZIndex = 51 })
local cardGrade = text(card, { Size = UDim2.new(0, 140, 0, 140), Position = UDim2.new(0.5, -70, 0, 46), Font = Enum.Font.GothamBlack, Text = "S", ZIndex = 52 })
stroke(cardGrade, 5)
local cardWords = text(card, { Size = UDim2.new(1, -30, 0, 24), Position = UDim2.new(0, 15, 0, 190), Text = "", Font = Enum.Font.GothamMedium, ZIndex = 51 })
local cardTime = text(card, { Size = UDim2.new(1, -30, 0, 20), Position = UDim2.new(0, 15, 0, 216), Text = "", TextColor3 = Color3.fromRGB(190, 200, 215), ZIndex = 51 })
local _, ratingFill, ratingText = bar(card, { Size = UDim2.new(1, -40, 0, 28), Position = UDim2.new(0, 20, 0, 244), ZIndex = 51 }, Color3.fromRGB(60, 150, 240))
local scoutBox = frame(card, { Size = UDim2.new(1, -30, 0, 100), Position = UDim2.new(0, 15, 0, 282), BackgroundColor3 = MID, BackgroundTransparency = 0, ZIndex = 51 })
corner(scoutBox, 12)
local scoutText = text(scoutBox, { Size = UDim2.new(1, -20, 1, -12), Position = UDim2.new(0, 10, 0, 6), Text = "", Font = Enum.Font.GothamBold, ZIndex = 52 })
local signBtn = button(card, { Size = UDim2.new(1, -30, 0, 44), Position = UDim2.new(0, 15, 1, -54), Text = "✍️ SIGN", BackgroundColor3 = GREEN, ZIndex = 52 }, function()
	ActEvent:FireServer("next")
	card.Visible = false
end)

local function showReport(res)
	local nextClub = Clubs.get(res.nextClub)
	local gradeColour = Color3.fromHex(res.colour)
	-- a lap of honour for the camera first
	if grid then
		task.spawn(function()
			local radius = math.max(grid.gx, grid.gz) * 1.25
			orbit(4, radius, radius * 0.6, Vector3.new(0, 6, 0))
		end)
	end
	confetti(90)
	jingle(true)
	if cheer then task.spawn(cheer, 1) end
	shake(0.5)
	task.wait(3.5)
	endCinema()
	card.Visible = true
	cardGrade.Text = res.grade
	cardGrade.TextColor3 = gradeColour
	cardStroke.Color = gradeColour
	cardWords.Text = "\"" .. res.words .. "\""
	cardTime.Text = string.format("Your time %d:%02d  ·  par %d:%02d", res.time // 60, res.time % 60, res.par // 60, res.par % 60)
	-- the grade slams in
	cardGrade.Size = UDim2.new(0, 400, 0, 400)
	cardGrade.Position = UDim2.new(0.5, -200, 0, -80)
	TweenService:Create(cardGrade, TweenInfo.new(0.45, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Size = UDim2.new(0, 140, 0, 140), Position = UDim2.new(0.5, -70, 0, 46) }):Play()
	task.delay(0.4, function() shake(0.6); play(Config.SOUNDS.bonk, 0.6, 0.6) end)
	if res.mine and res.ratingFrom then
		local from, to = res.ratingFrom, res.ratingTo
		ratingFill.Size = UDim2.new(from / 99, 0, 1, 0)
		ratingText.Text = "OVR " .. math.floor(from)
		task.delay(0.8, function()
			TweenService:Create(ratingFill, TweenInfo.new(1.2, Enum.EasingStyle.Quad), { Size = UDim2.new(to / 99, 0, 1, 0) }):Play()
			ratingText.Text = string.format("OVR %d  →  %d  (+%.1f)", math.floor(from), math.floor(to), to - from)
		end)
		if res.seasonOver then
			scoutText.Text = "🏆 SEASON OVER! You cut every blade from League Two to Wembley.\nA new season starts in League Two, paying more.\n+" .. money(res.fee) .. "  ·  +" .. res.stars .. " ⭐"
		else
			scoutText.Text = "🔭 A scout from " .. nextClub.name .. " was watching.\nThey want you at " .. nextClub.stadium .. "!\nSigning fee " .. money(res.fee) .. "  ·  +" .. res.stars .. " ⭐"
		end
	else
		ratingFill.Size = UDim2.new(0, 0, 1, 0)
		ratingText.Text = "Crew pay for helping out"
		scoutText.Text = "👷 You helped on someone else's ground.\n+" .. money(res.fee) .. "  ·  +" .. res.stars .. " ⭐"
	end
	signBtn.Visible = res.lead == true
	signBtn.Text = res.seasonOver and "🏁 START NEXT SEASON" or ("✍️ SIGN FOR " .. string.upper(nextClub.short))
	task.delay(Config.NEXT_GROUND_DELAY - 4, function() card.Visible = false end)
end

---------------------------------------------------------------- messages from the server
local function screenPoint(pos)
	local cam = workspace.CurrentCamera
	local v, on = cam:WorldToViewportPoint(pos)
	if on then return v.X, v.Y end
	local vp = cam.ViewportSize
	return vp.X / 2, vp.Y / 2
end

AnnounceEvent.OnClientEvent:Connect(function(kind, a, b, c, d)
	local vp = workspace.CurrentCamera.ViewportSize
	if kind == "sold" then
		tutSignals.sold = tutSignals.sold + 1
		floater("+" .. money(a), Color3.fromRGB(120, 255, 120), vp.X - 260, 150, true)
		announce("🗑 SOLD " .. short(b) .. " squares of clippings for " .. money(a) .. "!", 2, Color3.fromRGB(140, 255, 140))
		jingle()
		shake(0.2)
	elseif kind == "bagfull" then
		play(Config.SOUNDS.click, 0.6, 0.4)
	elseif kind == "golden" then
		local x, y = vp.X / 2, vp.Y / 2 - 60
		floater("✨ GOLDEN TURF! +" .. money(a) .. " +" .. b .. "⭐", GOLDC, x - 130, y, true)
		jingle(true)
		shake(0.3)
	elseif kind == "section" then
		local mine = d == player.UserId
		announce("✅ SECTION CLEAR" .. (mine and (" +" .. money(b) .. " +1⭐") or (" by " .. a)), 2.2, Color3.fromRGB(140, 255, 160))
		if mine then confetti(30); shake(0.35) end
		play(Config.SOUNDS.job, 1.6, 0.5)
	elseif kind == "job" then
		announce("🧰 " .. a .. " " .. b .. "!", 2.2)
		play(c == "puddle" and Config.SOUNDS.splash or Config.SOUNDS.job, c == "puddle" and 1 or 1.5, 0.5)
		if cheer then task.spawn(cheer, 0.3) end
	elseif kind == "flat" then
		announce(a == "fuel" and "⛽ OUT OF FUEL!" or "🔋 BATTERY FLAT!", 2, RED)
		play(Config.SOUNDS.click, 0.5, 0.5)
	elseif kind == "charging" then
		announce("⚡ Charging...", 1.2, Color3.fromRGB(120, 255, 170))
	elseif kind == "charged" or kind == "swapped" then
		announce(kind == "charged" and "⚡ FULLY CHARGED" or "🔋 FRESH BATTERY IN", 1.6, Color3.fromRGB(120, 255, 170))
		play(Config.SOUNDS.cash, 1.8, 0.4)
	elseif kind == "tool" then
		announce("🛠 NEW TOOL: " .. string.upper(a) .. "!", 3)
		confetti(50)
		jingle(true)
	elseif kind == "quest" then
		announce("📋 JOB DONE: " .. a .. "  +" .. money(b) .. " +1⭐", 2.6, GOLDC)
		jingle()
	elseif kind == "moles" then
		announce("🐀 MOLES! " .. a .. " of them, and the MOLE KING!\nBonk them all to finish the ground", 4, Color3.fromRGB(255, 170, 120))
		shake(0.6)
		if cheer then task.spawn(cheer, 1) end
	elseif kind == "bonk" then
		local x, y = screenPoint(b)
		floater("BONK!", Color3.fromRGB(255, 160, 80), x - 60, y - 30, true)
		play(Config.SOUNDS.bonk, 0.8 + math.random() * 0.3, 0.6)
		shake(0.25)
	elseif kind == "finished" then
		task.spawn(showReport, a)
	elseif kind == "daily" then
		announce("🎁 DAY " .. a .. " REWARD: +" .. money(b) .. " +" .. c .. "⭐\nCome back tomorrow for more", 4, GOLDC)
		jingle(true)
	elseif kind == "weather" then
		announce("Weather: " .. (WEATHER_ICON[a] or a) .. "  ·  ×" .. tostring(workspace:GetAttribute("WeatherMult") or 1) .. " pay", 2.5)
	elseif kind == "info" then
		announce(a, 3)
	end
end)
---------------------------------------------------------------- rain / snow / lightning
local skyPart = Instance.new("Part")
skyPart.Anchored = true; skyPart.CanCollide = false; skyPart.CanQuery = false; skyPart.CanTouch = false
skyPart.Transparency = 1; skyPart.Size = Vector3.new(140, 1, 140); skyPart.Name = "WeatherSky"
skyPart.Parent = workspace
local fall = Instance.new("ParticleEmitter")
fall.EmissionDirection = Enum.NormalId.Bottom
fall.Rate = 0
fall.Parent = skyPart

local function applyWeather()
	local w = workspace:GetAttribute("Weather") or "Sunny"
	if w == "Rain" or w == "Storm" then
		fall.Rate = w == "Storm" and 900 or 500
		fall.Speed = NumberRange.new(90, 110)
		fall.Lifetime = NumberRange.new(0.6, 0.8)
		fall.Size = NumberSequence.new(0.12)
		fall.Squash = NumberSequence.new(2.5)
		fall.Orientation = Enum.ParticleOrientation.VelocityParallel
		fall.Color = ColorSequence.new(Color3.fromRGB(190, 210, 235))
		fall.Transparency = NumberSequence.new(0.35)
		fall.SpreadAngle = Vector2.new(4, 4)
		fall.Acceleration = Vector3.new(w == "Storm" and 25 or 5, 0, 0)
	elseif w == "Snow" then
		fall.Rate = 350
		fall.Speed = NumberRange.new(8, 14)
		fall.Lifetime = NumberRange.new(4, 6)
		fall.Size = NumberSequence.new(0.35)
		fall.Squash = NumberSequence.new(0)
		fall.Orientation = Enum.ParticleOrientation.FacingCamera
		fall.Color = ColorSequence.new(Color3.new(1, 1, 1))
		fall.Transparency = NumberSequence.new(0.1)
		fall.SpreadAngle = Vector2.new(25, 25)
		fall.Acceleration = Vector3.new(2, 0, 1)
	else
		fall.Rate = 0
	end
end
workspace:GetAttributeChangedSignal("Weather"):Connect(applyWeather)
applyWeather()

task.spawn(function()
	while true do
		task.wait(math.random(6, 14))
		if workspace:GetAttribute("Weather") == "Storm" then
			local b = Lighting.Brightness
			Lighting.Brightness = b + 6
			task.wait(0.08)
			Lighting.Brightness = b
			task.wait(0.12)
			Lighting.Brightness = b + 3
			task.wait(0.06)
			Lighting.Brightness = b
		end
	end
end)

---------------------------------------------------------------- moving things (trains, clocks, cranes...)
local animated = {}
local function register(d)
	if d:IsA("BasePart") and d:GetAttribute("Anim") then
		animated[d] = d.CFrame
	end
end
workspace.DescendantAdded:Connect(register)
for _, d in ipairs(workspace:GetDescendants()) do register(d) end

RunService.RenderStepped:Connect(function()
	local cam = workspace.CurrentCamera
	if cam then skyPart.CFrame = CFrame.new(cam.CFrame.Position + Vector3.new(0, 35, 0)) end
	local t = os.clock()
	for p, base in pairs(animated) do
		if p.Parent == nil then
			animated[p] = nil
		else
			local kind = p:GetAttribute("Anim")
			if kind == "slide" then
				local period = p:GetAttribute("Period") or 20
				local u
				if p:GetAttribute("Loop") then u = (t % period) / period else u = 0.5 - 0.5 * math.cos(2 * math.pi * t / period) end
				p.CFrame = base + (p:GetAttribute("Offset") or Vector3.zero) * u
			elseif kind == "spin" then
				local pivot = p:GetAttribute("Pivot") or base.Position
				local a = t * (p:GetAttribute("Speed") or 0.5)
				p.CFrame = CFrame.new(pivot) * CFrame.Angles(0, a, 0) * CFrame.new(-pivot) * base
			elseif kind == "clock" then
				local now = os.date("*t")
				local frac
				if p:GetAttribute("Hand") == "hour" then frac = ((now.hour % 12) + now.min / 60) / 12 else frac = (now.min + now.sec / 60) / 60 end
				local pivot = p:GetAttribute("Pivot")
				local axis = p:GetAttribute("Axis")
				if pivot and axis then
					p.CFrame = CFrame.new(pivot) * CFrame.fromAxisAngle(axis, -2 * math.pi * frac) * CFrame.new(-pivot) * base
				end
			end
		end
	end
end)


---------------------------------------------------------------- loading grounds
local loadedVersion = -1
local function loadFromServer()
	local id, cutStr, version = GetState:InvokeServer()
	if version == loadedVersion then return false end
	loadedVersion = version
	buildGrass(id, cutStr)
	refreshTop()
	refreshAll()
	task.spawn(buildFans)
	return true
end

StadiumEvent.OnClientEvent:Connect(function(_, version)
	if version == loadedVersion then return end
	task.spawn(function()
		card.Visible = false
		closeAll()
		if loadFromServer() and not titleUp then playIntro() end
	end)
end)

-- the frame loop: blades sway
RunService.Heartbeat:Connect(function()
	local ok, err = pcall(swayTufts)
	if not ok then warn("[GrassCutter] sway: " .. tostring(err)) end
end)

---------------------------------------------------------------- the title screen
-- Like the hit simulators: a big logo over a live fly-around of the ground,
-- one huge PLAY button, and a "How to play" card. Every join starts here.
local titleGui = Instance.new("ScreenGui") -- its own layer, so the HUD can hide behind it
titleGui.Name = "GrassTitle"; titleGui.ResetOnSpawn = false; titleGui.IgnoreGuiInset = true; titleGui.DisplayOrder = 10; titleGui.Enabled = false
titleGui.Parent = player.PlayerGui
local titleScale = Instance.new("UIScale"); titleScale.Parent = titleGui
local titleScreen = frame(titleGui, { Size = UDim2.new(1, 0, 1, 0), BackgroundTransparency = 1, ZIndex = 60 })
-- mowing stripes across the bottom third, see-through so the stadium shows
for i = 0, 11 do
	local band = frame(titleScreen, { Size = UDim2.new(1 / 12, 1, 0.34, 0), Position = UDim2.new(i / 12, 0, 0.66, 0), BackgroundColor3 = i % 2 == 0 and STRIPE_LIGHT or STRIPE_DARK, BackgroundTransparency = 0.25, ZIndex = 60 })
	band.BorderSizePixel = 0
end
local titleShade = frame(titleScreen, { Size = UDim2.new(1, 0, 0.66, 0), BackgroundColor3 = Color3.fromRGB(8, 30, 14), BackgroundTransparency = 0.45, ZIndex = 60 })
local grad = Instance.new("UIGradient")
grad.Transparency = NumberSequence.new({ NumberSequenceKeypoint.new(0, 0), NumberSequenceKeypoint.new(1, 0.9) })
grad.Rotation = 90
grad.Parent = titleShade
local logoTop = text(titleScreen, { Size = UDim2.new(0.8, 0, 0.13, 0), Position = UDim2.new(0.1, 0, 0.1, 0), Font = Enum.Font.GothamBlack, Text = "CUT EVERY", TextColor3 = WHITE, ZIndex = 62 })
stroke(logoTop, 6, Color3.fromRGB(10, 50, 20))
local logoBig = text(titleScreen, { Size = UDim2.new(0.9, 0, 0.2, 0), Position = UDim2.new(0.05, 0, 0.21, 0), Font = Enum.Font.GothamBlack, Text = "BLADE ✂️", TextColor3 = Color3.fromRGB(170, 255, 90), ZIndex = 62 })
stroke(logoBig, 8, Color3.fromRGB(10, 50, 20))
local logoSub = text(titleScreen, { Size = UDim2.new(0.8, 0, 0.05, 0), Position = UDim2.new(0.1, 0, 0.41, 0), Font = Enum.Font.GothamBold, Text = "93 football grounds. League Two to Wembley. Every single blade.", TextColor3 = GOLDC, ZIndex = 62 })
stroke(logoSub, 3)
local titleInfo = text(titleScreen, { Size = UDim2.new(0.8, 0, 0.04, 0), Position = UDim2.new(0.1, 0, 0.47, 0), Font = Enum.Font.GothamMedium, Text = "", TextColor3 = WHITE, ZIndex = 62 })
stroke(titleInfo, 2)
local playPressed = false
local playBtn = button(titleScreen, { Size = UDim2.new(0, 300, 0, 84), Position = UDim2.new(0.5, -150, 0.55, 0), Text = "▶  PLAY", BackgroundColor3 = GREEN, ZIndex = 63 }, function()
	playPressed = true
end)
playBtn.Font = Enum.Font.GothamBlack
stroke(playBtn, 5, WHITE)
local howCard -- filled in below
local howBtn = button(titleScreen, { Size = UDim2.new(0, 220, 0, 48), Position = UDim2.new(0.5, -110, 0.55, 96), Text = "❓ How to play", BackgroundColor3 = Color3.fromRGB(40, 90, 190), ZIndex = 63 }, function()
	howCard.Visible = not howCard.Visible
end)
stroke(howBtn, 3, WHITE)
howCard = frame(titleScreen, { Size = UDim2.new(0, 520, 0, 330), Position = UDim2.new(0.5, -260, 0.2, 0), BackgroundColor3 = MID, BackgroundTransparency = 0.02, Visible = false, ZIndex = 70 })
corner(howCard, 18)
stroke(howCard, 4, GOLDC)
text(howCard, { Size = UDim2.new(1, -20, 0, 36), Position = UDim2.new(0, 10, 0, 10), Font = Enum.Font.GothamBlack, Text = "HOW TO PLAY", TextColor3 = GOLDC, ZIndex = 71 })
local HOW = {
	"✂️  HOLD LEFT CLICK on the long, dark grass to snip it",
	"🎒  Clippings fill your bag. Full? Follow the sparkles to a skip",
	"💰  The skip pays cash. Spend it in the 🛒 Shop",
	"🚜  Better tools: shears, mowers (hold to mow), tractors",
	"🔋  Mowers run flat: charge up, or press R for a spare",
	"💧  Puddles, mud, bumps, lines, goals: stand on them, hold E",
	"👑  Cut every blade, then bonk the Mole King. Next ground!",
}
for i, line in ipairs(HOW) do
	text(howCard, { Size = UDim2.new(1, -40, 0, 28), Position = UDim2.new(0, 20, 0, 50 + (i - 1) * 34), Text = line, TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamBold, ZIndex = 71 })
end
button(howCard, { Size = UDim2.new(0, 140, 0, 34), Position = UDim2.new(0.5, -70, 1, -44), Text = "Got it", BackgroundColor3 = GREEN, ZIndex = 71 }, function()
	howCard.Visible = false
end)

local function showTitle()
	titleUp = true
	playPressed = false
	titleScale.Scale = uiScale.Scale
	titleGui.Enabled = true
	gui.Enabled = false
	local gi = workspace:GetAttribute("GroundIndex") or 1
	titleInfo.Text = club and ("Next up: " .. club.stadium .. "  ·  ground " .. gi .. " of " .. Clubs.count .. "  ·  season " .. attr("Season", 1)) or ""
	-- the logo breathes, the PLAY button pulses
	task.spawn(function()
		while titleUp do
			local t = os.clock()
			logoBig.Rotation = math.sin(t * 1.6) * 3
			logoBig.Size = UDim2.new(0.9 + math.sin(t * 2.2) * 0.02, 0, 0.2, 0)
			playBtn.Size = UDim2.new(0, 300 + math.sin(t * 5) * 12, 0, 84 + math.sin(t * 5) * 4)
			playBtn.Position = UDim2.new(0.5, -(300 + math.sin(t * 5) * 12) / 2, 0.55, 0)
			RunService.RenderStepped:Wait()
		end
	end)
	-- a slow lap of the ground behind the logo
	local cam = workspace.CurrentCamera
	cinema = true
	cam.CameraType = Enum.CameraType.Scriptable
	local a = math.random() * 6.28
	while not playPressed do
		local dt = RunService.RenderStepped:Wait()
		a = a + dt * 0.12
		local radius = grid and math.max(grid.gx, grid.gz) * 1.35 or 120
		local focus = Vector3.new(0, 6, 0)
		cam.CFrame = CFrame.lookAt(focus + Vector3.new(math.cos(a) * radius, radius * 0.38, math.sin(a) * radius), focus)
	end
	jingle(true)
	titleGui.Enabled = false
	howCard.Visible = false
	titleUp = false
	gui.Enabled = true
	cinema = false
end

---------------------------------------------------------------- the tutorial
-- Researched from the hit simulators: one big obvious first action, a hand that
-- shows you where, an arrow to every button, a win inside the first minute,
-- and never more than one instruction on screen. Five short steps.
local tutBox = frame(gui, { Size = UDim2.new(0, 560, 0, 96), Position = UDim2.new(0.5, -280, 0, 118), BackgroundColor3 = Color3.fromRGB(20, 26, 40), BackgroundTransparency = 0.05, Visible = false, ZIndex = 45 })
corner(tutBox, 16)
stroke(tutBox, 4, GOLDC)
local tutStep = text(tutBox, { Size = UDim2.new(0, 120, 0, 22), Position = UDim2.new(0, 14, 0, 8), Text = "STEP 1 / 5", TextXAlignment = Enum.TextXAlignment.Left, Font = Enum.Font.GothamBlack, TextColor3 = GOLDC, ZIndex = 46 })
local tutText = text(tutBox, { Size = UDim2.new(1, -28, 0, 40), Position = UDim2.new(0, 14, 0, 30), Text = "", TextWrapped = true, Font = Enum.Font.GothamBlack, TextXAlignment = Enum.TextXAlignment.Left, ZIndex = 46 })
local tutProg = text(tutBox, { Size = UDim2.new(1, -28, 0, 18), Position = UDim2.new(0, 14, 0, 72), Text = "", TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = Color3.fromRGB(170, 255, 120), ZIndex = 46 })
local tutSkip = button(tutBox, { Size = UDim2.new(0, 86, 0, 26), Position = UDim2.new(1, -96, 0, 8), Text = "Skip", BackgroundColor3 = Color3.fromRGB(90, 90, 110), ZIndex = 47 })
-- a pointing hand that taps where you should click
local hand = text(gui, { Size = UDim2.new(0, 70, 0, 70), Text = "👆", TextScaled = true, Visible = false, ZIndex = 44, BackgroundTransparency = 1 })
-- a bouncing arrow that points at a button
local arrow = text(gui, { Size = UDim2.new(0, 60, 0, 60), Text = "👉", TextScaled = true, Visible = false, ZIndex = 44, BackgroundTransparency = 1 })

local function screenOf(guiObj)
	local p, sz = guiObj.AbsolutePosition, guiObj.AbsoluteSize
	return (p.X) / uiScale.Scale, (p.Y + sz.Y / 2) / uiScale.Scale
end
local function pointArrowAt(guiObj, side)
	if not guiObj then arrow.Visible = false return end
	arrow.Visible = true
	local x, y = screenOf(guiObj)
	local bob = math.sin(os.clock() * 8) * 10
	if side == "left" then -- arrow sits right of a left-hand button, pointing left
		arrow.Text = "👈"
		x = x + guiObj.AbsoluteSize.X / uiScale.Scale + 6 + bob
	elseif side == "down" then
		arrow.Text = "👇"
		x = x + guiObj.AbsoluteSize.X / uiScale.Scale / 2 - 30
		y = y - guiObj.AbsoluteSize.Y / uiScale.Scale / 2 - 66 + bob
		arrow.Position = UDim2.new(0, x, 0, y)
		return
	else
		arrow.Text = "👉"
		x = x - 66 + bob
	end
	arrow.Position = UDim2.new(0, x, 0, y - 30)
end
local function nearestLong()
	local hrp = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not (hrp and grid) then return nil end
	return snipTarget(nil, hrp, Config.CLICK_REACH)
end

local tutRunning = false
local function runTutorial()
	if tutRunning then return end
	tutRunning = true
	local skipped = false
	local skipConn = tutSkip.MouseButton1Click:Connect(function() skipped = true end)
	tutBox.Visible = true
	local touch = UserInputService.TouchEnabled and not UserInputService.KeyboardEnabled
	local function step(n, words)
		tutStep.Text = "STEP " .. n .. " / 5"
		tutText.Text = words
		tutProg.Text = ""
		tutBox.Size = UDim2.new(0, 520, 0, 90)
		TweenService:Create(tutBox, TweenInfo.new(0.3, Enum.EasingStyle.Back), { Size = UDim2.new(0, 560, 0, 96) }):Play()
		play(Config.SOUNDS.click, 1.2, 0.5)
	end
	local function done(words)
		hand.Visible, arrow.Visible = false, false
		tutProg.Text = "✅ " .. (words or "Nice!")
		jingle(true)
		confetti(30)
		task.wait(1.1)
	end
	local function waitUntil(check, each)
		while not skipped do
			if check() then return true end
			if each then each() end
			RunService.RenderStepped:Wait()
		end
		return false
	end

	-- 1: snip the grass. A hand taps the long grass right next to you.
	if toolNow().action == "click" then
		step(1, touch and "✂️ Hold your finger on the long, dark grass to SNIP it!" or "✂️ HOLD LEFT CLICK on the long, dark grass to SNIP it!")
		local start = attr("Bag", 0)
		local goal = math.min(12, math.max(1, attr("BagMax", 40) - start))
		if waitUntil(function() return attr("Bag", 0) - start >= goal or attr("Bag", 0) >= attr("BagMax", 1) end, function()
			tutProg.Text = "Snipped " .. math.max(0, attr("Bag", 0) - start) .. " / " .. goal
			local spot = nearestLong()
			local cam = workspace.CurrentCamera
			if spot then
				local v, on = cam:WorldToViewportPoint(spot + Vector3.new(0, TURF, 0))
				hand.Visible = on
				local tap = (math.sin(os.clock() * 7) + 1) * 6
				hand.Position = UDim2.new(0, v.X / uiScale.Scale - 22, 0, v.Y / uiScale.Scale - 4 + tap)
			else
				hand.Visible = false
			end
		end) then done("You're a groundsman now!") end
	end

	-- 2: fill the bag. The arrow points at the bag bar.
	if not skipped and attr("Bag", 0) < attr("BagMax", 1) then
		step(2, "🎒 Every snip goes in your BAG. Keep cutting until it's full!")
		if waitUntil(function() return attr("Bag", 0) >= attr("BagMax", 1) end, function()
			tutProg.Text = "Bag " .. attr("Bag", 0) .. " / " .. attr("BagMax", 1)
			pointArrowAt(bagBack, "down")
		end) then done("Bag full!") end
	end

	-- 3: empty it at the skip. The sparkly trail already shows the way.
	if not skipped then
		step(3, "🗑 Bag full! Follow the SPARKLY TRAIL to a skip and stand on the glowing pad.")
		local before = tutSignals.sold
		if waitUntil(function() return tutSignals.sold > before end, function()
			arrow.Visible = false
		end) then done("Cash in the bank! 💰") end
	end

	-- 4: spend it. The arrow points at the Shop button.
	if not skipped then
		step(4, "🛒 Open the SHOP and buy an upgrade (sharper blades or a bigger bag).")
		local bought0 = tutSignals.bought
		if waitUntil(function() return tutSignals.bought > bought0 end, function()
			if panels.shop and panels.shop.Visible then
				arrow.Visible = false
				tutProg.Text = "Press a green BUY button"
			else
				pointArrowAt(shopBtn, "left")
				tutProg.Text = ""
			end
		end) then done("Upgraded!") end
	end

	-- 5: the goal.
	if not skipped then
		step(5, "⚽ Now CUT EVERY BLADE. Fix the puddles and bumps (hold E). At 100% the Mole King appears. Bonk him to finish the ground!")
		tutProg.Text = "Good luck, groundsman."
		task.wait(6)
	end

	skipConn:Disconnect()
	hand.Visible, arrow.Visible = false, false
	tutBox.Visible = false
	ActEvent:FireServer("tutdone")
	tutRunning = false
end
-- anything that raises a level or changes the tool counts as "bought"
for _, k in ipairs(Config.UPGRADE_ORDER) do
	player:GetAttributeChangedSignal("Up_" .. k):Connect(function() tutSignals.bought = tutSignals.bought + 1 end)
end
player:GetAttributeChangedSignal("Tool"):Connect(function() tutSignals.bought = tutSignals.bought + 1 end)

-- anyone can replay it from the menu
button(menu, { Size = UDim2.new(1, 0, 0, 34), Text = "🎓 Tutorial", BackgroundColor3 = Color3.fromRGB(70, 70, 90) }, function()
	closeAll()
	task.spawn(runTutorial)
end)

refreshAll()
task.spawn(function()
	local fresh = loadFromServer()
	showTitle()
	if fresh then playIntro() end
	-- new players get the tutorial (the server remembers who has done it)
	local t0 = os.clock()
	while player:GetAttribute("TutDone") == nil and os.clock() - t0 < 5 do task.wait(0.2) end
	if not player:GetAttribute("TutDone") then task.spawn(runTutorial) end
end)
