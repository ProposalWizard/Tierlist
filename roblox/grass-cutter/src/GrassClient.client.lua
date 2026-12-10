-- GrassClient (LocalScript in StarterPlayer.StarterPlayerScripts)
-- Draws every grass cell on this device (so the server never has to send
-- 17,000 parts), applies cuts as they come in, runs the HUD, the shop,
-- the stadium list, rain/snow, and the moving bits of each ground.

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")

local player = Players.LocalPlayer
local folder = ReplicatedStorage:WaitForChild("GrassCutter")
local Config = require(folder:WaitForChild("Config"))
local Clubs = require(folder:WaitForChild("Clubs"))
local Builder = require(folder:WaitForChild("StadiumBuilder"))
local remotes = folder:WaitForChild("Remotes")
local CutEvent = remotes:WaitForChild("Cut")
local StadiumEvent = remotes:WaitForChild("Stadium")
local AnnounceEvent = remotes:WaitForChild("Announce")
local PickEvent = remotes:WaitForChild("Pick")
local GetState = remotes:WaitForChild("GetState")
local BuyUpgrade = remotes:WaitForChild("Buy")
local S = Config.STUDS_PER_METRE

local function comma(n)
	local s = tostring(math.floor(n))
	local out = s:reverse():gsub("(%d%d%d)", "%1,"):reverse()
	if out:sub(1, 1) == "," then out = out:sub(2) end
	return out
end
local function short(n)
	if n >= 1e12 then return string.format("%.2fT", n / 1e12) end
	if n >= 1e9 then return string.format("%.2fB", n / 1e9) end
	if n >= 1e6 then return string.format("%.2fM", n / 1e6) end
	if n >= 1e4 then return string.format("%.1fK", n / 1e3) end
	return comma(n)
end

---------------------------------------------------------------- sound
local SoundService = game:GetService("SoundService")
local function play(id, speed, volume)
	if not id or id == "" then return end
	local snd = Instance.new("Sound")
	snd.SoundId = id
	snd.PlaybackSpeed = speed or 1
	snd.Volume = volume or 0.4
	snd.Parent = SoundService
	snd:Play()
	game:GetService("Debris"):AddItem(snd, 4)
end
local function jingle()
	for i, sp in ipairs({ 1, 1.26, 1.5, 2 }) do
		task.delay((i - 1) * 0.14, function() play(Config.SOUNDS.complete, sp, 0.5) end)
	end
end

---------------------------------------------------------------- grass
-- "terrain" style: the long grass is Roblox terrain grass, whose swaying 3D
-- blades are the closest thing to real grass Roblox draws. A cut square turns
-- into a short striped tile and its terrain stops growing blades.
local terrain = workspace:FindFirstChildOfClass("Terrain")
local useTerrain = Config.GRASS_STYLE == "terrain" and terrain ~= nil
local grassFolder = nil
local cells = {}    -- blocks style: every square's part. terrain style: cut tiles.
local cutLocal = {}
local markers = {}
local grid, club = nil, nil
local buildVersion = 0
local highlighted = false

-- Long grass: dark, olive and scruffy. Cut grass: bright, clean, two-tone stripes.
local UNCUT = Color3.fromRGB(62, 86, 30)
local STRIPE_LIGHT = Color3.fromRGB(150, 232, 86)
local STRIPE_DARK = Color3.fromRGB(58, 168, 52)
local FLASH = Color3.fromRGB(235, 255, 170)

if useTerrain then
	pcall(function() terrain.Decoration = true end)
	pcall(function() terrain.GrassLength = Config.GRASS_LENGTH end)
	pcall(function()
		terrain:SetMaterialColor(Enum.Material.Grass, UNCUT)
		terrain:SetMaterialColor(Enum.Material.Ground, Color3.fromRGB(70, 140, 50))
	end)
end

-- Mowing stripes run across the pitch, about 5.5 m wide, counted from the goal line.
local function stripeColour(x, idx)
	local band = math.floor((x + grid.L / 2) / (5.5 * S)) % 2
	local c = band == 0 and STRIPE_LIGHT or STRIPE_DARK
	return c:Lerp(Color3.fromRGB(170, 240, 110), ((idx * 7919) % 97) / 97 * 0.05)
end

local function newPart(size, pos, color)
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
	p.Parent = grassFolder
	return p
end

-- A fresh cut flashes bright, pops up and settles into its stripe colour.
local popInfo = TweenInfo.new(0.45, Enum.EasingStyle.Quad, Enum.EasingDirection.Out)
local function pop(p, colour, x, z)
	p.Color = FLASH
	p.Material = Enum.Material.Neon
	p.Size = Vector3.new(p.Size.X, 0.7, p.Size.Z)
	p.Position = Vector3.new(x, 0.35, z)
	TweenService:Create(p, popInfo, { Color = colour, Size = Vector3.new(p.Size.X, 0.2, p.Size.Z), Position = Vector3.new(x, 0.1, z) }):Play()
	task.delay(0.45, function() if p.Parent then p.Material = Enum.Material.Grass end end)
end

local function cutSquare(idx, live)
	local x, z = Builder.cellCenter(grid, idx)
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
	cells, cutLocal, markers, highlighted = {}, {}, {}, false
	club = Clubs.get(clubId)
	grid = Builder.grid(club)
	grassFolder = Instance.new("Folder")
	grassFolder.Name = "LocalGrass"
	grassFolder.Parent = workspace
	if cutStr then
		for i = 1, #cutStr do
			if string.byte(cutStr, i) == 49 then cutLocal[i] = true end
		end
	end
	if useTerrain then
		terrain:Clear()
		-- firm ground, then a raised layer of long grass on top that mowing takes away
		local turf = Config.TURF_HEIGHT or 1.4
		terrain:FillBlock(CFrame.new(0, -2, 0), Vector3.new(2 * grid.gx, 4, 2 * grid.gz), Enum.Material.Ground)
		terrain:FillBlock(CFrame.new(0, turf / 2, 0), Vector3.new(2 * grid.gx, turf, 2 * grid.gz), Enum.Material.Grass)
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
			local h = (Config.TURF_HEIGHT or 1.4) * rng:NextNumber(0.9, 1.05)
			cells[idx] = newPart(Vector3.new(grid.csx * 1.02, h, grid.csz * 1.02), Vector3.new(x, h / 2, z),
				UNCUT:Lerp(Color3.fromRGB(110, 150, 60), rng:NextNumber() * 0.25))
			if cutLocal[idx] then cutSquare(idx) end
			if idx % 700 == 0 then task.wait() end
		end
	end
end

local function applyCut(list)
	if not grid then return end
	for _, idx in ipairs(list) do
		if not cutLocal[idx] then
			cutLocal[idx] = true
			cutSquare(idx, true)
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
			local p = newPart(Vector3.new(0.6, 14, 0.6), Vector3.new(x, 7, z), Color3.fromRGB(255, 60, 200))
			p.Material = Enum.Material.Neon
			markers[idx] = p
		end
	end
end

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

local lastSnip = 0
CutEvent.OnClientEvent:Connect(function(list)
	applyCut(list)
	local char = player.Character
	local hrp = char and char:FindFirstChild("HumanoidRootPart")
	if hrp and grid then
		local sx, sz, n = 0, 0, 0
		for i = 1, #list, 3 do
			local x, z = Builder.cellCenter(grid, list[i])
			if (Vector3.new(x, hrp.Position.Y, z) - hrp.Position).Magnitude < 40 then
				sx, sz, n = sx + x, sz + z, n + 1
			end
		end
		if n > 0 then
			clipPart.Position = Vector3.new(sx / n, 1.2, sz / n)
			clip:Emit(math.min(70, n * 7))
		end
	end
end)

---------------------------------------------------------------- HUD
local gui = Instance.new("ScreenGui")
gui.Name = "GrassHUD"
gui.ResetOnSpawn = false
gui.IgnoreGuiInset = false
gui.Parent = player:WaitForChild("PlayerGui")

local function corner(o, r) local c = Instance.new("UICorner"); c.CornerRadius = UDim.new(0, r or 10); c.Parent = o end
local function stroke(o) local s = Instance.new("UIStroke"); s.Thickness = 2; s.Color = Color3.new(0, 0, 0); s.Transparency = 0.3; s.Parent = o end
local function text(parent, props)
	local t = Instance.new("TextLabel")
	t.BackgroundTransparency = 1
	t.Font = Enum.Font.GothamBold
	t.TextColor3 = Color3.new(1, 1, 1)
	t.TextScaled = true
	for k, v in pairs(props) do t[k] = v end
	t.Parent = parent
	return t
end

-- top bar
local top = Instance.new("Frame")
top.Size = UDim2.new(0.5, 0, 0, 86); top.Position = UDim2.new(0.25, 0, 0, 6)
top.BackgroundColor3 = Color3.fromRGB(15, 20, 30); top.BackgroundTransparency = 0.2
top.Parent = gui
corner(top, 14)
local sizeC = Instance.new("UISizeConstraint"); sizeC.MinSize = Vector2.new(320, 86); sizeC.Parent = top
local title = text(top, { Size = UDim2.new(1, -20, 0, 26), Position = UDim2.new(0, 10, 0, 6), Font = Enum.Font.GothamBlack, Text = "Loading the ground..." })
local sub = text(top, { Size = UDim2.new(1, -20, 0, 16), Position = UDim2.new(0, 10, 0, 32), TextColor3 = Color3.fromRGB(190, 200, 215), Text = "" })
local barBack = Instance.new("Frame")
barBack.Size = UDim2.new(1, -20, 0, 24); barBack.Position = UDim2.new(0, 10, 0, 54)
barBack.BackgroundColor3 = Color3.fromRGB(40, 45, 55); barBack.Parent = top
corner(barBack, 8)
local barFill = Instance.new("Frame")
barFill.Size = UDim2.new(0, 0, 1, 0); barFill.BackgroundColor3 = Color3.fromRGB(90, 200, 70); barFill.Parent = barBack
corner(barFill, 8)
local barText = text(barBack, { Size = UDim2.new(1, -10, 1, -4), Position = UDim2.new(0, 5, 0, 2), ZIndex = 3, Text = "0%" })
stroke(barText)

-- weather chip
local weatherChip = text(gui, { Size = UDim2.new(0, 210, 0, 30), Position = UDim2.new(0.75, 10, 0, 10), BackgroundTransparency = 0.25, BackgroundColor3 = Color3.fromRGB(15, 20, 30), Text = "" })
corner(weatherChip, 10)

-- cash + shop (left)
local shop = Instance.new("Frame")
shop.Size = UDim2.new(0, 240, 0, 316); shop.Position = UDim2.new(0, 10, 0.5, -158)
shop.BackgroundColor3 = Color3.fromRGB(15, 20, 30); shop.BackgroundTransparency = 0.2; shop.Parent = gui
corner(shop, 14)
local cashLabel = text(shop, { Size = UDim2.new(1, -20, 0, 40), Position = UDim2.new(0, 10, 0, 8), Font = Enum.Font.GothamBlack, TextColor3 = Color3.fromRGB(120, 255, 120), Text = "£0" })
local buttons = {}
local order = { "Tool", "Size", "Speed", "Cash" }
local levelAttr = { Size = "SizeLv", Speed = "SpeedLv", Cash = "CashLv", Tool = "Tool" }
for i, key in ipairs(order) do
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(1, -20, 0, 56); b.Position = UDim2.new(0, 10, 0, 54 + (i - 1) * 64)
	b.BackgroundColor3 = Color3.fromRGB(45, 120, 60); b.TextColor3 = Color3.new(1, 1, 1)
	b.Font = Enum.Font.GothamBold; b.TextScaled = true; b.Text = key
	b.Parent = shop
	corner(b, 10)
	local pad = Instance.new("UIPadding"); pad.PaddingLeft = UDim.new(0, 8); pad.PaddingRight = UDim.new(0, 8); pad.PaddingTop = UDim.new(0, 4); pad.PaddingBottom = UDim.new(0, 4); pad.Parent = b
	b.MouseButton1Click:Connect(function()
		local ok, why = BuyUpgrade:InvokeServer(key)
		if not ok then
			local old = b.BackgroundColor3
			b.BackgroundColor3 = Color3.fromRGB(170, 50, 50)
			task.delay(0.25, function() b.BackgroundColor3 = old end)
		end
	end)
	buttons[key] = b
end

local function refreshShop()
	local cash = player:GetAttribute("Cash") or 0
	cashLabel.Text = "£" .. short(cash)
	for _, key in ipairs(order) do
		local lv = player:GetAttribute(levelAttr[key]) or 1
		local u = Config.UPGRADES[key]
		local b = buttons[key]
		if key == "Tool" then
			local nextTool = Config.TOOLS[lv + 1]
			if nextTool then
				b.Text = "🛠 " .. Config.TOOLS[lv].name .. "\nBuy " .. nextTool.name .. " £" .. short(nextTool.cost)
				b.BackgroundColor3 = cash >= nextTool.cost and Color3.fromRGB(200, 120, 20) or Color3.fromRGB(70, 60, 50)
			else
				b.Text = "🛠 " .. Config.TOOLS[lv].name .. "\nBest tool!"
				b.BackgroundColor3 = Color3.fromRGB(80, 80, 90)
			end
		elseif lv >= u.max then
			b.Text = u.name .. "  Lv " .. lv .. "  MAX"
			b.BackgroundColor3 = Color3.fromRGB(80, 80, 90)
		else
			local cost = Config.upgradeCost(key, lv + 1)
			b.Text = u.name .. "  Lv " .. lv .. "\nUpgrade £" .. short(cost)
			b.BackgroundColor3 = cash >= cost and Color3.fromRGB(45, 140, 60) or Color3.fromRGB(60, 70, 80)
		end
	end
end
-- "+£12" pops up beside your cash every time you earn
local lastCash = player:GetAttribute("Cash") or 0
local gain, gainAt = 0, 0
player:GetAttributeChangedSignal("Cash"):Connect(function()
	local now = player:GetAttribute("Cash") or 0
	local d = now - lastCash
	lastCash = now
	if d <= 0 then return end
	gain = gain + d
	play(Config.SOUNDS.cut, 1.7 + math.random() * 0.6, 0.18)
	if os.clock() - gainAt < 0.25 then return end
	gainAt = os.clock()
	local amount = gain
	gain = 0
	local hue = (os.clock() * 0.35) % 1
	local t = text(gui, { Size = UDim2.new(0, 160, 0, 40), Position = UDim2.new(0, 250, 0.5, -110 + math.random(-20, 20)), Font = Enum.Font.GothamBlack, Text = "+£" .. short(amount), TextColor3 = Color3.fromHSV(hue, 0.55, 1) })
	stroke(t)
	TweenService:Create(t, TweenInfo.new(0.9, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { Position = t.Position - UDim2.new(0, -20, 0, 70), TextTransparency = 1 }):Play()
	game:GetService("Debris"):AddItem(t, 1)
end)

for _, a in ipairs({ "Cash", "SizeLv", "SpeedLv", "CashLv", "Tool" }) do
	player:GetAttributeChangedSignal(a):Connect(refreshShop)
end
refreshShop()

-- big centre messages
local banner = text(gui, { Size = UDim2.new(0.5, 0, 0, 70), Position = UDim2.new(0.25, 0, 0.16, 0), Font = Enum.Font.GothamBlack, Text = "", TextTransparency = 1, TextColor3 = Color3.fromRGB(255, 240, 120) })
local bannerStroke = Instance.new("UIStroke"); bannerStroke.Thickness = 3; bannerStroke.Transparency = 1; bannerStroke.Parent = banner
local bannerToken = 0
local function announce(msg, seconds)
	bannerToken = bannerToken + 1
	local my = bannerToken
	banner.Text = msg
	banner.TextTransparency = 0
	bannerStroke.Transparency = 0
	banner.Size = UDim2.new(0.4, 0, 0, 56)
	TweenService:Create(banner, TweenInfo.new(0.35, Enum.EasingStyle.Back), { Size = UDim2.new(0.5, 0, 0, 70) }):Play()
	task.delay(seconds or 4, function()
		if my ~= bannerToken then return end
		TweenService:Create(banner, TweenInfo.new(0.6), { TextTransparency = 1 }):Play()
		TweenService:Create(bannerStroke, TweenInfo.new(0.6), { Transparency = 1 }):Play()
	end)
end

-- stadium list (bottom right)
local listButton = Instance.new("TextButton")
listButton.Size = UDim2.new(0, 160, 0, 46); listButton.Position = UDim2.new(1, -170, 1, -56)
listButton.BackgroundColor3 = Color3.fromRGB(30, 60, 140); listButton.TextColor3 = Color3.new(1, 1, 1)
listButton.Font = Enum.Font.GothamBlack; listButton.TextScaled = true; listButton.Text = "🏟 Stadiums"
listButton.Parent = gui
corner(listButton, 12)

local panel = Instance.new("ScrollingFrame")
panel.Size = UDim2.new(0, 380, 0.7, 0); panel.Position = UDim2.new(1, -390, 0.15, 0)
panel.BackgroundColor3 = Color3.fromRGB(15, 20, 30); panel.BackgroundTransparency = 0.1
panel.Visible = false; panel.ScrollBarThickness = 8
panel.AutomaticCanvasSize = Enum.AutomaticSize.Y; panel.CanvasSize = UDim2.new(0, 0, 0, 0)
panel.Parent = gui
corner(panel, 12)
local layout = Instance.new("UIListLayout"); layout.Padding = UDim.new(0, 4); layout.SortOrder = Enum.SortOrder.LayoutOrder; layout.Parent = panel
local pp = Instance.new("UIPadding"); pp.PaddingLeft = UDim.new(0, 8); pp.PaddingRight = UDim.new(0, 14); pp.PaddingTop = UDim.new(0, 8); pp.Parent = panel
local lastDiv = nil
local orderN = 0
for i = #Clubs.list, 1, -1 do
	local c = Clubs.list[i]
	orderN = orderN + 1
	if c.division ~= lastDiv then
		lastDiv = c.division
		text(panel, { Size = UDim2.new(1, 0, 0, 28), Text = string.upper(c.division), Font = Enum.Font.GothamBlack, TextColor3 = Color3.fromRGB(255, 220, 90), LayoutOrder = orderN })
		orderN = orderN + 1
	end
	local b = Instance.new("TextButton")
	b.Size = UDim2.new(1, 0, 0, 40); b.LayoutOrder = orderN
	b.BackgroundColor3 = Color3.fromHex(c.primary)
	local bright = 0.299 * b.BackgroundColor3.R + 0.587 * b.BackgroundColor3.G + 0.114 * b.BackgroundColor3.B
	b.TextColor3 = bright > 0.55 and Color3.new(0, 0, 0) or Color3.new(1, 1, 1)
	b.Font = Enum.Font.GothamBold; b.TextScaled = true; b.TextXAlignment = Enum.TextXAlignment.Left
	b.Text = "  " .. c.name .. "  ·  " .. c.stadium .. "  ·  " .. comma(c.capacity)
	b.Parent = panel
	corner(b, 8)
	b.MouseButton1Click:Connect(function()
		PickEvent:FireServer(c.id)
		panel.Visible = false
	end)
end
listButton.MouseButton1Click:Connect(function() panel.Visible = not panel.Visible end)

local WEATHER_ICON = { Sunny = "☀️ Sunny", Cloudy = "☁️ Cloudy", Rain = "🌧️ Rain", Storm = "⛈️ Storm", Fog = "🌫️ Fog", Snow = "❄️ Snow", Night = "🌙 Night match", Sunset = "🌇 Sunset" }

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
local function cheer(share)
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

local lastMilestone = 0
local MILESTONES = { 10, 25, 50, 75, 90, 99 }
local MILESTONE_TEXT = { [10] = "10% CUT! KEEP GOING", [25] = "25% CUT! A QUARTER DONE", [50] = "HALF THE PITCH CUT!", [75] = "75%! THE STRIPES ARE COMING", [90] = "90%! NEARLY THERE", [99] = "99%! FIND THE LAST BLADES!" }

local function refreshTop()
	if not club then return end
	local total = workspace:GetAttribute("Total") or 1
	local done = workspace:GetAttribute("Progress") or 0
	local frac = math.clamp(done / math.max(total, 1), 0, 1)
	title.Text = string.upper(club.stadium) .. "  ·  " .. club.name
	local jobs = workspace:GetAttribute("JobsLeft") or 0
	sub.Text = club.division .. "  ·  " .. comma(club.capacity) .. " seats  ·  pitch " .. club.pitch[1] .. " x " .. club.pitch[2] .. " m"
		.. (jobs > 0 and ("  ·  🧰 " .. jobs .. " pitch jobs left (hold E)") or "")
	barFill.Size = UDim2.new(frac, 0, 1, 0)
	local bpc = workspace:GetAttribute("BladesPerCell") or 1
	barText.Text = string.format("%.1f%%", frac * 100) .. "  ·  " .. short(done * bpc) .. " / " .. short(total * bpc) .. " blades (est.)"
	if total - done <= 60 and total - done > 0 then highlightLeft() end
	if done == 0 then lastMilestone = 0 end
	for _, m in ipairs(MILESTONES) do
		if frac * 100 >= m and lastMilestone < m then
			lastMilestone = m
			announce("🔥 " .. MILESTONE_TEXT[m], 2.5)
			play(Config.SOUNDS.job, 1.2, 0.5)
			task.spawn(cheer, 0.8)
		end
	end
	barFill.BackgroundColor3 = Color3.fromHSV((frac * 0.33 + os.clock() * 0.02) % 1, 0.7, 0.95)
	local w = workspace:GetAttribute("Weather") or "Sunny"
	weatherChip.Text = (WEATHER_ICON[w] or w) .. "  ×" .. tostring(workspace:GetAttribute("WeatherMult") or 1) .. " cash"
	-- the big screens in the corners
	local stadium = workspace:FindFirstChild("Stadium")
	if stadium then
		for _, d in ipairs(stadium:GetDescendants()) do
			if d.Name == "ScreenText" and d:IsA("TextLabel") then
				d.Text = string.upper(club.short) .. "\n" .. string.format("%.1f%%", frac * 100) .. " CUT"
			end
		end
	end
end
workspace:GetAttributeChangedSignal("Progress"):Connect(refreshTop)
workspace:GetAttributeChangedSignal("Weather"):Connect(refreshTop)
workspace:GetAttributeChangedSignal("JobsLeft"):Connect(refreshTop)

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

---------------------------------------------------------------- stadium changes and messages
local function intro()
	if not club then return end
	announce("WELCOME TO " .. string.upper(club.stadium) .. "\n" .. club.name .. "  ·  cut every blade!", 5)
end

local function loadFromServer()
	local id, cutStr = GetState:InvokeServer()
	buildGrass(id, cutStr)
	refreshTop()
	task.spawn(buildFans)
end

StadiumEvent.OnClientEvent:Connect(function(id)
	task.spawn(function()
		buildGrass(id, nil)
		refreshTop()
		task.spawn(buildFans)
		intro()
	end)
end)

AnnounceEvent.OnClientEvent:Connect(function(kind, a, b, c)
	if kind == "complete" then
		local msg = "🏆 " .. string.upper(a) .. " DONE!\nEvery blade cut."
		if c then msg = msg .. "\nPROMOTED to the " .. c .. "!" end
		msg = msg .. "\nNext: " .. b
		announce(msg, Config.NEXT_STADIUM_DELAY)
		jingle()
		task.spawn(cheer, 1)
	elseif kind == "weather" then
		announce("Weather: " .. (WEATHER_ICON[a] or a) .. "  ·  ×" .. tostring(workspace:GetAttribute("WeatherMult") or 1) .. " cash", 3)
	elseif kind == "job" then
		announce("🧰 " .. a .. " " .. b .. "!", 2.5)
		play(c == "puddle" and Config.SOUNDS.splash or Config.SOUNDS.job, c == "puddle" and 1 or 1.5, 0.5)
		task.spawn(cheer, 0.35)
	elseif kind == "tool" then
		announce("🛠 NEW TOOL: " .. string.upper(a) .. "!", 3)
		jingle()
	elseif kind == "info" then
		announce(a, 3)
	end
end)

loadFromServer()
intro()
