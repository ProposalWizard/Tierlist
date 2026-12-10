-- StadiumBuilder (ModuleScript in ReplicatedStorage.GrassCutter)
-- ONE stadium model, reshaped for every club: pitch size, stands, tiers,
-- seat count, colours, roof, corners, names, banners and landmarks.
-- Builds on the server; moving things (trains, clocks, cranes, planes) carry
-- an "Anim" attribute and are animated smoothly by the client script.

local Config = require(script.Parent.Config)
local S = Config.STUDS_PER_METRE
local M = Enum.Material

local B = {}

---------------------------------------------------------------- helpers
local function hex(h) return Color3.fromHex(h) end
local CONCRETE = Color3.fromRGB(150, 150, 146)
local DARK_CONCRETE = Color3.fromRGB(105, 106, 104)
local BRICK = Color3.fromRGB(142, 74, 56)
local STEEL = Color3.fromRGB(214, 218, 224)
local DARK_STEEL = Color3.fromRGB(58, 63, 71)
local WHITE = Color3.fromRGB(245, 245, 245)
local BLACK = Color3.fromRGB(20, 20, 22)
local WATER = Color3.fromRGB(34, 78, 104)
local TREE = Color3.fromRGB(52, 110, 48)
local GLASS = Color3.fromRGB(120, 170, 200)

local function part(parent, size, cf, color, mat, o)
	o = o or {}
	local p
	if o.wedge then p = Instance.new("WedgePart") else p = Instance.new("Part") end
	if o.shape then p.Shape = o.shape end
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Size = size
	p.CFrame = cf
	p.Color = color or CONCRETE
	p.Material = mat or M.SmoothPlastic
	if o.transparency then p.Transparency = o.transparency end
	if o.reflect then p.Reflectance = o.reflect end
	if o.collide == false then p.CanCollide = false end
	p.CastShadow = o.shadow ~= false
	p.Name = o.name or "Part"
	p.Parent = parent
	return p
end

-- A thin part from point a to point b (cables, trusses, legs).
local function beam(parent, a, b, thick, color, mat)
	local len = (b - a).Magnitude
	local up = Vector3.new(0, 1, 0)
	if len > 0 and math.abs((b - a).Unit.Y) > 0.98 then up = Vector3.new(1, 0, 0) end
	return part(parent, Vector3.new(thick, thick, len), CFrame.lookAt((a + b) / 2, b, up), color, mat or M.Metal, { collide = false })
end

local function label(p, text, color, face, font)
	local g = Instance.new("SurfaceGui")
	g.Face = face or Enum.NormalId.Front
	g.SizingMode = Enum.SurfaceGuiSizingMode.FixedSize
	local w, h = p.Size.X, p.Size.Y
	if g.Face == Enum.NormalId.Top or g.Face == Enum.NormalId.Bottom then h = p.Size.Z end
	local ratio = w / math.max(h, 0.01)
	if ratio >= 10 then
		g.CanvasSize = Vector2.new(math.min(4000, math.floor(80 * ratio)), 80) -- long LED strips keep their letters in shape
	else
		g.CanvasSize = Vector2.new(1000, math.max(40, math.floor(1000 / ratio)))
	end
	g.LightInfluence = 0.3
	local t = Instance.new("TextLabel")
	t.Size = UDim2.fromScale(1, 1)
	t.BackgroundTransparency = 1
	t.Text = text
	t.TextScaled = true
	t.Font = font or Enum.Font.GothamBlack
	t.TextColor3 = color or WHITE
	t.Parent = g
	g.Parent = p
	return t
end

local function anim(p, kind, attrs)
	p:SetAttribute("Anim", kind)
	for k, v in pairs(attrs or {}) do p:SetAttribute(k, v) end
end

local function brightness(c) return 0.299 * c.R + 0.587 * c.G + 0.114 * c.B end
local function contrast(c) if brightness(c) > 0.55 then return BLACK else return WHITE end end
local function has(club, key, side)
	local f = club.features[key]
	if f == nil then return false end
	if side == nil then return true end
	return type(f) == "table" and f[side] == true
end
local function anySide(club, key)
	local f = club.features[key]
	if type(f) ~= "table" then return nil end
	for _, s in ipairs({ "N", "S", "E", "W" }) do if f[s] then return s end end
	return nil
end

---------------------------------------------------------------- grid (shared with server + client)
function B.grid(club)
	local sc = club.scale or 1
	local L = club.pitch[1] * S * sc
	local W = club.pitch[2] * S * sc
	local gx = L / 2 + Config.END_MARGIN_METRES * S * sc
	local gz = W / 2 + Config.SIDE_MARGIN_METRES * S * sc
	local nx, nz, csx, csz
	if Config.GRASS_STYLE == "terrain" then
		-- squares sit exactly on Roblox's 4-stud terrain grid (an even count keeps the edges on it)
		nx = 2 * math.ceil(gx / 4)
		nz = 2 * math.ceil(gz / 4)
		csx, csz = 4, 4
		gx, gz = nx * 2, nz * 2
	else
		local cs = Config.CELL_METRES * S
		nx = math.max(1, math.floor(2 * gx / cs + 0.5))
		nz = math.max(1, math.floor(2 * gz / cs + 0.5))
		csx, csz = 2 * gx / nx, 2 * gz / nz
	end
	local areaM2 = (2 * gx / S) * (2 * gz / S)
	return {
		L = L, W = W, gx = gx, gz = gz, nx = nx, nz = nz, scale = sc,
		csx = csx, csz = csz, total = nx * nz,
		bladesPerCell = math.floor(areaM2 * Config.BLADES_PER_SQ_METRE / (nx * nz)),
	}
end

-- Sections: the pitch is split into a grid of blocks. Clearing every blade
-- in one pays a bonus. Returns the section number (1..n) of a cell.
function B.sections(g)
	local sx = math.clamp(math.floor(g.nx / 14 + 0.5), 2, 8)
	local sz = math.clamp(math.floor(g.nz / 14 + 0.5), 2, 6)
	return sx, sz
end
function B.sectionOf(g, index)
	local sx, sz = B.sections(g)
	local i = index - 1
	local ix = i % g.nx
	local iz = math.floor(i / g.nx)
	return math.floor(iz * sz / g.nz) * sx + math.floor(ix * sx / g.nx) + 1
end

-- Golden turf: a few cells per ground glow gold. Same cells on server and
-- client (seeded by club), so it survives saves.
function B.goldenCells(club, g)
	local seed = 0
	for i = 1, #club.id do seed = seed + string.byte(club.id, i) * (i + 3) end
	local rng = Random.new(seed + 777)
	local n = math.max(4, math.floor(g.total * (Config.GOLDEN_SHARE or 0.004)))
	local set = {}
	for _ = 1, n do set[rng:NextInteger(1, g.total)] = true end
	return set
end

function B.cellCenter(g, index)
	local i = index - 1
	local ix = i % g.nx
	local iz = math.floor(i / g.nx)
	return -g.gx + (ix + 0.5) * g.csx, -g.gz + (iz + 0.5) * g.csz, ix, iz
end

---------------------------------------------------------------- the sides
-- Every stand is built in its own frame: local -Z faces the pitch, +Z is
-- the back, X runs along the stand.
local APRON = 3 * S
local function sideFrames(g)
	local fx, fz = g.gx + APRON, g.gz + APRON
	local function f(cx, cz, dx, dz, len)
		local c = Vector3.new(cx, 0, cz)
		return { cf = CFrame.lookAt(c, c + Vector3.new(dx, 0, dz)), length = len, center = c, out = Vector3.new(-dx, 0, -dz) }
	end
	return {
		W = f(-fx, 0, 1, 0, 2 * g.gz),
		E = f(fx, 0, -1, 0, 2 * g.gz),
		N = f(0, fz, 0, -1, 2 * g.gx),
		S = f(0, -fz, 0, 1, 2 * g.gx),
	}
end
local SIDE_INDEX = { W = 1, E = 2, N = 3, S = 4 }

---------------------------------------------------------------- one stand
local ROW_DEPTH = 0.8 * S
local RAIL = Color3.fromRGB(200, 204, 210)
local function seatColourFor(club)
	if club.seat then return hex(club.seat) end
	local c = hex(club.primary)
	if brightness(c) > 0.8 then return hex(club.secondary) end
	return c
end

-- A glowing LED strip with words on it, facing the pitch.
local function ledRibbon(model, cf, len, h, club, words)
	local p = part(model, Vector3.new(len, h, 0.3), cf, BLACK, M.SmoothPlastic, { name = "LED", collide = false })
	local t = label(p, words, hex(club.primary):Lerp(WHITE, brightness(hex(club.primary)) < 0.2 and 0.6 or 0.1))
	t.Parent.LightInfluence = 0
	t.Parent.Brightness = 1.6
	t.Font = Enum.Font.GothamBlack
	return p
end

local function ribbonWords(club, len)
	local unit = "  " .. string.upper(club.short) .. "  •  " .. string.upper(club.nickname or club.name)
	local n = math.max(1, math.floor(len / (60 * S)))
	return string.rep(unit, n)
end

-- One seat block: the pan you sit on and the back behind it.
local function seatRow(model, cf, x, w, yTop, zc, col, noFans)
	part(model, Vector3.new(w, 0.12 * S, 0.42 * S), cf * CFrame.new(x, yTop + 0.42 * S, zc - 0.06 * S), col, M.SmoothPlastic, { shadow = false, name = noFans and "Part" or "SeatPan" })
	part(model, Vector3.new(w, 0.5 * S, 0.1 * S), cf * CFrame.new(x, yTop + 0.68 * S, zc + 0.2 * S), col:Lerp(BLACK, 0.15), M.SmoothPlastic)
end

-- Returns depth (studs behind the front) and roof height of the stand.
local function buildStand(model, club, side, fr, seats)
	local cf, len = fr.cf, fr.length
	local name = club.stands[SIDE_INDEX[side]] or "Stand"
	local terrace = has(club, "terrace", side)
	local kop = has(club, "kop", side)
	local oldRoof = has(club, "oldroof", side) or club.roof == "old"
	local seatCol = seatColourFor(club)
	local altCol = hex(club.secondary)
	if brightness(altCol) > 0.85 and brightness(seatCol) > 0.85 then altCol = hex(club.primary) end
	local primary = hex(club.primary)

	local lenM = len / S
	local perRow = math.max(10, math.floor(lenM / 0.47 * 0.9))
	local rows = math.floor(seats / perRow + 0.5)
	rows = math.max(4, math.min(Config.MAX_ROWS or 140, rows))

	local tiers
	if kop or rows <= 30 then tiers = { rows }
	elseif rows <= 58 then tiers = { math.ceil(rows * 0.55), rows - math.ceil(rows * 0.55) }
	else
		local a = math.ceil(rows * 0.4); local b2 = math.ceil(rows * 0.35)
		tiers = { a, b2, rows - a - b2 }
	end

	local aisles = math.max(2, math.floor(lenM / 18))
	local segLen = len / aisles
	local aisleGap = 1.3 * S

	local z = 0
	local yBase = 1.1 * S
	local top = yBase
	for t, n in ipairs(tiers) do
		local rise = (kop and 0.46 or (t == 1 and 0.36 or 0.5)) * S
		if terrace then rise = 0.3 * S end
		local tierZ, tierY = z, yBase
		-- tunnels up into the seats (vomitories) on the lower tier
		local vomRow = (t == 1 and n >= 14) and math.floor(n * 0.4) or -100
		for r = 0, n - 1 do
			local yTop = yBase + (r + 1) * rise
			local zc = z + r * ROW_DEPTH + ROW_DEPTH / 2
			if t == 1 then
				part(model, Vector3.new(len, yTop, ROW_DEPTH), cf * CFrame.new(0, yTop / 2, zc), r == 0 and DARK_CONCRETE or CONCRETE, M.Concrete)
			else
				part(model, Vector3.new(len, rise * 2, ROW_DEPTH), cf * CFrame.new(0, yTop - rise, zc), CONCRETE, M.Concrete)
			end
			if terrace then
				if r % 5 == 2 then
					for a = 0, aisles - 1 do
						local x = -len / 2 + (a + 0.5) * segLen
						part(model, Vector3.new(segLen * 0.6, 0.25, 0.25), cf * CFrame.new(x, yTop + 3, zc), DARK_STEEL, M.Metal, { collide = false })
						part(model, Vector3.new(0.25, 3, 0.25), cf * CFrame.new(x - segLen * 0.28, yTop + 1.5, zc), DARK_STEEL, M.Metal, { collide = false })
						part(model, Vector3.new(0.25, 3, 0.25), cf * CFrame.new(x + segLen * 0.28, yTop + 1.5, zc), DARK_STEEL, M.Metal, { collide = false })
					end
				end
			else
				local col = seatCol
				if r % 9 == 8 then col = altCol end
				for a = 0, aisles - 1 do
					local x = -len / 2 + (a + 0.5) * segLen
					local inVom = (a % 2 == 1) and r >= vomRow and r < vomRow + 4
					if inVom then
						local w = (segLen - aisleGap) / 2 - 1.6 * S
						if w > 1 then
							seatRow(model, cf, x - (segLen - aisleGap) / 4 - 0.8 * S, w, yTop, zc, col)
							seatRow(model, cf, x + (segLen - aisleGap) / 4 + 0.8 * S, w, yTop, zc, col)
						end
					else
						seatRow(model, cf, x, segLen - aisleGap, yTop, zc, col)
					end
				end
			end
			top = yTop
		end
		-- vomitory mouths: a dark opening with white rails each side
		if vomRow > 0 then
			for a = 1, aisles - 1, 2 do
				local x = -len / 2 + (a + 0.5) * segLen
				local zc = z + (vomRow + 2) * ROW_DEPTH
				local y = yBase + (vomRow + 2.5) * rise + 0.3
				local tilt = CFrame.Angles(-math.atan(rise / ROW_DEPTH), 0, 0)
				part(model, Vector3.new(3.2 * S, 0.3, 4.3 * ROW_DEPTH), cf * CFrame.new(x, y, zc) * tilt, BLACK, M.SmoothPlastic, { collide = false })
				for _, s in ipairs({ -1, 1 }) do
					part(model, Vector3.new(0.15 * S, 1 * S, 4.3 * ROW_DEPTH), cf * CFrame.new(x + s * 1.65 * S, y + 0.5 * S, zc) * tilt, WHITE, M.Metal, { collide = false })
				end
			end
		end
		-- handrails up every aisle
		for a = 1, aisles - 1 do
			local x = -len / 2 + a * segLen
			beam(model, cf * Vector3.new(x, tierY + rise + 1 * S, tierZ + ROW_DEPTH * 0.5), cf * Vector3.new(x, top + 1 * S, z + (n - 0.5) * ROW_DEPTH), 0.12 * S, RAIL)
		end
		z = z + n * ROW_DEPTH
		if t < #tiers then
			-- concourse, an LED ribbon on its front, glass-fronted boxes above
			local boxH = 3.2 * S
			part(model, Vector3.new(len, boxH, 2.5 * S), cf * CFrame.new(0, top + boxH / 2, z + 1.25 * S), DARK_STEEL, M.Metal)
			ledRibbon(model, cf * CFrame.new(0, top + 0.6 * S, z - 0.2), len, 1.1 * S, club, ribbonWords(club, len))
			part(model, Vector3.new(len - 2, boxH * 0.45, 0.3), cf * CFrame.new(0, top + boxH * 0.62, z - 0.05), GLASS, M.Glass, { transparency = 0.25, reflect = 0.3 })
			yBase = top + boxH
			z = z + 2.5 * S - 3 * S -- the next tier hangs over the one below
		end
	end
	local depth = math.max(z, ROW_DEPTH * 4)

	-- the LED strip along the very front of the stand
	if not terrace then
		ledRibbon(model, cf * CFrame.new(0, 0.55 * S, -0.2), len, 0.8 * S, club, ribbonWords(club, len))
	end

	-- the outside: wall, cladding fins, a glass band, stair towers
	local wallH = top + 3 * S
	local backCol = primary
	local backMat = M.Metal
	local brick = oldRoof or has(club, "gable", side)
	if brick then backCol = BRICK; backMat = M.Brick end
	if brightness(backCol) > 0.8 then backCol = DARK_STEEL end
	local back = part(model, Vector3.new(len, wallH, 1 * S), cf * CFrame.new(0, wallH / 2, depth + 0.5 * S), backCol, backMat)
	label(back, string.upper(name), contrast(backCol), Enum.NormalId.Back)
	if not brick then
		local fins = math.max(4, math.floor(lenM / 7))
		local finCol = hex(club.secondary)
		if brightness(finCol) > 0.85 then finCol = STEEL end
		for i = 0, fins do
			part(model, Vector3.new(0.5 * S, wallH, 1 * S), cf * CFrame.new(-len / 2 + i * len / fins, wallH / 2, depth + 1.3 * S), finCol, M.Metal)
		end
		part(model, Vector3.new(len, 2.4 * S, 0.3), cf * CFrame.new(0, wallH - 2 * S, depth + 1.1 * S), GLASS, M.Glass, { reflect = 0.35 })
	end
	if lenM > 50 then
		for _, s in ipairs({ -1, 1 }) do
			local tx = s * (len / 2 - 3 * S)
			part(model, Vector3.new(5 * S, wallH + 1 * S, 5 * S), cf * CFrame.new(tx, (wallH + 1 * S) / 2, depth + 3.5 * S), brick and BRICK or GLASS, brick and M.Brick or M.Glass, { reflect = 0.2 })
		end
	end

	-- tunnel on the main stand
	if side == "N" then
		part(model, Vector3.new(4 * S, 2.6 * S, 1.5 * S), cf * CFrame.new(0, 1.3 * S, 0.3 * S), BLACK, M.SmoothPlastic, { name = "Tunnel" })
		part(model, Vector3.new(5 * S, 0.4 * S, 2 * S), cf * CFrame.new(0, 2.8 * S, -0.3 * S), primary, M.SmoothPlastic)
	end

	-- roof
	local roofType = club.roof
	if terrace and roofType ~= "none" then roofType = "old" end
	local roofY = wallH + 2 * S
	if roofType ~= "none" then
		local front = -1.5 * S
		local clear = 4 * S -- clear panels along the front edge, like most modern roofs
		local d = depth + 1 * S - front - clear
		local roofCol = STEEL
		local roofMat = M.Metal
		local tr = 0
		if roofType == "glass" then roofMat = M.Glass; tr = 0.45; roofCol = Color3.fromRGB(200, 215, 225) end
		if roofType == "old" then roofCol = Color3.fromRGB(120, 125, 130); roofMat = M.CorrodedMetal end
		part(model, Vector3.new(len, 0.6 * S, d), cf * CFrame.new(0, roofY, front + clear + d / 2), roofCol, roofMat, { transparency = tr })
		if roofType ~= "old" then
			part(model, Vector3.new(len, 0.2 * S, clear), cf * CFrame.new(0, roofY - 0.1 * S, front + clear / 2), Color3.fromRGB(220, 235, 245), M.Glass, { transparency = 0.6, collide = false })
		end
		-- trusses under the roof
		local nT = math.max(3, math.floor(lenM / 12))
		for i = 0, nT do
			local x = -len / 2 + i * len / nT
			beam(model, cf * Vector3.new(x, wallH, depth), cf * Vector3.new(x, roofY - 0.4 * S, front + 1 * S), 0.35 * S, roofType == "old" and DARK_STEEL or WHITE)
		end
		local fascia = part(model, Vector3.new(len, 2 * S, 0.5 * S), cf * CFrame.new(0, roofY - 0.4 * S, front), primary, M.SmoothPlastic, { name = "Fascia" })
		label(fascia, string.upper(name), contrast(primary))
		-- floodlights along the roof edge: a glowing strip and real lights for night games
		part(model, Vector3.new(len * 0.9, 0.4 * S, 0.4 * S), cf * CFrame.new(0, roofY - 1.7 * S, front + 0.3 * S), Color3.fromRGB(255, 250, 230), M.Neon, { collide = false, name = "Floodlight" })
		local nL = math.max(2, math.floor(lenM / 22))
		for i = 1, nL do
			local x = -len / 2 + (i - 0.5) * len / nL
			local lamp = part(model, Vector3.new(1.5 * S, 0.6 * S, 0.6 * S), cf * CFrame.new(x, roofY - 2.2 * S, front + 0.3 * S) * CFrame.Angles(math.rad(-50), 0, 0), Color3.fromRGB(255, 252, 240), M.Neon, { collide = false })
			local sl = Instance.new("SpotLight")
			sl.Face = Enum.NormalId.Front; sl.Angle = 75; sl.Range = 60; sl.Brightness = 4
			sl.Color = Color3.fromRGB(255, 250, 235); sl.Shadows = false; sl.Enabled = false
			sl.Name = "NightLight"; sl.Parent = lamp
		end
		if oldRoof then
			local n = math.max(2, math.floor(lenM / 14))
			for i = 0, n do
				local x = -len / 2 + i * len / n
				part(model, Vector3.new(0.5 * S, roofY, 0.5 * S), cf * CFrame.new(x, roofY / 2, ROW_DEPTH * 3), STEEL, M.Metal)
			end
		end
		if roofType == "arch" then
			local n = 14
			local h = 9 * S
			local prev
			for i = 0, n do
				local u = i / n
				local x = -len / 2 + u * len
				local y = roofY + 1 * S + math.sin(u * math.pi) * h
				local p = cf * Vector3.new(x, y, front + d * 0.35)
				if prev then beam(model, prev, p, 1.2 * S, WHITE, M.Metal) end
				prev = p
			end
			beam(model, cf * Vector3.new(-len / 2, 0, front + d * 0.35), cf * Vector3.new(-len / 2, roofY + 1 * S, front + d * 0.35), 1.2 * S, WHITE)
			beam(model, cf * Vector3.new(len / 2, 0, front + d * 0.35), cf * Vector3.new(len / 2, roofY + 1 * S, front + d * 0.35), 1.2 * S, WHITE)
		end
	end

	-- brick gable (Holte End, Hillsborough, Johnny Haynes Stand...)
	if has(club, "gable", side) then
		local gw = math.min(len * 0.35, 40 * S)
		local gh = 7 * S
		local gcf = cf * CFrame.new(0, wallH + gh / 2, depth + 1.05 * S)
		part(model, Vector3.new(1 * S, gh, gw / 2), gcf * CFrame.new(-gw / 4, 0, 0) * CFrame.Angles(0, math.rad(90), 0), BRICK, M.Brick, { wedge = true })
		part(model, Vector3.new(1 * S, gh, gw / 2), gcf * CFrame.new(gw / 4, 0, 0) * CFrame.Angles(0, math.rad(-90), 0), BRICK, M.Brick, { wedge = true })
		local plaque = part(model, Vector3.new(gw * 0.5, 2.2 * S, 0.3 * S), cf * CFrame.new(0, wallH - 1.5 * S, depth + 1.1 * S), hex(club.primary), M.SmoothPlastic)
		label(plaque, string.upper(club.name), contrast(hex(club.primary)), Enum.NormalId.Back)
	end

	-- working clock (Clock End, Hillsborough, the Munich clock...)
	if has(club, "clock", side) then
		local r = 2.2 * S
		local c = cf * Vector3.new(len * 0.3, roofY + r + 0.6 * S, -1.5 * S)
		local facing = (cf.LookVector)
		local face = part(model, Vector3.new(0.4 * S, r * 2, r * 2), CFrame.lookAt(c, c + facing) * CFrame.Angles(0, math.rad(90), 0), WHITE, M.SmoothPlastic, { shape = Enum.PartType.Cylinder, name = "ClockFace" })
		part(model, Vector3.new(0.3 * S, r * 2.25, r * 2.25), face.CFrame * CFrame.new(-0.2 * S, 0, 0), primary, M.Metal, { shape = Enum.PartType.Cylinder })
		local hands = { { "hour", r * 0.55, 0.35 * S }, { "minute", r * 0.85, 0.22 * S } }
		for _, hd in ipairs(hands) do
			local hc = c + facing * (0.3 * S) + Vector3.new(0, hd[2] / 2, 0)
			local hp = part(model, Vector3.new(hd[3], hd[2], 0.1 * S), CFrame.lookAt(hc, hc + facing), BLACK, M.SmoothPlastic, { collide = false, name = "ClockHand" })
			anim(hp, "clock", { Hand = hd[1], Pivot = c + facing * (0.3 * S), Axis = facing })
		end
	end

	-- half-built stand (Sixfields, the new Kop at Wrexham)
	if has(club, "unfinished", side) then
		for i = 0, 6 do
			local x = -len / 2 + i * len / 6
			part(model, Vector3.new(1 * S, 18 * S, 1 * S), cf * CFrame.new(x, 9 * S, depth + 6 * S), DARK_CONCRETE, M.Concrete)
		end
		part(model, Vector3.new(len, 1 * S, 1 * S), cf * CFrame.new(0, 18 * S, depth + 6 * S), DARK_CONCRETE, M.Concrete)
	end

	return depth, roofY
end

---------------------------------------------------------------- corners (bowl / box)
local function buildCorner(model, club, cx, cz, rows)
	local sx = cx > 0 and 1 or -1
	local sz = cz > 0 and 1 or -1
	local c = Vector3.new(cx - sx * APRON * 0.5, 0, cz - sz * APRON * 0.5)
	local cf = CFrame.lookAt(c, c + Vector3.new(-sx, 0, -sz))
	local frontLen = APRON * 1.6
	local seatCol = seatColourFor(club)
	local rise = 0.36 * S
	local yBase = 1.0 * S
	local top = yBase
	for r = 0, rows - 1 do
		local zc = r * ROW_DEPTH + ROW_DEPTH / 2
		local l = frontLen + 2 * zc
		local yTop = yBase + (r + 1) * rise
		part(model, Vector3.new(l, yTop, ROW_DEPTH), cf * CFrame.new(0, yTop / 2, zc), CONCRETE, M.Concrete)
		if club.shape == "bowl" or r % 2 == 0 then
			seatRow(model, cf, 0, l * 0.8, yTop, zc, seatCol)
		end
		top = yTop
	end
	if club.roof ~= "none" then
		local d = rows * ROW_DEPTH + 1.5 * S
		local l = frontLen + 2 * d
		part(model, Vector3.new(l, 0.6 * S, d), cf * CFrame.new(0, top + 5 * S, d / 2 - 1.5 * S), STEEL, club.roof == "glass" and M.Glass or M.Metal, { transparency = club.roof == "glass" and 0.45 or 0 })
	end
	return c, cf
end

---------------------------------------------------------------- pitch, lines, goals
local function buildPitch(model, club, g)
	local S = S * (g.scale or 1) -- the markings and goals grow with the ground
	-- the ground the stadium stands on, and the surround between grass and stands.
	-- The long grass itself is drawn by each player's own client (GrassClient).
	if Config.GRASS_STYLE ~= "terrain" then
		part(model, Vector3.new(2 * g.gx, 2, 2 * g.gz), CFrame.new(0, -1, 0), Color3.fromRGB(70, 92, 40), M.Grass, { name = "PitchBase" })
	end
	local ax, az = g.gx + APRON + 1, g.gz + APRON + 1
	local apron = Color3.fromRGB(44, 86, 50)
	part(model, Vector3.new(2 * ax, 1, az - g.gz), CFrame.new(0, -0.48, (g.gz + az) / 2), apron, M.Fabric, { name = "Apron" })
	part(model, Vector3.new(2 * ax, 1, az - g.gz), CFrame.new(0, -0.48, -(g.gz + az) / 2), apron, M.Fabric, { name = "Apron" })
	part(model, Vector3.new(ax - g.gx, 1, 2 * g.gz), CFrame.new((g.gx + ax) / 2, -0.48, 0), apron, M.Fabric, { name = "Apron" })
	part(model, Vector3.new(ax - g.gx, 1, 2 * g.gz), CFrame.new(-(g.gx + ax) / 2, -0.48, 0), apron, M.Fabric, { name = "Apron" })
	part(model, Vector3.new(4000, 2, 4000), CFrame.new(0, -1.06, 0), Color3.fromRGB(88, 120, 62), M.Grass, { name = "Ground" })

	local y = 0.26
	local lw = 0.12 * S
	local L, W = g.L, g.W
	local function line(x1, z1, x2, z2)
		local a, b = Vector3.new(x1, y, z1), Vector3.new(x2, y, z2)
		local len = (b - a).Magnitude
		part(model, Vector3.new(lw, 0.06, len + lw), CFrame.lookAt((a + b) / 2, b), WHITE, M.SmoothPlastic, { collide = false, shadow = false, name = "Line" })
	end
	local function arc(cx, cz, r, a0, a1, n)
		local prevx, prevz
		for i = 0, n do
			local a = a0 + (a1 - a0) * i / n
			local x, z = cx + math.cos(a) * r, cz + math.sin(a) * r
			if prevx then line(prevx, prevz, x, z) end
			prevx, prevz = x, z
		end
	end
	local hl, hw = L / 2, W / 2
	line(-hl, -hw, hl, -hw); line(-hl, hw, hl, hw)
	line(-hl, -hw, -hl, hw); line(hl, -hw, hl, hw)
	line(0, -hw, 0, hw)
	arc(0, 0, 9.15 * S, 0, math.pi * 2, 36)
	part(model, Vector3.new(0.4 * S, 0.06, 0.4 * S), CFrame.new(0, y, 0), WHITE, M.SmoothPlastic, { collide = false, name = "Spot" })
	for _, s in ipairs({ -1, 1 }) do
		local gl = s * hl
		local pa, ga = 16.5 * S, 5.5 * S
		local pw, gw = 20.16 * S, 9.16 * S
		line(gl, -pw, gl - s * pa, -pw); line(gl, pw, gl - s * pa, pw); line(gl - s * pa, -pw, gl - s * pa, pw)
		line(gl, -gw, gl - s * ga, -gw); line(gl, gw, gl - s * ga, gw); line(gl - s * ga, -gw, gl - s * ga, gw)
		local spot = gl - s * 11 * S
		part(model, Vector3.new(0.3 * S, 0.06, 0.3 * S), CFrame.new(spot, y, 0), WHITE, M.SmoothPlastic, { collide = false, name = "Spot" })
		local da = math.acos((pa - 11 * S) / (9.15 * S))
		if s == 1 then arc(spot, 0, 9.15 * S, math.pi - da, math.pi + da, 10) else arc(spot, 0, 9.15 * S, -da, da, 10) end
		-- goal
		local gwid, gh, post = 7.32 * S, 2.44 * S, 0.12 * S
		for _, pz in ipairs({ -gwid / 2, gwid / 2 }) do
			part(model, Vector3.new(post, gh, post), CFrame.new(gl, gh / 2 + 0.25, pz), WHITE, M.SmoothPlastic, { name = "Post" })
		end
		local bar = part(model, Vector3.new(post, post, gwid + post), CFrame.new(gl, gh + 0.25, 0), WHITE, M.SmoothPlastic, { name = "Bar" })
		bar:SetAttribute("End", s)
		local depth = 2 * S
		part(model, Vector3.new(0.1, gh, gwid), CFrame.new(gl + s * depth, gh / 2 + 0.25, 0), WHITE, M.Fabric, { transparency = 0.6, collide = false, name = "Net" }):SetAttribute("End", s)
		part(model, Vector3.new(depth, 0.1, gwid), CFrame.new(gl + s * depth / 2, gh + 0.25, 0), WHITE, M.Fabric, { transparency = 0.6, collide = false, name = "Net" }):SetAttribute("End", s)
		for _, pz in ipairs({ -gwid / 2, gwid / 2 }) do
			part(model, Vector3.new(depth, gh, 0.1), CFrame.new(gl + s * depth / 2, gh / 2 + 0.25, pz), WHITE, M.Fabric, { transparency = 0.6, collide = false, name = "Net" })
			beam(model, Vector3.new(gl, gh + 0.25, pz), Vector3.new(gl + s * depth, 0.25, pz), 0.08 * S, WHITE, M.SmoothPlastic)
			part(model, Vector3.new(depth, 0.06 * S, 0.06 * S), CFrame.new(gl + s * depth / 2, 0.3, pz), WHITE, M.SmoothPlastic, { collide = false })
		end
		-- corner flags and arcs
		for _, sz in ipairs({ -1, 1 }) do
			local fx, fz = gl, sz * hw
			part(model, Vector3.new(0.15, 1.5 * S, 0.15), CFrame.new(fx, 0.75 * S + 0.25, fz), WHITE, M.SmoothPlastic, { collide = false, name = "FlagPole" })
			part(model, Vector3.new(0.05, 0.35 * S, 0.45 * S), CFrame.new(fx, 1.35 * S + 0.25, fz + 0.25 * S * -sz), hex(club.primary), M.Fabric, { collide = false, name = "Flag" })
			local a0 = math.atan2(-sz, -s)
			arc(fx, fz, 1 * S, a0 - math.pi / 4, a0 + math.pi / 4, 4)
		end
	end
end

---------------------------------------------------------------- boards, dugouts, spawn
local function buildTouchline(model, club, g)
	local texts = { string.upper(club.short), club.nickname and string.upper(club.nickname) or "", "CUT EVERY BLADE" }
	for _, b in ipairs(club.banners) do table.insert(texts, b) end
	local primary, secondary = hex(club.primary), hex(club.secondary)
	local h = 0.9 * S
	local k = 0
	local function boards(x1, z1, x2, z2, facing)
		local a, b = Vector3.new(x1, h / 2, z1), Vector3.new(x2, h / 2, z2)
		local total = (b - a).Magnitude
		local n = math.max(1, math.floor(total / (22 * S)))
		for i = 0, n - 1 do
			local p = a:Lerp(b, (i + 0.5) / n)
			k = k + 1
			local col = (k % 2 == 0) and primary or secondary
			local bd = part(model, Vector3.new(total / n - 0.5, h, 0.3), CFrame.lookAt(p, p + facing), col, M.SmoothPlastic, { name = "Board" })
			local t = label(bd, texts[(k % #texts) + 1], contrast(col))
			t.Parent.LightInfluence = 0
			t.Parent.Brightness = 1.4
			-- the board's frame and stand
			part(model, Vector3.new(total / n - 0.5, 0.2, 0.6), CFrame.lookAt(p, p + facing) * CFrame.new(0, -h / 2 + 0.1, 0.3), DARK_STEEL, M.Metal)
		end
	end
	local bx, bz = g.gx + 1 * S, g.gz + 1 * S
	boards(-g.gx + 2 * S, bz, -5 * S, bz, Vector3.new(0, 0, -1)) -- gap for the tunnel
	boards(5 * S, bz, g.gx - 2 * S, bz, Vector3.new(0, 0, -1))
	boards(-g.gx + 2 * S, -bz, g.gx - 2 * S, -bz, Vector3.new(0, 0, 1))
	boards(bx, -g.gz + 2 * S, bx, g.gz - 2 * S, Vector3.new(-1, 0, 0))
	boards(-bx, -g.gz + 2 * S, -bx, g.gz - 2 * S, Vector3.new(1, 0, 0))

	-- dugouts on the main (north) side
	for _, s in ipairs({ -1, 1 }) do
		local c = Vector3.new(s * 12 * S, 0, g.gz + 2 * S)
		local cf = CFrame.lookAt(c, c + Vector3.new(0, 0, -1))
		part(model, Vector3.new(7 * S, 0.2 * S, 1.6 * S), cf * CFrame.new(0, 2.2 * S, 0.2 * S), GLASS, M.Glass, { transparency = 0.4 })
		part(model, Vector3.new(7 * S, 2.2 * S, 0.2 * S), cf * CFrame.new(0, 1.1 * S, 1 * S), GLASS, M.Glass, { transparency = 0.4 })
		seatRow(model, cf, 0, 6.6 * S, 0, 0.55 * S, hex(club.primary), true)
		seatRow(model, cf, 0, 6.6 * S, 0.4 * S, 0.9 * S, hex(club.primary), true)
		part(model, Vector3.new(7.2 * S, 2.4 * S, 0.15 * S), cf * CFrame.new(-3.6 * S, 1.2 * S, 0.3 * S) * CFrame.Angles(0, math.rad(90), 0), GLASS, M.Glass, { transparency = 0.4 })
		part(model, Vector3.new(7.2 * S, 2.4 * S, 0.15 * S), cf * CFrame.new(3.6 * S, 1.2 * S, 0.3 * S) * CFrame.Angles(0, math.rad(90), 0), GLASS, M.Glass, { transparency = 0.4 })
	end
end

---------------------------------------------------------------- landmarks
local L = {}

local function tree(model, pos, s)
	s = s or 1
	part(model, Vector3.new(1.2 * S * s, 5 * S * s, 1.2 * S * s), CFrame.new(pos + Vector3.new(0, 2.5 * S * s, 0)), Color3.fromRGB(92, 64, 40), M.Wood)
	part(model, Vector3.new(7 * S * s, 7 * S * s, 7 * S * s), CFrame.new(pos + Vector3.new(0, 7 * S * s, 0)), TREE, M.Grass, { shape = Enum.PartType.Ball, collide = false })
	part(model, Vector3.new(5 * S * s, 5 * S * s, 5 * S * s), CFrame.new(pos + Vector3.new(1.5 * S * s, 9.5 * S * s, 0.5 * S * s)), TREE:Lerp(Color3.new(0.2, 0.5, 0.2), 0.3), M.Grass, { shape = Enum.PartType.Ball, collide = false })
end

function L.trees(m, ctx)
	local rng = Random.new(ctx.seed + 7)
	for i = 1, 34 do
		local a = (i / 34) * math.pi * 2 + rng:NextNumber(-0.05, 0.05)
		local r = ctx.radius + rng:NextNumber(25, 90)
		tree(m, Vector3.new(math.cos(a) * r * 1.15, 0, math.sin(a) * r * 0.9), rng:NextNumber(0.8, 1.4))
	end
end

function L.hills(m, ctx)
	local rng = Random.new(ctx.seed + 11)
	for i = 1, 9 do
		local a = rng:NextNumber(0, math.pi * 2)
		local r = ctx.radius + rng:NextNumber(500, 900)
		local size = rng:NextNumber(500, 950)
		part(m, Vector3.new(size * 1.6, size, size * 1.6), CFrame.new(math.cos(a) * r, -size * 0.28, math.sin(a) * r),
			Color3.fromRGB(78, 118, 58):Lerp(Color3.fromRGB(120, 130, 80), rng:NextNumber()), M.Grass, { shape = Enum.PartType.Ball, collide = false, shadow = false })
	end
end

function L.skyline(m, ctx)
	local rng = Random.new(ctx.seed + 13)
	local dir = ctx.away("N")
	for i = 1, 22 do
		local along = rng:NextNumber(-600, 600)
		local dist = ctx.radius + rng:NextNumber(380, 700)
		local h = rng:NextNumber(60, 330)
		local w = rng:NextNumber(30, 70)
		local side = Vector3.new(-dir.Z, 0, dir.X)
		local p = dir * dist + side * along
		local col = Color3.fromRGB(110, 125, 140):Lerp(Color3.fromRGB(200, 205, 210), rng:NextNumber())
		part(m, Vector3.new(w, h, w), CFrame.new(p + Vector3.new(0, h / 2, 0)), col, rng:NextNumber() > 0.5 and M.Glass or M.Concrete, { collide = false, shadow = false, reflect = 0.1 })
	end
end

function L.pylons(m, ctx)
	for _, sx in ipairs({ -1, 1 }) do
		for _, sz in ipairs({ -1, 1 }) do
			local base = Vector3.new(sx * (ctx.g.gx + ctx.depth + 8 * S), 0, sz * (ctx.g.gz + ctx.depth + 8 * S))
			local h = 42 * S
			part(m, Vector3.new(2 * S, h, 2 * S), CFrame.new(base + Vector3.new(0, h / 2, 0)), DARK_STEEL, M.DiamondPlate)
			local head = base + Vector3.new(0, h + 3 * S, 0)
			local hp = part(m, Vector3.new(10 * S, 7 * S, 1 * S), CFrame.lookAt(head, Vector3.new(0, 0, 0)), DARK_STEEL, M.Metal)
			part(m, Vector3.new(9 * S, 6 * S, 0.3 * S), hp.CFrame * CFrame.new(0, 0, -0.6 * S), Color3.fromRGB(255, 250, 225), M.Neon, { collide = false, name = "Floodlight" })
		end
	end
end

function L.screens(m, ctx)
	for _, c in ipairs({ { 1, 1 }, { -1, -1 } }) do
		local p = Vector3.new(c[1] * (ctx.g.gx + APRON + 4 * S), 0, c[2] * (ctx.g.gz + APRON + 4 * S))
		local h = math.max(ctx.roofY, 20 * S) * 0.7
		part(m, Vector3.new(1 * S, h, 1 * S), CFrame.new(p + Vector3.new(0, h / 2, 0)), DARK_STEEL, M.Metal)
		local sc = part(m, Vector3.new(16 * S, 7 * S, 0.6 * S), CFrame.lookAt(p + Vector3.new(0, h + 3.5 * S, 0), Vector3.new(0, h, 0)), BLACK, M.SmoothPlastic, { name = "Screen" })
		local t = label(sc, string.upper(ctx.club.short), Color3.fromRGB(255, 230, 120), Enum.NormalId.Front, Enum.Font.Arcade)
		t.Name = "ScreenText"
		sc:SetAttribute("Screen", true)
	end
end

local function water(m, ctx, side, kind)
	local dir = ctx.away(side)
	local alongLen = (side == "N" or side == "S") and 2 * ctx.g.gx or 2 * ctx.g.gz
	local width, gap, len = 70 * S, 25 * S, alongLen + 600
	if kind == "sea" then width, gap, len = 2400, 40 * S, 4000 end
	if kind == "dock" then width, gap, len = 55 * S, 12 * S, alongLen + 200 end
	if kind == "lake" then width, gap, len = 120 * S, 30 * S, 120 * S end
	local dist = ctx.edge(side) + ctx.depth + gap + width / 2
	local c = dir * dist + Vector3.new(0, 0.1, 0)
	local cf = CFrame.lookAt(c, c + dir)
	local w = part(m, Vector3.new(len, 0.4, width), cf, WATER, M.Glass, { transparency = 0.1, reflect = 0.25, name = "Water", collide = false })
	if kind == "lake" then
		w.Shape = Enum.PartType.Cylinder
		w.Size = Vector3.new(0.4, width, width)
		w.CFrame = CFrame.new(c) * CFrame.Angles(0, 0, math.rad(90))
	end
	if kind == "sea" then
		part(m, Vector3.new(len, 2, 30 * S), cf * CFrame.new(0, -0.5, width / 2 - 15 * S), Color3.fromRGB(222, 200, 150), M.Sand, { collide = false })
	end
	if kind == "dock" then
		part(m, Vector3.new(len, 3 * S, 3 * S), cf * CFrame.new(0, 1.5 * S, width / 2), DARK_CONCRETE, M.Cobblestone)
	end
	return c, dir
end
L.river = function(m, ctx, side) water(m, ctx, side, "river") end
L.sea = function(m, ctx, side) water(m, ctx, side, "sea") end
L.dock = function(m, ctx, side) water(m, ctx, side, "dock") end
L.lake = function(m, ctx, side) water(m, ctx, side, "lake") end

local function movingLine(m, ctx, side, kind)
	local dir = ctx.away(side)
	local along = Vector3.new(-dir.Z, 0, dir.X)
	local dist = ctx.edge(side) + ctx.depth + 14 * S
	local c = dir * dist
	local length = 1400
	local cf = CFrame.lookAt(c, c + along)
	if kind == "railway" then
		part(m, Vector3.new(6 * S, 0.6, length), cf * CFrame.new(0, 0.1, 0), Color3.fromRGB(120, 105, 90), M.Pebble, { collide = false })
		for _, o in ipairs({ -0.75, 0.75 }) do
			part(m, Vector3.new(0.15 * S, 0.3, length), cf * CFrame.new(o * S, 0.5, 0), DARK_STEEL, M.Metal, { collide = false })
		end
		local cars = 5
		for i = 0, cars - 1 do
			local p = part(m, Vector3.new(3 * S, 4 * S, 20 * S), cf * CFrame.new(0, 2.6 * S, length / 2 + i * 21 * S), i == 0 and Color3.fromRGB(240, 200, 40) or Color3.fromRGB(70, 90, 160), M.SmoothPlastic, { collide = false, name = "Train" })
			part(m, Vector3.new(3.05 * S, 1.2 * S, 19 * S), p.CFrame * CFrame.new(0, 0.6 * S, 0), Color3.fromRGB(30, 40, 60), M.Glass, { collide = false, name = "Train" })
		end
		for _, p in ipairs(m:GetChildren()) do
			if p.Name == "Train" and p:GetAttribute("Anim") == nil then anim(p, "slide", { Offset = along * (length + cars * 21 * S), Period = 26, Loop = true }) end
		end
	else -- motorway
		part(m, Vector3.new(18 * S, 0.5, length), cf * CFrame.new(0, 0.1, 0), Color3.fromRGB(60, 60, 64), M.Asphalt, { collide = false })
		local rng = Random.new(ctx.seed)
		for i = 1, 10 do
			local lane = (i % 4) - 1.5
			local dirSign = lane > 0 and 1 or -1
			local col = Color3.fromHSV(rng:NextNumber(), 0.6, 0.9)
			local car = part(m, Vector3.new(2 * S, 1.6 * S, 4.5 * S), cf * CFrame.new(lane * 4 * S, 1, dirSign * (length / 2 - rng:NextNumber(0, 200))), col, M.SmoothPlastic, { collide = false, name = "Car" })
			anim(car, "slide", { Offset = along * (dirSign * length), Period = rng:NextNumber(9, 16), Loop = true })
		end
	end
end
L.railway = function(m, ctx, side) movingLine(m, ctx, side, "railway") end
L.motorway = function(m, ctx, side) movingLine(m, ctx, side, "motorway") end

local function farPoint(ctx, side, extra)
	return ctx.away(side) * (ctx.edge(side) + ctx.depth + extra)
end

function L.tower(m, ctx) -- Blackpool Tower
	local p = farPoint(ctx, "E", 420)
	local col = Color3.fromRGB(140, 60, 40)
	local h, w = 0, 60
	for i = 1, 8 do
		local seg = 40
		part(m, Vector3.new(w, seg, w), CFrame.new(p + Vector3.new(0, h + seg / 2, 0)), col, M.DiamondPlate, { collide = false, transparency = 0.15 })
		h = h + seg; w = w * 0.78
	end
	part(m, Vector3.new(14, 20, 14), CFrame.new(p + Vector3.new(0, h + 10, 0)), WHITE, M.SmoothPlastic, { collide = false })
	part(m, Vector3.new(2, 40, 2), CFrame.new(p + Vector3.new(0, h + 40, 0)), Color3.fromRGB(230, 190, 60), M.Metal, { collide = false })
	part(m, Vector3.new(120, 30, 90), CFrame.new(p + Vector3.new(0, 15, 0)), Color3.fromRGB(175, 95, 70), M.Brick, { collide = false })
end

function L.cathedral(m, ctx) -- Lincoln, York Minster, Peterborough
	local p = farPoint(ctx, "N", 480) + Vector3.new(0, 60, 0)
	local stone = Color3.fromRGB(200, 186, 156)
	part(m, Vector3.new(220, 70, 60), CFrame.new(p + Vector3.new(0, 35, 0)), stone, M.Limestone, { collide = false })
	part(m, Vector3.new(200, 26, 62), CFrame.new(p + Vector3.new(0, 80, 0)) * CFrame.Angles(0, 0, 0), stone:Lerp(Color3.new(0.3, 0.3, 0.3), 0.3), M.Slate, { collide = false })
	for _, x in ipairs({ -90, -60 }) do
		part(m, Vector3.new(26, 150, 26), CFrame.new(p + Vector3.new(x, 75, 0)), stone, M.Limestone, { collide = false })
	end
	part(m, Vector3.new(36, 180, 36), CFrame.new(p + Vector3.new(30, 90, 0)), stone, M.Limestone, { collide = false })
	part(m, Vector3.new(400, 80, 400), CFrame.new(p + Vector3.new(0, -100, 0)), Color3.fromRGB(80, 115, 60), M.Grass, { shape = Enum.PartType.Ball, collide = false })
end

function L.crookedspire(m, ctx) -- Chesterfield
	local p = farPoint(ctx, "N", 300)
	local stone = Color3.fromRGB(190, 175, 150)
	part(m, Vector3.new(40, 80, 40), CFrame.new(p + Vector3.new(0, 40, 0)), stone, M.Limestone, { collide = false })
	local h, w, lean, twist = 80, 34, 0, 0
	for i = 1, 9 do
		local seg = 16
		lean = lean + 1.6; twist = twist + 9
		part(m, Vector3.new(w, seg, w), CFrame.new(p + Vector3.new(lean, h + seg / 2, 0)) * CFrame.Angles(0, math.rad(twist), math.rad(-i * 0.8)), Color3.fromRGB(70, 75, 85), M.Slate, { collide = false })
		h = h + seg; w = w * 0.78
	end
	part(m, Vector3.new(120, 30, 50), CFrame.new(p + Vector3.new(-70, 15, 0)), stone, M.Limestone, { collide = false })
end

function L.lighthouse(m, ctx) -- Fleetwood, Plymouth (Smeaton's Tower)
	local side = anySide(ctx.club, "sea") or "S"
	local p = farPoint(ctx, side, 60)
	local h = 0
	for i = 1, 6 do
		local seg = 14
		local col = (i % 2 == 0) and Color3.fromRGB(200, 40, 40) or WHITE
		part(m, Vector3.new(seg, 16 - i, 16 - i), CFrame.new(p + Vector3.new(0, h + seg / 2, 0)) * CFrame.Angles(0, 0, math.rad(90)), col, M.SmoothPlastic, { shape = Enum.PartType.Cylinder })
		h = h + seg
	end
	part(m, Vector3.new(8, 10, 10), CFrame.new(p + Vector3.new(0, h + 4, 0)) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(255, 240, 180), M.Neon, { shape = Enum.PartType.Cylinder, collide = false })
	local beamPart = part(m, Vector3.new(3, 3, 120), CFrame.new(p + Vector3.new(0, h + 4, 60)), Color3.fromRGB(255, 245, 200), M.Neon, { transparency = 0.6, collide = false, shadow = false })
	anim(beamPart, "spin", { Pivot = p + Vector3.new(0, h + 4, 0), Speed = 0.8 })
end

function L.suspensionbridge(m, ctx) -- Clifton, Bristol
	local p = farPoint(ctx, "W", 380)
	local span = 360
	local stone = Color3.fromRGB(170, 150, 120)
	part(m, Vector3.new(500, 120, 260), CFrame.new(p + Vector3.new(0, -20, -span / 2 - 120)), Color3.fromRGB(110, 100, 80), M.Rock, { collide = false })
	part(m, Vector3.new(500, 120, 260), CFrame.new(p + Vector3.new(0, -20, span / 2 + 120)), Color3.fromRGB(110, 100, 80), M.Rock, { collide = false })
	for _, s in ipairs({ -1, 1 }) do
		part(m, Vector3.new(20, 70, 26), CFrame.new(p + Vector3.new(0, 75, s * span / 2)), stone, M.Sandstone, { collide = false })
	end
	part(m, Vector3.new(14, 3, span), CFrame.new(p + Vector3.new(0, 52, 0)), DARK_STEEL, M.Metal, { collide = false })
	local prev
	for i = 0, 12 do
		local u = i / 12
		local z = -span / 2 + u * span
		local y = 108 - math.sin(u * math.pi) * 50
		local q = p + Vector3.new(0, y, z)
		if prev then beam(m, prev, q, 1.5, DARK_STEEL) end
		prev = q
	end
end

function L.transporterbridge(m, ctx) -- Middlesbrough, Newport
	local side = anySide(ctx.club, "river") or "N"
	local p = farPoint(ctx, side, 260)
	local dir = ctx.away(side)
	local along = Vector3.new(-dir.Z, 0, dir.X)
	local span, h = 380, 160
	local blue = Color3.fromRGB(45, 90, 150)
	for _, s in ipairs({ -1, 1 }) do
		part(m, Vector3.new(14, h, 14), CFrame.new(p + along * (s * span / 2) + Vector3.new(0, h / 2, 0)), blue, M.DiamondPlate, { collide = false, transparency = 0.1 })
	end
	part(m, Vector3.new(span + 40, 12, 14), CFrame.lookAt(p + Vector3.new(0, h, 0), p + Vector3.new(0, h, 0) + along) * CFrame.Angles(0, math.rad(90), 0), blue, M.DiamondPlate, { collide = false })
	local gon = part(m, Vector3.new(30, 6, 18), CFrame.lookAt(p + Vector3.new(0, 8, 0) - along * (span * 0.4), p + Vector3.new(0, 8, 0)), blue, M.Metal, { collide = false })
	anim(gon, "slide", { Offset = along * (span * 0.8), Period = 30, Loop = false })
	local cable = part(m, Vector3.new(1, h - 10, 1), CFrame.new(gon.Position + Vector3.new(0, (h - 10) / 2, 0)), DARK_STEEL, M.Metal, { collide = false })
	anim(cable, "slide", { Offset = along * (span * 0.8), Period = 30, Loop = false })
end

function L.tynebridge(m, ctx) -- Newcastle
	local p = farPoint(ctx, "S", 420)
	local green = Color3.fromRGB(70, 110, 80)
	local span = 320
	local prev
	for i = 0, 16 do
		local u = i / 16
		local x = -span / 2 + u * span
		local q = p + Vector3.new(x, 20 + math.sin(u * math.pi) * 110, 0)
		if prev then beam(m, prev, q, 6, green) end
		prev = q
	end
	part(m, Vector3.new(span + 120, 5, 26), CFrame.new(p + Vector3.new(0, 55, 0)), green, M.Metal, { collide = false })
	for _, s in ipairs({ -1, 1 }) do
		part(m, Vector3.new(30, 80, 30), CFrame.new(p + Vector3.new(s * (span / 2 + 40), 40, 0)), Color3.fromRGB(180, 170, 150), M.Granite, { collide = false })
	end
end

function L.spinnaker(m, ctx) -- Portsmouth
	local p = farPoint(ctx, "E", 520)
	local prev1, prev2
	for i = 0, 10 do
		local u = i / 10
		local y = u * 330
		local bulge = math.sin(u * math.pi) * 55
		local a = p + Vector3.new(-20 + bulge * 0.3, y, 0)
		local b = p + Vector3.new(30 + bulge, y * 0.92, 0)
		if prev1 then beam(m, prev1, a, 6, WHITE, M.SmoothPlastic); beam(m, prev2, b, 4, WHITE, M.SmoothPlastic) end
		prev1, prev2 = a, b
	end
	part(m, Vector3.new(40, 6, 40), CFrame.new(p + Vector3.new(5, 170, 0)), WHITE, M.SmoothPlastic, { collide = false })
end

function L.docktower(m, ctx) -- Grimsby
	local p = farPoint(ctx, "E", 360)
	part(m, Vector3.new(26, 230, 26), CFrame.new(p + Vector3.new(0, 115, 0)), BRICK, M.Brick, { collide = false })
	part(m, Vector3.new(30, 26, 30), CFrame.new(p + Vector3.new(0, 243, 0)), BRICK:Lerp(WHITE, 0.2), M.Brick, { collide = false })
	part(m, Vector3.new(14, 40, 14), CFrame.new(p + Vector3.new(0, 276, 0)), Color3.fromRGB(80, 90, 80), M.Slate, { collide = false })
end

function L.lamp(m, ctx) -- Sunderland's Davy lamp
	local p = farPoint(ctx, "N", 30)
	part(m, Vector3.new(8 * S, 2 * S, 8 * S), CFrame.new(p + Vector3.new(0, 1 * S, 0)), DARK_CONCRETE, M.Granite)
	part(m, Vector3.new(4 * S, 7 * S, 4 * S), CFrame.new(p + Vector3.new(0, 5.5 * S, 0)) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(255, 220, 140), M.Neon, { shape = Enum.PartType.Cylinder })
	part(m, Vector3.new(2 * S, 6 * S, 6 * S), CFrame.new(p + Vector3.new(0, 10 * S, 0)) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(190, 160, 90), M.Metal, { shape = Enum.PartType.Cylinder })
	part(m, Vector3.new(1 * S, 3 * S, 1 * S), CFrame.new(p + Vector3.new(0, 12.5 * S, 0)), Color3.fromRGB(190, 160, 90), M.Metal)
end

function L.cockerel(m, ctx) -- Spurs, on the roof
	local p = Vector3.new(0, ctx.roofY + 4 * S, ctx.g.gz + APRON + ctx.depth * 0.4)
	local gold = Color3.fromRGB(212, 175, 55)
	part(m, Vector3.new(5 * S, 5 * S, 5 * S), CFrame.new(p), gold, M.Foil, { shape = Enum.PartType.Ball })
	part(m, Vector3.new(2.4 * S, 3 * S, 4 * S), CFrame.new(p + Vector3.new(0, 4 * S, 0)), gold, M.Foil)
	part(m, Vector3.new(1.4 * S, 2 * S, 1.6 * S), CFrame.new(p + Vector3.new(0, 6.2 * S, -1.8 * S)), gold, M.Foil)
	part(m, Vector3.new(1.4 * S, 4 * S, 3 * S), CFrame.new(p + Vector3.new(0, 6 * S, 2.6 * S)) * CFrame.Angles(math.rad(-30), 0, 0), gold, M.Foil, { wedge = true })
	part(m, Vector3.new(0.4 * S, 2.5 * S, 0.4 * S), CFrame.new(p + Vector3.new(0, 2.5 * S, -0.4 * S)), gold, M.Foil)
end

function L.cablemasts(m, ctx) -- Etihad, Bolton
	for _, sx in ipairs({ -1, 1 }) do
		for _, sz in ipairs({ -1, 0, 1 }) do
			local px = sx * (ctx.g.gx + APRON + ctx.depth + 6 * S) * (sz == 0 and 1 or 0.75)
			local pz = sz * (ctx.g.gz + APRON + ctx.depth + 6 * S)
			local base = Vector3.new(px, 0, pz)
			local top = base + Vector3.new(sx * 8 * S, ctx.roofY + 22 * S, sz * 4 * S)
			beam(m, base, top, 1.6 * S, WHITE, M.Metal)
			beam(m, top, Vector3.new(px * 0.82, ctx.roofY, pz * 0.82), 0.3 * S, DARK_STEEL)
		end
	end
end

function L.orbit(m, ctx) -- ArcelorMittal Orbit next to the London Stadium
	local p = farPoint(ctx, "E", 260)
	local red = Color3.fromRGB(190, 30, 40)
	local prev
	for i = 0, 60 do
		local u = i / 60
		local a = u * math.pi * 7
		local r = 30 - u * 18
		local q = p + Vector3.new(math.cos(a) * r, u * 340, math.sin(a) * r)
		if prev then beam(m, prev, q, 5, red, M.Metal) end
		prev = q
	end
	part(m, Vector3.new(50, 14, 50), CFrame.new(p + Vector3.new(0, 280, 0)) * CFrame.Angles(0, 0, math.rad(90)), red, M.Metal, { shape = Enum.PartType.Cylinder, collide = false })
end

function L.cricket(m, ctx, side) -- Burnley's cricket club behind the Cricket Field Stand
	local p = farPoint(ctx, side, 110 * S / 3)
	part(m, Vector3.new(0.4, 260, 260), CFrame.new(p + Vector3.new(0, 0.15, 0)) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(100, 160, 70), M.Grass, { shape = Enum.PartType.Cylinder, collide = false })
	part(m, Vector3.new(9, 0.4, 60), CFrame.new(p + Vector3.new(0, 0.25, 0)), Color3.fromRGB(200, 185, 130), M.Sand, { collide = false })
	part(m, Vector3.new(50, 24, 24), CFrame.new(p + Vector3.new(0, 12, 145)), WHITE, M.WoodPlanks)
end

function L.brewery(m, ctx) -- Burton upon Trent
	local p = farPoint(ctx, "N", 150)
	part(m, Vector3.new(160, 50, 80), CFrame.new(p + Vector3.new(0, 25, 0)), BRICK, M.Brick, { collide = false })
	for _, x in ipairs({ -50, 0, 50 }) do
		part(m, Vector3.new(160, 14, 14), CFrame.new(p + Vector3.new(x, 80 + 50, 0)) * CFrame.Angles(0, 0, math.rad(90)), BRICK:Lerp(BLACK, 0.2), M.Brick, { shape = Enum.PartType.Cylinder, collide = false })
	end
end

function L.cows(m, ctx) -- Milton Keynes' concrete cows
	local p = farPoint(ctx, "S", 40)
	for i = 0, 3 do
		local c = p + Vector3.new(i * 8 * S - 12 * S, 0, (i % 2) * 4 * S)
		part(m, Vector3.new(2 * S, 1.6 * S, 3.4 * S), CFrame.new(c + Vector3.new(0, 1.8 * S, 0)), CONCRETE, M.Concrete)
		part(m, Vector3.new(1 * S, 1 * S, 1.2 * S), CFrame.new(c + Vector3.new(0, 2.4 * S, -2.1 * S)), CONCRETE, M.Concrete)
		for _, l in ipairs({ { -0.7, -1.2 }, { 0.7, -1.2 }, { -0.7, 1.2 }, { 0.7, 1.2 } }) do
			part(m, Vector3.new(0.4 * S, 1 * S, 0.4 * S), CFrame.new(c + Vector3.new(l[1] * S, 0.5 * S, l[2] * S)), CONCRETE, M.Concrete)
		end
	end
end

function L.planes(m, ctx) -- Gatwick's flight path over Crawley
	local p = Vector3.new(-1200, 260, ctx.g.gz * 0.5)
	local white = WHITE
	local body = part(m, Vector3.new(40, 6, 6), CFrame.new(p) * CFrame.Angles(0, 0, 0), white, M.SmoothPlastic, { collide = false, name = "Plane" })
	local wing = part(m, Vector3.new(8, 1, 46), CFrame.new(p + Vector3.new(2, -1, 0)), white, M.SmoothPlastic, { collide = false, name = "Plane" })
	local tail = part(m, Vector3.new(6, 9, 1), CFrame.new(p + Vector3.new(-18, 5, 0)), Color3.fromRGB(40, 60, 140), M.SmoothPlastic, { collide = false, name = "Plane" })
	for _, x in ipairs({ body, wing, tail }) do anim(x, "slide", { Offset = Vector3.new(2400, 60, 0), Period = 45, Loop = true }) end
end

function L.neighbour(m, ctx, side) -- City Ground and Meadow Lane look at each other across the Trent
	local p = farPoint(ctx, side, 95 * S)
	local red = ctx.club.id == "forest" and Color3.fromRGB(30, 30, 30) or Color3.fromRGB(200, 20, 20)
	part(m, Vector3.new(110 * S, 0.5, 70 * S), CFrame.new(p + Vector3.new(0, 0.2, 0)), Color3.fromRGB(90, 150, 70), M.Grass, { collide = false })
	for _, o in ipairs({ { 0, 42 * S, 110 * S, 8 * S }, { 0, -42 * S, 110 * S, 8 * S }, { 62 * S, 0, 8 * S, 76 * S }, { -62 * S, 0, 8 * S, 76 * S } }) do
		part(m, Vector3.new(o[3], 14 * S, o[4]), CFrame.new(p + Vector3.new(o[1], 7 * S, o[2])), red, M.SmoothPlastic, { collide = false })
	end
end

function L.hotel(m, ctx) -- a hotel in the corner (Stamford Bridge, Carrow Road, Stadium MK)
	local p = Vector3.new(ctx.g.gx + APRON + ctx.depth * 0.6, 0, -(ctx.g.gz + APRON + ctx.depth * 0.6))
	local h = ctx.roofY + 10 * S
	local blk = part(m, Vector3.new(24 * S, h, 24 * S), CFrame.lookAt(p + Vector3.new(0, h / 2, 0), Vector3.new(0, h / 2, 0)), Color3.fromRGB(200, 190, 175), M.Concrete)
	for f = 1, math.floor(h / (3.5 * S)) - 1 do
		part(m, Vector3.new(22 * S, 1.2 * S, 0.3), blk.CFrame * CFrame.new(0, -h / 2 + f * 3.5 * S, -12 * S - 0.1), GLASS, M.Glass, { reflect = 0.3, collide = false })
	end
end

function L.flats(m, ctx) -- Brisbane Road's flats in all four corners
	for _, sx in ipairs({ -1, 1 }) do
		for _, sz in ipairs({ -1, 1 }) do
			local p = Vector3.new(sx * (ctx.g.gx + APRON + 6 * S), 0, sz * (ctx.g.gz + APRON + 6 * S))
			local h = 26 * S
			local blk = part(m, Vector3.new(14 * S, h, 14 * S), CFrame.lookAt(p + Vector3.new(0, h / 2, 0), Vector3.new(0, h / 2, 0)), Color3.fromRGB(190, 120, 90), M.Brick)
			for f = 1, 7 do
				part(m, Vector3.new(12 * S, 1.6 * S, 1.2 * S), blk.CFrame * CFrame.new(0, -h / 2 + f * 3.3 * S, -7.3 * S), GLASS, M.Glass, { reflect = 0.3, collide = false })
			end
		end
	end
end

function L.houses(m, ctx, side) -- terraced houses right behind the stand
	local dir = ctx.away(side)
	local along = Vector3.new(-dir.Z, 0, dir.X)
	local dist = ctx.edge(side) + ctx.depth + 8 * S
	local alongLen = (side == "N" or side == "S") and 2 * ctx.g.gx or 2 * ctx.g.gz
	local n = math.floor(alongLen / (6 * S))
	local rng = Random.new(ctx.seed + 3)
	for i = 0, n - 1 do
		local c = dir * dist + along * (-alongLen / 2 + (i + 0.5) * alongLen / n)
		local cf = CFrame.lookAt(c, c - dir)
		local brick = BRICK:Lerp(Color3.fromRGB(180, 120, 90), rng:NextNumber())
		part(m, Vector3.new(alongLen / n - 0.3, 7 * S, 9 * S), cf * CFrame.new(0, 3.5 * S, 0), brick, M.Brick)
		part(m, Vector3.new(alongLen / n - 0.3, 3 * S, 4.5 * S), cf * CFrame.new(0, 8.5 * S, -2.25 * S), Color3.fromRGB(70, 70, 80), M.Slate, { wedge = true })
		part(m, Vector3.new(alongLen / n - 0.3, 3 * S, 4.5 * S), cf * CFrame.new(0, 8.5 * S, 2.25 * S) * CFrame.Angles(0, math.rad(180), 0), Color3.fromRGB(70, 70, 80), M.Slate, { wedge = true })
		part(m, Vector3.new(1 * S, 2 * S, 1 * S), cf * CFrame.new(alongLen / n * 0.3, 10.5 * S, 0), brick, M.Brick)
	end
end

function L.crane(m, ctx) -- a tower crane, slowly turning
	local p = farPoint(ctx, "S", 70)
	local yellow = Color3.fromRGB(240, 190, 30)
	local h = ctx.roofY + 30 * S
	part(m, Vector3.new(2.5 * S, h, 2.5 * S), CFrame.new(p + Vector3.new(0, h / 2, 0)), yellow, M.DiamondPlate, { transparency = 0.1 })
	local jib = part(m, Vector3.new(2 * S, 2 * S, 60 * S), CFrame.new(p + Vector3.new(0, h, 20 * S)), yellow, M.DiamondPlate, { collide = false })
	anim(jib, "spin", { Pivot = p + Vector3.new(0, h, 0), Speed = 0.06 })
	local cw = part(m, Vector3.new(4 * S, 3 * S, 4 * S), CFrame.new(p + Vector3.new(0, h - 1 * S, -12 * S)), CONCRETE, M.Concrete, { collide = false })
	anim(cw, "spin", { Pivot = p + Vector3.new(0, h, 0), Speed = 0.06 })
end

function L.cannon(m, ctx) -- Arsenal's cannon outside the ground
	local p = farPoint(ctx, "E", 18 * S)
	local cf = CFrame.lookAt(p, Vector3.new(0, 0, 0))
	part(m, Vector3.new(8 * S, 2 * S, 5 * S), cf * CFrame.new(0, 1 * S, 0), hex(ctx.club.primary), M.SmoothPlastic)
	part(m, Vector3.new(9 * S, 2.2 * S, 2.2 * S), cf * CFrame.new(0, 4 * S, -1 * S) * CFrame.Angles(0, math.rad(90), math.rad(12)), Color3.fromRGB(200, 170, 60), M.Foil, { shape = Enum.PartType.Cylinder })
	for _, s in ipairs({ -1, 1 }) do
		part(m, Vector3.new(0.6 * S, 3.4 * S, 3.4 * S), cf * CFrame.new(s * 1.6 * S, 3.2 * S, 1 * S), Color3.fromRGB(200, 170, 60), M.Foil, { shape = Enum.PartType.Cylinder })
	end
end

---------------------------------------------------------------- jobs on a rough pitch
-- Lower-league pitches come with work: puddles, mud, bumps, faded lines and a
-- broken goal. Each is a part with a hold-E prompt; GrassServer pays for it.
local function prompt(p, action, hold)
	local pp = Instance.new("ProximityPrompt")
	pp.ActionText = action
	pp.ObjectText = "Pitch job"
	pp.HoldDuration = hold
	pp.MaxActivationDistance = 14
	pp.RequiresLineOfSight = false
	pp.Parent = p
	return pp
end

function B.buildJobs(model, club, g, seed)
	local cond = Config.PITCH_CONDITION[club.division] or {}
	local rng = Random.new(seed + 101)
	local folder = Instance.new("Folder")
	folder.Name = "Jobs"
	folder.Parent = model
	local jobs = {}
	local turf = Config.TURF_HEIGHT or 1.4
	local function spot(margin)
		return rng:NextNumber(-g.L / 2 + margin, g.L / 2 - margin), rng:NextNumber(-g.W / 2 + margin, g.W / 2 - margin)
	end
	for _ = 1, cond.puddles or 0 do
		local x, z = spot(6 * S)
		local r = rng:NextNumber(1.6, 3.6) * S
		local h = turf + 0.1
		local p = part(folder, Vector3.new(h, 2 * r, 2 * r), CFrame.new(x, h / 2, z) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(70, 110, 135), M.Glass, { shape = Enum.PartType.Cylinder, transparency = 0.15, reflect = 0.35, collide = false, name = "Puddle" })
		table.insert(jobs, { kind = "puddle", part = p, x = x, z = z, r = r, slow = 0.7, prompt = prompt(p, "Drain puddle", 2.5), label = "drained a puddle" })
	end
	for _ = 1, cond.mud or 0 do
		local x, z = spot(5 * S)
		local r = rng:NextNumber(2.4, 4.5) * S
		local h = turf + 0.15
		local p = part(folder, Vector3.new(h, 2 * r, 2 * r), CFrame.new(x, h / 2, z) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(96, 66, 40), M.Mud, { shape = Enum.PartType.Cylinder, collide = false, name = "Mud" })
		table.insert(jobs, { kind = "mud", part = p, x = x, z = z, r = r, slow = 0.5, prompt = prompt(p, "Re-turf mud", 3), label = "re-turfed the mud" })
	end
	for _ = 1, cond.bumps or 0 do
		local x, z = spot(3 * S)
		local d = rng:NextNumber(1.6, 2.6) * S
		local p = part(folder, Vector3.new(d, d, d), CFrame.new(x, turf + 0.6 - d / 2, z), Color3.fromRGB(110, 84, 52), M.Ground, { shape = Enum.PartType.Ball, name = "Bump" })
		table.insert(jobs, { kind = "bump", part = p, x = x, z = z, r = d / 2, prompt = prompt(p, "Flatten bump", 1.5), label = "flattened a bump" })
	end
	for _ = 1, cond.dry or 0 do
		local x, z = spot(5 * S)
		local r = rng:NextNumber(2, 4) * S
		local h = turf + 0.12
		local p = part(folder, Vector3.new(h, 2 * r, 2 * r), CFrame.new(x, h / 2, z) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(176, 150, 82), M.Sand, { shape = Enum.PartType.Cylinder, collide = false, name = "DryPatch" })
		table.insert(jobs, { kind = "dry", part = p, x = x, z = z, r = r, prompt = prompt(p, "Water the dry patch", 2), label = "watered a dry patch" })
	end
	local lines = {}
	for _, d in ipairs(model:GetChildren()) do if d.Name == "Line" then table.insert(lines, d) end end
	for _ = 1, math.min(cond.lines or 0, #lines) do
		local i = rng:NextInteger(1, #lines)
		local l = table.remove(lines, i)
		l.Color = Color3.fromRGB(140, 140, 120)
		l.Transparency = 0.6
		l.Size = Vector3.new(l.Size.X, l.Size.Y, l.Size.Z)
		table.insert(jobs, { kind = "line", part = l, prompt = prompt(l, "Repaint line", 1.2), label = "repainted a line" })
	end
	local ends = { -1, 1 }
	for k = 1, math.min(cond.goals or 0, 2) do
		local e = ends[k]
		local bar, nets = nil, {}
		for _, d in ipairs(model:GetChildren()) do
			if d:GetAttribute("End") == e then
				if d.Name == "Bar" then bar = d else table.insert(nets, d) end
			end
		end
		if bar then
			local fixed = bar.CFrame
			bar.CFrame = fixed * CFrame.new(0, -0.8, 0) * CFrame.Angles(math.rad(10), 0, 0)
			for _, n in ipairs(nets) do n.Transparency = 1 end
			table.insert(jobs, { kind = "goal", part = bar, fixed = fixed, nets = nets, prompt = prompt(bar, "Fix the goal", 5), label = "fixed a broken goal" })
		end
	end
	return jobs
end

---------------------------------------------------------------- build everything
function B.build(club, parent)
	local g = B.grid(club)
	local model = Instance.new("Model")
	model.Name = "Stadium"
	local seed = 0
	for i = 1, #club.id do seed = seed + string.byte(club.id, i) * i end

	buildPitch(model, club, g)
	buildTouchline(model, club, g)

	-- share the capacity out between the four sides
	local frames = sideFrames(g)
	local weights, total = {}, 0
	for side, fr in pairs(frames) do
		local w = fr.length * ((side == "W" or side == "E") and 0.9 or 1)
		if has(club, "kop", side) then w = w * 1.7 end
		if has(club, "big", side) then w = w * 1.5 end
		if has(club, "small", side) then w = w * 0.5 end
		if has(club, "unfinished", side) then w = w * 0.15 end
		if has(club, "open", side) then w = 0 end
		weights[side] = w
		total = total + w
	end
	local depths, maxDepth, roofY = {}, 0, 0
	local firstRows = {}
	for side, fr in pairs(frames) do
		if has(club, "open", side) then
			-- an open end: a grass bank, a fence and a few trees
			part(model, Vector3.new(fr.length, 4 * S, 12 * S), fr.cf * CFrame.new(0, 2 * S, 6 * S), Color3.fromRGB(90, 130, 60), M.Grass, { wedge = true })
			part(model, Vector3.new(fr.length, 2.2 * S, 0.2), fr.cf * CFrame.new(0, 1.1 * S, 0), DARK_STEEL, M.DiamondPlate, { transparency = 0.5 })
			depths[side] = 12 * S
		else
			local seats = club.capacity * weights[side] / math.max(total, 1)
			local d, ry = buildStand(model, club, side, fr, seats)
			depths[side] = d
			roofY = math.max(roofY, ry)
			local lenM = fr.length / S
			local r = math.floor(seats / math.max(10, math.floor(lenM / 0.47 * 0.9)) + 0.5)
			firstRows[side] = math.max(4, math.min(45, has(club, "kop", side) and r or math.ceil(r * 0.4)))
		end
		maxDepth = math.max(maxDepth, depths[side])
	end

	-- corners
	if club.shape == "bowl" or club.shape == "box" then
		for _, sx in ipairs({ -1, 1 }) do
			for _, sz in ipairs({ -1, 1 }) do
				local endSide = sx < 0 and "W" or "E"
				local sideSide = sz > 0 and "N" or "S"
				if firstRows[endSide] and firstRows[sideSide] then
					local rows = math.min(firstRows[endSide], firstRows[sideSide], 45)
					buildCorner(model, club, sx * (g.gx + APRON), sz * (g.gz + APRON), rows)
				end
			end
		end
	end

	-- a concourse of paving all round the outside, then the car parks
	do
		local inX, inZ = g.gx + APRON + 1, g.gz + APRON + 1
		local outX, outZ = inX + maxDepth + 30 * S, inZ + maxDepth + 30 * S
		local pave = Color3.fromRGB(176, 172, 164)
		part(model, Vector3.new(2 * outX, 0.2, outZ - inZ), CFrame.new(0, -0.02, (inZ + outZ) / 2), pave, M.Pavement, { name = "Concourse" })
		part(model, Vector3.new(2 * outX, 0.2, outZ - inZ), CFrame.new(0, -0.02, -(inZ + outZ) / 2), pave, M.Pavement, { name = "Concourse" })
		part(model, Vector3.new(outX - inX, 0.2, 2 * inZ), CFrame.new((inX + outX) / 2, -0.02, 0), pave, M.Pavement, { name = "Concourse" })
		part(model, Vector3.new(outX - inX, 0.2, 2 * inZ), CFrame.new(-(inX + outX) / 2, -0.02, 0), pave, M.Pavement, { name = "Concourse" })
		local park = Color3.fromRGB(62, 64, 68)
		for _, sx in ipairs({ -1, 1 }) do
			local c = Vector3.new(sx * (outX + 45 * S), -0.03, 0)
			part(model, Vector3.new(80 * S, 0.2, 2 * outZ), CFrame.new(c), park, M.Asphalt, { name = "CarPark" })
			for i = -8, 8 do
				part(model, Vector3.new(80 * S * 0.8, 0.05, 0.3), CFrame.new(c + Vector3.new(0, 0.1, i * 2.6 * S * 2)), WHITE, M.SmoothPlastic, { collide = false, shadow = false })
			end
		end
	end

	-- the skips (empty your bag) and battery chargers, on the track round the
	-- pitch. Big grounds get four, so a trip to empty your bag never gets silly.
	local stations = {}
	do
		local spots = { { -0.72, 1 }, { 0.72, 1 } }
		if (g.scale or 1) >= 1.25 then spots = { { -0.72, 1 }, { 0.72, 1 }, { -0.72, -1 }, { 0.72, -1 } } end
		for _, sp in ipairs(spots) do
			local x = sp[1] * g.gx
			local zEdge = sp[2] * (g.gz + 0.55 * S + 2)
			local face = Vector3.new(0, 0, -sp[2])
			local c = Vector3.new(x, 0, zEdge)
			local cf = CFrame.lookAt(c, c + face)
			local skip = Instance.new("Model")
			skip.Name = "Skip"
			local green = Color3.fromRGB(40, 120, 60)
			part(skip, Vector3.new(4.2 * S, 1.6 * S, 0.25 * S), cf * CFrame.new(0, 0.8 * S, 0.4 * S), green, M.Metal)
			part(skip, Vector3.new(4.2 * S, 0.25 * S, 1 * S), cf * CFrame.new(0, 0.12 * S, 0.9 * S), green, M.Metal)
			part(skip, Vector3.new(4.2 * S, 1.6 * S, 0.25 * S), cf * CFrame.new(0, 0.8 * S, 1.4 * S), green, M.Metal)
			for _, sx in ipairs({ -1, 1 }) do
				part(skip, Vector3.new(0.25 * S, 1.6 * S, 1.05 * S), cf * CFrame.new(sx * 2.1 * S, 0.8 * S, 0.9 * S), green, M.Metal)
			end
			-- a heap of clippings inside, and a big glowing sign
			part(skip, Vector3.new(3.8 * S, 1.3 * S, 0.8 * S), cf * CFrame.new(0, 0.9 * S, 0.9 * S), Color3.fromRGB(96, 170, 60), M.Grass, { name = "Heap" })
			local sign = part(skip, Vector3.new(4 * S, 1 * S, 0.2), cf * CFrame.new(0, 2.5 * S, 1.45 * S), Color3.fromRGB(255, 205, 40), M.SmoothPlastic, { collide = false })
			label(sign, "🗑 EMPTY YOUR BAG", BLACK)
			-- the pad you stand on: neon ring on the ground
			local pad = part(skip, Vector3.new(0.2, 3.2 * S, 3.2 * S), cf * CFrame.new(0, 0.12, -0.9 * S) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(255, 220, 60), M.Neon, { shape = Enum.PartType.Cylinder, collide = false, transparency = 0.35, name = "SellPad" })
			-- the charger next to it
			local cx = cf * CFrame.new(3.4 * S, 0, 0.8 * S)
			part(skip, Vector3.new(0.9 * S, 2.2 * S, 0.9 * S), cx * CFrame.new(0, 1.1 * S, 0), Color3.fromRGB(30, 34, 40), M.Metal)
			local glow = part(skip, Vector3.new(0.7 * S, 0.9 * S, 0.1), cx * CFrame.new(0, 1.5 * S, -0.46 * S), Color3.fromRGB(80, 255, 140), M.Neon, { collide = false })
			label(glow, "⚡", BLACK)
			local cpad = part(skip, Vector3.new(0.2, 2.2 * S, 2.2 * S), cx * CFrame.new(0, 0.12, -1.7 * S) * CFrame.Angles(0, 0, math.rad(90)), Color3.fromRGB(80, 255, 140), M.Neon, { shape = Enum.PartType.Cylinder, collide = false, transparency = 0.35, name = "ChargePad" })
			skip.Parent = model
			table.insert(stations, { kind = "sell", pos = pad.Position, part = pad })
			table.insert(stations, { kind = "charge", pos = cpad.Position, part = cpad })
		end
	end

	-- spawn: out of the tunnel on the main side
	local spawn = Instance.new("SpawnLocation")
	spawn.Anchored = true
	spawn.Size = Vector3.new(8 * S, 0.2, 2 * S)
	spawn.CFrame = CFrame.new(0, 0, g.gz + 2 * S)
	spawn.Color = hex(club.primary)
	spawn.Material = M.SmoothPlastic
	spawn.Neutral = true
	spawn.Duration = 0
	spawn.Transparency = 1
	spawn.Name = "TunnelSpawn"
	spawn.Parent = model

	-- landmarks and features
	local ctx = {
		club = club, g = g, seed = seed, depth = maxDepth, roofY = roofY,
		radius = math.max(g.gx, g.gz) + APRON + maxDepth,
		away = function(side) return -frames[side].cf.LookVector end,
		edge = function(side) return (side == "W" or side == "E") and (g.gx + APRON) or (g.gz + APRON) end,
	}
	local extras = Instance.new("Model")
	extras.Name = "Surroundings"
	extras.Parent = model
	for key, val in pairs(club.features) do
		local fn = L[key]
		if fn and key ~= "cottage" then
			if type(val) == "table" then
				for side, on in pairs(val) do if on then fn(extras, ctx, side) end end
			else
				fn(extras, ctx)
			end
		end
	end
	if club.features.cottage then
		-- the cottage sits in the corner between the main stand and the Putney End
		local p = Vector3.new(g.gx + APRON + 4 * S, 0, g.gz + APRON + 4 * S)
		local cf = CFrame.lookAt(p, Vector3.new(0, 0, 0))
		part(extras, Vector3.new(12 * S, 8 * S, 9 * S), cf * CFrame.new(0, 4 * S, 0), WHITE, M.Plaster)
		part(extras, Vector3.new(12 * S, 3 * S, 4.5 * S), cf * CFrame.new(0, 9.5 * S, -2.25 * S), BRICK, M.Slate, { wedge = true })
		part(extras, Vector3.new(12 * S, 3 * S, 4.5 * S), cf * CFrame.new(0, 9.5 * S, 2.25 * S) * CFrame.Angles(0, math.rad(180), 0), BRICK, M.Slate, { wedge = true })
		part(extras, Vector3.new(11 * S, 0.3 * S, 2 * S), cf * CFrame.new(0, 4.2 * S, -5.4 * S), BLACK, M.Metal)
		local sign = part(extras, Vector3.new(8 * S, 1.2 * S, 0.2), cf * CFrame.new(0, 6 * S, -4.6 * S), BLACK, M.SmoothPlastic)
		label(sign, "THE COTTAGE", WHITE)
	end
	if not club.features.trees and not club.features.skyline and not club.features.hills then L.trees(extras, ctx) end

	-- a big name over the main stand
	local nameBoard = part(model, Vector3.new(math.min(2 * g.gx * 0.6, 70 * S), 4 * S, 0.5 * S),
		frames.N.cf * CFrame.new(0, roofY + 4.5 * S, -1.6 * S), hex(club.primary), M.SmoothPlastic, { name = "NameBoard" })
	label(nameBoard, string.upper(club.stadium), contrast(hex(club.primary)))

	ctx.jobs = B.buildJobs(model, club, g, seed)
	ctx.stations = stations
	model.Parent = parent
	return model, g, ctx
end

return B
