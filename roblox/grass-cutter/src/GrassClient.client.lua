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

---------------------------------------------------------------- grass
local grassFolder = nil
local cells = {}
local cutLocal = {}
local grid, club = nil, nil
local buildVersion = 0
local highlighted = false

local STRIPE_LIGHT = Color3.fromRGB(98, 178, 62)
local STRIPE_DARK = Color3.fromRGB(70, 148, 44)

local function cutLook(p, x)
	local band = math.floor((x + grid.gx) / (5.5 * S)) % 2
	p.Size = Vector3.new(p.Size.X, 0.25, p.Size.Z)
	p.Position = Vector3.new(p.Position.X, 0.125, p.Position.Z)
	p.Color = band == 0 and STRIPE_LIGHT or STRIPE_DARK
	p.Material = Enum.Material.Grass
end

local function buildGrass(clubId, cutStr)
	buildVersion = buildVersion + 1
	local myVersion = buildVersion
	if grassFolder then grassFolder:Destroy() end
	cells, cutLocal, highlighted = {}, {}, false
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
	local rng = Random.new(#clubId * 7919)
	for idx = 1, grid.total do
		if myVersion ~= buildVersion then return end
		local x, z = Builder.cellCenter(grid, idx)
		local h = rng:NextNumber(1.1, 2.4)
		local p = Instance.new("Part")
		p.Anchored = true
		p.CanCollide = false
		p.CanQuery = false
		p.CanTouch = false
		p.CastShadow = false
		p.TopSurface = Enum.SurfaceType.Smooth
		p.BottomSurface = Enum.SurfaceType.Smooth
		p.Material = Enum.Material.Grass
		p.Size = Vector3.new(grid.csx * 1.02, h, grid.csz * 1.02)
		p.Position = Vector3.new(x, h / 2, z)
		p.Color = Color3.fromHSV(rng:NextNumber(0.22, 0.29), rng:NextNumber(0.55, 0.75), rng:NextNumber(0.42, 0.62))
		if cutLocal[idx] then cutLook(p, x) end
		p.Parent = grassFolder
		cells[idx] = p
		if idx % 700 == 0 then task.wait() end
	end
end

local function applyCut(list)
	if not grid then return end
	for _, idx in ipairs(list) do
		if not cutLocal[idx] then
			cutLocal[idx] = true
			local p = cells[idx]
			if p then
				local x = Builder.cellCenter(grid, idx)
				cutLook(p, x)
			end
		end
	end
end

-- Find-the-last-blades mode: the last few cells glow and stand tall.
local function highlightLeft()
	if highlighted or not grid then return end
	highlighted = true
	for idx, p in pairs(cells) do
		if not cutLocal[idx] then
			p.Material = Enum.Material.Neon
			p.Color = Color3.fromRGB(255, 60, 200)
			p.Size = Vector3.new(p.Size.X, 8, p.Size.Z)
			p.Position = Vector3.new(p.Position.X, 4, p.Position.Z)
		end
	end
end

---------------------------------------------------------------- clippings
local clipPart = Instance.new("Part")
clipPart.Anchored = true; clipPart.CanCollide = false; clipPart.CanQuery = false; clipPart.CanTouch = false
clipPart.Transparency = 1; clipPart.Size = Vector3.new(1, 1, 1); clipPart.Name = "Clippings"
clipPart.Parent = workspace
local clip = Instance.new("ParticleEmitter")
clip.Color = ColorSequence.new(Color3.fromRGB(110, 190, 60), Color3.fromRGB(60, 140, 40))
clip.Size = NumberSequence.new(0.25, 0.1)
clip.Lifetime = NumberRange.new(0.5, 1.1)
clip.Speed = NumberRange.new(8, 16)
clip.SpreadAngle = Vector2.new(60, 60)
clip.Acceleration = Vector3.new(0, -40, 0)
clip.EmissionDirection = Enum.NormalId.Top
clip.Rate = 0
clip.LightEmission = 0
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
			clipPart.Position = Vector3.new(sx / n, 0.6, sz / n)
			clip:Emit(math.min(40, n * 4))
			if Config.SOUNDS.cut ~= "" and os.clock() - lastSnip > 0.25 then
				lastSnip = os.clock()
				local s = Instance.new("Sound")
				s.SoundId = Config.SOUNDS.cut; s.Volume = 0.15; s.PlayOnRemove = false
				s.Parent = clipPart; s:Play()
				game:GetService("Debris"):AddItem(s, 2)
			end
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
shop.Size = UDim2.new(0, 230, 0, 250); shop.Position = UDim2.new(0, 10, 0.5, -125)
shop.BackgroundColor3 = Color3.fromRGB(15, 20, 30); shop.BackgroundTransparency = 0.2; shop.Parent = gui
corner(shop, 14)
local cashLabel = text(shop, { Size = UDim2.new(1, -20, 0, 40), Position = UDim2.new(0, 10, 0, 8), Font = Enum.Font.GothamBlack, TextColor3 = Color3.fromRGB(120, 255, 120), Text = "£0" })
local buttons = {}
local order = { "Size", "Speed", "Cash" }
local levelAttr = { Size = "SizeLv", Speed = "SpeedLv", Cash = "CashLv" }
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
		if lv >= u.max then
			b.Text = u.name .. "  Lv " .. lv .. "  MAX"
			b.BackgroundColor3 = Color3.fromRGB(80, 80, 90)
		else
			local cost = Config.upgradeCost(key, lv + 1)
			b.Text = u.name .. "  Lv " .. lv .. "\nUpgrade £" .. short(cost)
			b.BackgroundColor3 = cash >= cost and Color3.fromRGB(45, 140, 60) or Color3.fromRGB(60, 70, 80)
		end
	end
end
for _, a in ipairs({ "Cash", "SizeLv", "SpeedLv", "CashLv" }) do
	player:GetAttributeChangedSignal(a):Connect(refreshShop)
end
refreshShop()

-- big centre messages
local banner = text(gui, { Size = UDim2.new(0.7, 0, 0, 110), Position = UDim2.new(0.15, 0, 0.3, 0), Font = Enum.Font.GothamBlack, Text = "", TextTransparency = 1, TextColor3 = Color3.fromRGB(255, 240, 120) })
local bannerStroke = Instance.new("UIStroke"); bannerStroke.Thickness = 3; bannerStroke.Transparency = 1; bannerStroke.Parent = banner
local bannerToken = 0
local function announce(msg, seconds)
	bannerToken = bannerToken + 1
	local my = bannerToken
	banner.Text = msg
	banner.TextTransparency = 0
	bannerStroke.Transparency = 0
	banner.Size = UDim2.new(0.5, 0, 0, 80)
	TweenService:Create(banner, TweenInfo.new(0.35, Enum.EasingStyle.Back), { Size = UDim2.new(0.7, 0, 0, 110) }):Play()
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

local function refreshTop()
	if not club then return end
	local total = workspace:GetAttribute("Total") or 1
	local done = workspace:GetAttribute("Progress") or 0
	local frac = math.clamp(done / math.max(total, 1), 0, 1)
	title.Text = string.upper(club.stadium) .. "  ·  " .. club.name
	sub.Text = club.division .. "  ·  " .. comma(club.capacity) .. " seats  ·  pitch " .. club.pitch[1] .. " x " .. club.pitch[2] .. " m"
	barFill.Size = UDim2.new(frac, 0, 1, 0)
	barFill.BackgroundColor3 = Color3.fromHex(club.primary):Lerp(Color3.fromRGB(90, 200, 70), 0.35)
	local bpc = workspace:GetAttribute("BladesPerCell") or 1
	barText.Text = string.format("%.1f%%", frac * 100) .. "  ·  " .. short(done * bpc) .. " / " .. short(total * bpc) .. " blades (est.)"
	if total - done <= 60 and total - done > 0 then highlightLeft() end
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
end

StadiumEvent.OnClientEvent:Connect(function(id)
	task.spawn(function()
		buildGrass(id, nil)
		refreshTop()
		intro()
	end)
end)

AnnounceEvent.OnClientEvent:Connect(function(kind, a, b, c)
	if kind == "complete" then
		local msg = "🏆 " .. string.upper(a) .. " DONE!\nEvery blade cut."
		if c then msg = msg .. "\nPROMOTED to the " .. c .. "!" end
		msg = msg .. "\nNext: " .. b
		announce(msg, Config.NEXT_STADIUM_DELAY)
		if Config.SOUNDS.complete ~= "" then
			local s = Instance.new("Sound"); s.SoundId = Config.SOUNDS.complete; s.Parent = gui; s:Play()
		end
	elseif kind == "weather" then
		announce("Weather: " .. (WEATHER_ICON[a] or a) .. "  ·  ×" .. tostring(workspace:GetAttribute("WeatherMult") or 1) .. " cash", 3)
	elseif kind == "info" then
		announce(a, 3)
	end
end)

loadFromServer()
intro()
