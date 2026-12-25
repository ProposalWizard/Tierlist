-- Clubs (ModuleScript in ReplicatedStorage.GrassCutter)
-- Every club from League Two to the Premier League, 2026/27 ladder as used in
-- Knowitball's own game data (lib/star/clubs.ts), grounds and capacities from
-- the club sheet (lib/star/data/clubProfileData.ts). Ground layouts, stand
-- names and landmarks are written from general knowledge: close, not survey-exact.
--
-- How a ground is described (all optional except the first line):
--   stands  = { West end, East end, North side (main), South side }
--   shape   = "bowl" (all corners filled) | "box" (corners filled, separate stands)
--             | "open" (open corners)
--   roof    = "steel" | "glass" | "old" (posts holding it up) | "arch" | "none"
--   pitch   = { length, width } in metres (default 105 x 68)
--   seat    = seat colour (default: the club colour)
--   climate = picks the weather: london, south, southwest, coast, east,
--             midlands, northwest, northeast, yorkshire, wales, highmoor
--   banners = words on the advertising boards and roof fronts
--   features (side letters W E N S say which stand):
--     kop:X      one huge steep single tier          terrace:X  standing terrace
--     open:X     no stand on that side                small:X / big:X  stand size
--     oldroof:X  old roof on posts                    gable:X    brick front with a gable
--     clock:X    clock on that stand's roof           unfinished:X  half-built stand
--     river:X dock:X sea:X lake:X   water behind that side
--     railway:X  train line with trains               motorway:X  road with traffic
--     hills trees skyline pylons screens cottage cannon flats houses orbit
--     cricket:X brewery cows planes neighbour:X hotel cockerel cablemasts lamp
--     tower cathedral crookedspire lighthouse suspensionbridge transporterbridge
--     tynebridge spinnaker docktower crane

local Clubs = {}
local list = {}

-- Where a club's exact pitch isn't set, lower-league grounds default smaller,
-- as most real ones are.
local DEFAULT_PITCH = {
	["Premier League"] = { 105, 68 }, ["Championship"] = { 105, 68 },
	["League One"] = { 102, 66 }, ["League Two"] = { 100, 64 },
}

local function C(id, name, short, div, stadium, capacity, nickname, c1, c2, o)
	o = o or {}
	local club = {
		id = id, name = name, short = short, division = div, stadium = stadium,
		capacity = capacity, nickname = nickname,
		primary = c1, secondary = c2, seat = o.seat,
		stands = o.stands or { "West Stand", "East Stand", "Main Stand", "South Stand" },
		shape = o.shape or "box", roof = o.roof or "steel",
		pitch = o.pitch or DEFAULT_PITCH[div] or { 105, 68 }, climate = o.climate or "midlands",
		banners = o.banners or {}, features = {},
	}
	for _, f in ipairs(o.f or {}) do
		local k, side = string.match(f, "^(%w+):(%a)$")
		if k then
			club.features[k] = club.features[k] or {}
			club.features[k][side] = true
		else
			club.features[f] = true
		end
	end
	-- MEGA SCALE: every ground is blown up by its size. The smallest grounds
	-- shrink to about half size; Old Trafford is about 2.2x longer and wider
	-- (5x the grass), Wembley bigger still. People, seats and goals-to-people
	-- stay human size, so big grounds feel enormous.
	club.realCapacity = capacity
	club.scale = math.clamp(0.55 + (capacity - 5000) / 69000 * 1.7, 0.55, 2.6)
	club.capacity = math.floor(capacity * club.scale * club.scale / 100 + 0.5) * 100
	table.insert(list, club)
	Clubs[id] = club
end

---------------------------------------------------------------- LEAGUE TWO
local L2 = "League Two"
C("accrington","Accrington Stanley","Accrington",L2,"Crown Ground",5450,"The Reds","#D71920","#FFFFFF",
 {shape="open",roof="old",climate="highmoor",stands={"Coppice Terrace","Clayton End","Main Stand","Whinney Hill Stand"},
  f={"terrace:W","terrace:E","small:S","hills","trees","pylons"},banners={"ACCRINGTON STANLEY. WHO ARE THEY? EXACTLY."}})
C("barnet","Barnet","Barnet",L2,"The Hive Stadium",6500,"The Bees","#F78F1E","#17181A",
 {shape="open",climate="london",stands={"North Terrace","South Stand","West Stand","East Stand"},f={"terrace:W","small:E","trees","skyline"},banners={"THE BEES","THE HIVE"}})
C("bristolrovers","Bristol Rovers","Bristol Rovers",L2,"Memorial Stadium",12534,"The Gas","#0057B8","#FFFFFF",
 {shape="open",roof="old",climate="southwest",stands={"Blackthorn End","Thatchers End","DAS Stand","South Stand"},
  f={"terrace:W","oldroof:S","small:E","trees"},banners={"GOODNIGHT IRENE","UP THE GAS"}})
C("cheltenham","Cheltenham Town","Cheltenham",L2,"Whaddon Road",7066,"The Robins","#D71920","#FFFFFF",
 {shape="open",roof="old",climate="southwest",stands={"Prestbury Road End","Hazlewoods Stand","Main Stand","Speedy Stand"},f={"terrace:E","hills","trees"},banners={"THE ROBINS"}})
C("chesterfield","Chesterfield","Chesterfield",L2,"SMH Group Stadium",10600,"Spireites","#0057B8","#FFFFFF",
 {shape="box",climate="midlands",stands={"Kop","Cross Street End","Main Stand","East Stand"},f={"crookedspire","trees"},banners={"SPIREITES","THE CROOKED SPIRE"}})
C("colchester","Colchester United","Colchester",L2,"Colchester Community Stadium",10105,"The U's","#0057B8","#FFFFFF",
 {shape="open",climate="east",stands={"North Stand","South Stand","West Stand","East Stand"},f={"trees","small:W","small:E"},banners={"COME ON YOU U'S"}})
C("crawley","Crawley Town","Crawley",L2,"Broadfield Stadium",6134,"The Red Devils","#D71920","#FFFFFF",
 {shape="open",climate="south",stands={"North Terrace","South Stand","West Stand","East Stand"},f={"terrace:W","small:S","planes","trees"},banners={"CRAWLEY TOWN"}})
C("crewe","Crewe Alexandra","Crewe",L2,"Gresty Road",10153,"The Railwaymen","#D71920","#FFFFFF",
 {shape="open",climate="northwest",stands={"Gresty Road End","Whitby Morrison End","Main Stand","Railway Stand"},f={"railway:S","big:N","small:S"},banners={"THE RAILWAYMEN","THE ALEX"}})
C("exeter","Exeter City","Exeter",L2,"St James Park",8720,"The Grecians","#D71920","#FFFFFF",
 {shape="open",climate="southwest",stands={"Big Bank","St James Road End","IP Office Stand","Stagecoach Stand"},f={"terrace:W","railway:E","trees","hills"},banners={"THE GRECIANS","ADAM STANSFIELD STAND"}})
C("fleetwood","Fleetwood Town","Fleetwood",L2,"Highbury Stadium",5327,"The Cod Army","#D71920","#FFFFFF",
 {shape="open",climate="coast",stands={"North Stand","Memorial Stand","Parkside Stand","Highbury Stand"},f={"sea:S","lighthouse","small:W","small:E"},banners={"COD ARMY","THE FISHERMEN"}})
C("gillingham","Gillingham","Gillingham",L2,"Priestfield Stadium",11582,"The Gills","#0057B8","#FFFFFF",
 {shape="open",climate="south",stands={"Rainham End","Town End","Medway Stand","Gordon Road Stand"},f={"terrace:W","small:W","houses:E"},banners={"THE GILLS"}})
C("grimsby","Grimsby Town","Grimsby",L2,"Blundell Park",9546,"The Mariners","#17181A","#FFFFFF",
 {seat="#17181A",shape="open",roof="old",climate="coast",stands={"Pontoon Stand","Osmond Stand","Findus Stand","Main Stand"},
  f={"oldroof:S","big:N","sea:E","docktower","houses:W"},banners={"THE MARINERS","CLEETHORPES"}})
C("newport","Newport County","Newport",L2,"Rodney Parade",7850,"The Exiles","#F2A900","#17181A",
 {shape="open",roof="old",climate="wales",stands={"Hazell Street End","Bisley End","Grandstand","Hazell Street Stand"},f={"river:S","transporterbridge","oldroof:N","small:E"},banners={"THE EXILES","AMBER ARMY"}})
C("northampton","Northampton Town","Northampton",L2,"Sixfields Stadium",8203,"The Cobblers","#6C1D45","#FFFFFF",
 {shape="open",climate="midlands",stands={"Paul Corry Stand","Dave Bowen Stand","West Stand","East Stand"},f={"unfinished:S","crane","trees"},banners={"THE COBBLERS"}})
C("oldham","Oldham Athletic","Oldham",L2,"Boundary Park",13560,"Latics","#0057B8","#FFFFFF",
 {shape="open",climate="highmoor",stands={"Chadderton Road End","Rochdale Road End","Joe Royle Stand","North Stand"},f={"hills","big:N","small:S"},banners={"LATICS","BOUNDARY PARK"}})
C("portvale","Port Vale","Port Vale",L2,"Vale Park",16800,"The Valiants","#FFFFFF","#17181A",
 {seat="#17181A",shape="open",climate="midlands",stands={"Hamil Road End","Bycars End","Lorne Street Stand","Railway Stand"},f={"big:N","pylons","trees"},banners={"THE VALIANTS","PORT VALE"}})
C("rochdale","Rochdale","Rochdale",L2,"Spotland Stadium",10249,"The Dale","#0057B8","#17181A",
 {shape="box",climate="highmoor",stands={"Sandy Lane End","Pearl Street Stand","Main Stand","Willbutts Lane Stand"},f={"hills","terrace:W"},banners={"THE DALE"}})
C("rotherham","Rotherham United","Rotherham",L2,"New York Stadium",12021,"The Millers","#D71920","#FFFFFF",
 {shape="box",climate="yorkshire",stands={"Mears Stand","KCM Recycling Stand","Main Stand","Eric Twigg Stand"},f={"river:S","skyline"},banners={"THE MILLERS","NEW YORK STADIUM"}})
C("salford","Salford City","Salford",L2,"Moor Lane",5108,"The Ammies","#D71920","#FFFFFF",
 {shape="open",climate="northwest",stands={"Peninsula Stand","Moor Lane End","Main Stand","East Stand"},f={"small:W","small:E","trees"},banners={"THE AMMIES"}})
C("shrewsbury","Shrewsbury Town","Shrewsbury",L2,"New Meadow",9875,"The Shrews","#001F5B","#F2A900",
 {shape="box",climate="midlands",stands={"North Stand","South Stand","West Stand","East Stand"},f={"river:E","trees","hills"},banners={"SALOP","THE SHREWS"}})
C("swindon","Swindon Town","Swindon",L2,"The County Ground",15728,"The Robins","#D71920","#FFFFFF",
 {shape="open",roof="old",climate="south",stands={"Stratton Bank","Town End","Arkell's Stand","Don Rogers Stand"},f={"open:W","oldroof:N","trees"},banners={"THE ROBINS","MAGIC ROUNDABOUT ROUND THE CORNER"}})
C("tranmere","Tranmere Rovers","Tranmere",L2,"Prenton Park",16567,"Rovers","#FFFFFF","#0057B8",
 {shape="box",climate="northwest",stands={"Kop","Cowshed","Main Stand","Johnny King Stand"},f={"kop:W","skyline"},banners={"SUPER WHITE ARMY"}})
C("walsall","Walsall","Walsall",L2,"Bescot Stadium",11300,"The Saddlers","#D71920","#FFFFFF",
 {shape="box",climate="midlands",stands={"Homeserve Stand","Gilbert Alsop Stand","Main Stand","Floors 2 Go Stand"},f={"motorway:S"},banners={"THE SADDLERS","M6 ->"}})
C("york","York City","York",L2,"York Community Stadium",8500,"The Minstermen","#D71920","#001F5B",
 {shape="box",climate="yorkshire",stands={"North Stand","South Stand","West Stand","East Stand"},f={"cathedral","trees"},banners={"THE MINSTERMEN"}})

---------------------------------------------------------------- LEAGUE ONE
local L1 = "League One"
C("wimbledon","AFC Wimbledon","Wimbledon",L1,"Plough Lane",9215,"The Dons","#0057B8","#F2A900",
 {shape="open",climate="london",stands={"North Stand","Chemfix South Stand","Main Stand","East Stand"},f={"terrace:S","terrace:W","skyline"},banners={"THE DONS","CRAZY GANG"}})
C("barnsley","Barnsley","Barnsley",L1,"Oakwell",23287,"The Tykes","#D71920","#FFFFFF",
 {shape="open",climate="yorkshire",stands={"North Stand","Ponty End","East Stand","West Stand"},f={"oldroof:S","hills","big:N"},banners={"THE TYKES"}})
C("blackpool","Blackpool","Blackpool",L1,"Bloomfield Road",16616,"The Seasiders","#F78F1E","#FFFFFF",
 {shape="box",climate="coast",stands={"Stan Mortensen Stand","Bloomfield Road End","Stanley Matthews Stand","Jimmy Armfield Stand"},f={"tower","sea:W"},banners={"THE SEASIDERS","TANGERINE ARMY"}})
C("bradford","Bradford City","Bradford",L1,"Valley Parade",24840,"The Bantams","#6C1D45","#F2A900",
 {shape="box",climate="yorkshire",stands={"Kop","Bradford End","Main Stand","Midland Road Stand"},f={"kop:W","big:N","small:S","hills"},banners={"THE BANTAMS","CLARET AND AMBER"}})
C("bromley","Bromley","Bromley",L1,"Hayes Lane",5000,"The Ravens","#FFFFFF","#17181A",
 {seat="#17181A",shape="open",roof="old",climate="london",stands={"Norman Park End","Hayes Lane End","Main Stand","Cherry Lane Stand"},f={"terrace:W","terrace:E","trees"},banners={"THE RAVENS"}})
C("burton","Burton Albion","Burton",L1,"Pirelli Stadium",6912,"The Brewers","#FBE300","#17181A",
 {seat="#17181A",shape="box",climate="midlands",stands={"North Terrace","South Stand","Main Stand","East Terrace"},f={"terrace:W","terrace:S","brewery"},banners={"THE BREWERS"}})
C("cambridge","Cambridge United","Cambridge",L1,"Cledara Abbey Stadium",7937,"The U's","#F2A900","#17181A",
 {seat="#17181A",shape="open",roof="old",climate="east",stands={"Newmarket Road End","South Stand","Main Stand","Habbin Terrace"},f={"terrace:W","terrace:S","trees"},banners={"THE U'S","AMBER AND BLACK"}})
C("doncaster","Doncaster Rovers","Doncaster",L1,"Eco-Power Stadium",15231,"Donny","#D71920","#FFFFFF",
 {shape="bowl",climate="yorkshire",stands={"North Stand","South Stand","West Stand","East Stand"},f={"lake:S"},banners={"DONNY","LAKESIDE"}})
C("huddersfield","Huddersfield Town","Huddersfield",L1,"John Smith's Stadium",24121,"The Terriers","#0044A3","#FFFFFF",
 {shape="box",roof="arch",climate="yorkshire",stands={"North Stand","South Stand","Kilner Bank Stand","Main Stand"},f={"hills","big:W"},banners={"THE TERRIERS","SMITH'S"}})
C("leicester","Leicester City","Leicester",L1,"King Power Stadium",32261,"The Foxes","#003090","#FDBE11",
 {shape="bowl",climate="midlands",stands={"North Stand","South Stand","West Stand","East Stand"},f={"screens","skyline"},banners={"FEARLESS","5000-1 CHAMPIONS 2016"}})
C("orient","Leyton Orient","Orient",L1,"Brisbane Road",9271,"The O's","#D71920","#FFFFFF",
 {shape="box",climate="london",stands={"Tommy Johnston Stand","Justin Edinburgh Stand","West Stand","East Stand"},f={"flats","skyline"},banners={"THE O'S","UP THE O'S"}})
C("luton","Luton Town","Luton",L1,"Kenilworth Road",12056,"The Hatters","#F78F1E","#002D62",
 {pitch={100,66},shape="box",roof="old",climate="south",stands={"Oak Road End","Kenilworth Road End","Main Stand","Bobbers Stand"},f={"houses:W","oldroof:N","pylons"},banners={"THE HATTERS","OAK ROAD"}})
C("mansfield","Mansfield Town","Mansfield",L1,"One Call Stadium",10022,"The Stags","#F2A900","#0057B8",
 {shape="open",climate="midlands",stands={"Quarry Lane End","North Stand","Ian Greaves Stand","Bishop Street Stand"},f={"small:S","trees"},banners={"THE STAGS"}})
C("mkdons","Milton Keynes Dons","MK Dons",L1,"Stadium MK",30500,"The Dons","#FFFFFF","#D71920",
 {seat="#17181A",shape="bowl",climate="south",stands={"North Stand","South Stand","West Stand","East Stand"},f={"cows","hotel","screens"},banners={"MK DONS","CONCRETE COWS"}})
C("nottscounty","Notts County","Notts County",L1,"Meadow Lane",19841,"The Magpies","#17181A","#FFFFFF",
 {seat="#17181A",shape="box",climate="midlands",stands={"Kop","Jimmy Sirrel Stand","Derek Pavis Stand","Haydn Green Stand"},f={"river:S","neighbour:S"},banners={"OLDEST PROFESSIONAL FOOTBALL LEAGUE CLUB IN THE WORLD","THE MAGPIES"}})
C("oxford","Oxford United","Oxford",L1,"Kassam Stadium",12573,"The U's","#FBE300","#0057B8",
 {seat="#0057B8",shape="open",climate="south",stands={"North Stand","Open End","Oxford Mail Stand","East Stand"},f={"open:E","trees"},banners={"YELLOWS","THREE-SIDED KASSAM"}})
C("peterborough","Peterborough United","Peterborough",L1,"London Road",13512,"The Posh","#0057B8","#FFFFFF",
 {shape="box",climate="east",stands={"Moys End","London Road End","Main Stand","Motorpoint Stand"},f={"terrace:W","cathedral"},banners={"THE POSH","UP THE POSH"}})
C("plymouth","Plymouth Argyle","Plymouth",L1,"Home Park",17900,"The Pilgrims","#159C56","#17181A",
 {seat="#159C56",shape="box",climate="southwest",stands={"Devonport End","Barn Park End","Mayflower Grandstand","Lyndhurst Stand"},f={"sea:W","lighthouse","trees"},banners={"GREEN ARMY","THE PILGRIMS"}})
C("reading","Reading FC","Reading",L1,"Select Car Leasing Stadium",24161,"The Royals","#004494","#FFFFFF",
 {shape="bowl",climate="south",stands={"North Stand","South Stand","West Stand","East Stand"},f={"screens","motorway:N"},banners={"THE ROYALS"}})
C("sheffwed","Sheffield Wednesday","Sheff Wed",L1,"Hillsborough Stadium",39732,"The Owls","#0057B8","#FFFFFF",
 {shape="open",climate="yorkshire",stands={"Kop","Leppings Lane","North Stand","South Stand"},f={"kop:W","clock:S","gable:S","big:S","hills"},banners={"THE OWLS","WEDNESDAY"}})
C("stevenage","Stevenage","Stevenage",L1,"Lamex Stadium",7318,"The Boro","#D71920","#FFFFFF",
 {shape="open",climate="south",stands={"North Terrace","South Stand","Main Stand","East Terrace"},f={"terrace:W","terrace:S","trees"},banners={"THE BORO"}})
C("stockport","Stockport County","Stockport",L1,"Edgeley Park",10852,"The Hatters","#0057B8","#FFFFFF",
 {shape="open",climate="northwest",stands={"Cheadle End","Railway End","Main Stand","Danny Bergara Stand"},f={"railway:E","kop:W","oldroof:N"},banners={"THE HATTERS","COUNTY"}})
C("wigan","Wigan Athletic","Wigan",L1,"Brick Community Stadium",25138,"The Latics","#1B458F","#FFFFFF",
 {shape="open",climate="northwest",stands={"North Stand","South Stand","West Stand","East Stand"},f={"pylons","river:S"},banners={"THE LATICS"}})
C("wycombe","Wycombe Wanderers","Wycombe",L1,"Adams Park",9558,"The Chairboys","#0A2240","#87CEEB",
 {seat="#0A2240",shape="open",climate="south",stands={"Valley Terrace","Hillbottom Road End","Frank Adams Stand","Woodlands Stand"},f={"terrace:W","hills","trees"},banners={"THE CHAIRBOYS"}})

---------------------------------------------------------------- CHAMPIONSHIP
local CH = "Championship"
C("qpr","Queens Park Rangers","QPR",CH,"Loftus Road",18439,"The Hoops","#0057B8","#FFFFFF",
 {pitch={100,66},shape="box",climate="london",stands={"The Loft","School End","South Africa Road Stand","Ellerslie Road Stand"},f={"skyline","small:S"},banners={"THE HOOPS","SUPER HOOPS"}})
C("millwall","Millwall FC","Millwall",CH,"The Den",20146,"The Lions","#001F5B","#FFFFFF",
 {pitch={100,68},shape="open",climate="london",stands={"Cold Blow Lane","North Stand","Barry Kitchener Stand","Dockers Stand"},f={"skyline","railway:S"},banners={"NO ONE LIKES US, WE DON'T CARE","THE LIONS"}})
C("bolton","Bolton Wanderers","Bolton",CH,"Toughsheet Community Stadium",28723,"The Trotters","#FFFFFF","#001F3F",
 {seat="#001F3F",shape="bowl",roof="arch",climate="northwest",stands={"North Stand","South Stand","West Stand","Nat Lofthouse Stand"},f={"cablemasts","hills"},banners={"THE TROTTERS","WANDERERS"}})
C("watford","Watford","Watford",CH,"Vicarage Road",22200,"The Hornets","#FBF000","#17181A",
 {seat="#FBF000",shape="box",climate="south",stands={"Rookery Stand","Vicarage Road Stand","Sir Elton John Stand","Graham Taylor Stand"},f={"trees"},banners={"THE HORNETS","YOUR SONG"}})
C("boro","Middlesbrough","Boro",CH,"Riverside Stadium",34642,"Boro","#E31B23","#FFFFFF",
 {shape="bowl",climate="northeast",stands={"North Stand","South Stand","West Stand","East Stand"},f={"river:N","transporterbridge","crane"},banners={"BORO","PAPA'S GOT A BRAND NEW PIGBAG"}})
C("charlton","Charlton Athletic","Charlton",CH,"The Valley",27111,"The Addicks","#D71920","#FFFFFF",
 {shape="box",climate="london",stands={"Covered End","Jimmy Seed Stand","West Stand","East Stand"},f={"skyline","small:E"},banners={"THE ADDICKS","VALLEY FLOYD ROAD"}})
C("swansea","Swansea City","Swansea",CH,"Swansea.com Stadium",21088,"The Swans","#FFFFFF","#17181A",
 {seat="#17181A",shape="bowl",climate="wales",stands={"North Stand","South Stand","West Stand","East Stand"},f={"hills","sea:S"},banners={"THE SWANS","JACK ARMY"}})
C("westbrom","West Bromwich Albion","West Brom",CH,"The Hawthorns",26688,"The Baggies","#122F67","#FFFFFF",
 {shape="box",climate="midlands",stands={"Birmingham Road End","Smethwick End","Halfords Lane Stand","East Stand"},f={"skyline"},banners={"THE BAGGIES","BOING BOING"}})
C("blackburn","Blackburn Rovers","Blackburn",CH,"Ewood Park",31154,"Rovers","#009FE3","#FFFFFF",
 {shape="box",climate="northwest",stands={"Blackburn End","Darwen End","Jack Walker Stand","Ronnie Clayton Stand"},f={"river:S","hills"},banners={"ROVERS","ARTE ET LABORE"}})
C("burnley","Burnley","Burnley",CH,"Turf Moor",22546,"The Clarets","#6C1D45","#99D6EA",
 {shape="box",climate="highmoor",stands={"Jimmy McIlroy Stand","Cricket Field Stand","James Hargreaves Stand","Bob Lord Stand"},f={"oldroof:S","cricket:E","hills"},banners={"UP THE CLARETS"}})
C("westham","West Ham United","West Ham",CH,"London Stadium",62500,"The Hammers","#7A263A","#1BB1E7",
 {shape="bowl",climate="london",stands={"Bobby Moore Stand","Sir Trevor Brooking Stand","Billy Bonds Stand","East Stand"},f={"orbit","skyline","river:E","screens"},banners={"I'M FOREVER BLOWING BUBBLES","COME ON YOU IRONS"}})
C("wolves","Wolverhampton Wanderers","Wolves",CH,"Molineux",31750,"Wolves","#FDB913","#231F20",
 {seat="#FDB913",shape="open",climate="midlands",stands={"Stan Cullis Stand","South Bank","Steve Bull Stand","Sir Jack Hayward Stand"},f={"kop:E","skyline"},banners={"OUT OF DARKNESS COMETH LIGHT","WOLVES AY WE"}})
C("cardiff","Cardiff City","Cardiff",CH,"Cardiff City Stadium",33280,"The Bluebirds","#0070B8","#FFFFFF",
 {shape="bowl",climate="wales",stands={"Grange End","Canton Stand","Grandstand","Ninian Stand"},f={"big:S"},banners={"THE BLUEBIRDS","BLUEBIRDS FLY"}})
C("wrexham","Wrexham","Wrexham",CH,"STōK Cae Ras",12565,"The Red Dragons","#E31B23","#FFFFFF",
 {shape="open",roof="old",climate="wales",stands={"The Kop","Mold Road End","Mold Road Stand","Turf Stand"},f={"unfinished:W","crane","oldroof:S","hills"},banners={"WELCOME TO WREXHAM","OLDEST INTERNATIONAL GROUND IN THE WORLD"}})
C("birmingham","Birmingham City","Birmingham",CH,"St Andrew's @ Knighthead Park",29309,"Blues","#0057B8","#FFFFFF",
 {shape="box",climate="midlands",stands={"Tilton Road End","Kop Stand","Gil Merrick Stand","Garry Pendrey Stand"},f={"skyline","crane"},banners={"KEEP RIGHT ON","BLUES"}})
C("sheffutd","Sheffield United","Sheffield Utd",CH,"Bramall Lane",32050,"The Blades","#EE2737","#17181A",
 {shape="box",climate="yorkshire",stands={"Kop","Bramall Lane Stand","South Stand","Tony Currie Stand"},f={"kop:W","hills","skyline"},banners={"THE BLADES","OLDEST PROFESSIONAL GROUND IN THE WORLD, 1855"}})
C("lincoln","Lincoln City","Lincoln",CH,"LNER Stadium",10120,"The Imps","#E30613","#FFFFFF",
 {shape="open",climate="east",stands={"Stacey West Stand","Bridge McFarland Stand","Selenity Stand","Co-op Stand"},f={"cathedral","small:W"},banners={"THE IMPS","IMP-OSSIBLE"}})
C("preston","Preston North End","PNE",CH,"Deepdale",23408,"The Lilywhites","#FFFFFF","#001F5B",
 {seat="#001F5B",shape="open",climate="northwest",stands={"Bill Shankly Kop","Alan Kelly Town End","Sir Tom Finney Stand","Invincibles Pavilion"},f={"kop:W","pylons"},banners={"PROUD PRESTON","THE INVINCIBLES"}})
C("norwich","Norwich City","Norwich",CH,"Carrow Road",27244,"The Canaries","#FFF200","#00A650",
 {seat="#00A650",pitch={104,68},shape="box",climate="east",stands={"Barclay End","River End","City Stand","Jarrold Stand"},f={"river:E","hotel"},banners={"ON THE BALL, CITY","THE CANARIES"}})
C("stoke","Stoke City","Stoke",CH,"bet365 Stadium",30089,"The Potters","#E03A3E","#FFFFFF",
 {shape="bowl",climate="highmoor",stands={"Boothen End","South Stand","West Stand","East Stand"},f={"hills"},banners={"DELILAH","COLD WET TUESDAY NIGHT IN STOKE"}})
C("derby","Derby County","Derby",CH,"Pride Park Stadium",33597,"The Rams","#FFFFFF","#17181A",
 {seat="#17181A",shape="bowl",climate="midlands",stands={"North Stand","South Stand","West Stand","East Stand"},f={"screens","river:S"},banners={"THE RAMS","STEVE BLOOMER'S WATCHIN'"}})
C("portsmouth","Portsmouth","Portsmouth",CH,"Fratton Park",20899,"Pompey","#001F5B","#FFFFFF",
 {shape="open",roof="old",climate="coast",stands={"Fratton End","Milton End","North Stand","South Stand"},f={"oldroof:N","oldroof:S","gable:S","spinnaker","sea:E"},banners={"PLAY UP POMPEY","PLAY UP POMPEY, POMPEY PLAY UP"}})
C("bristolcity","Bristol City","Bristol City",CH,"Ashton Gate",27699,"The Robins","#E30613","#FFFFFF",
 {shape="box",climate="southwest",stands={"Atyeo Stand","South Stand","Lansdown Stand","Dolman Stand"},f={"suspensionbridge","hills"},banners={"THE ROBINS","ASHTON GATE"}})
C("southampton","Southampton","Southampton",CH,"St Mary's Stadium",32384,"The Saints","#D71920","#FFFFFF",
 {shape="bowl",climate="coast",stands={"Northam Stand","Chapel Stand","Itchen Stand","Kingsland Stand"},f={"dock:E","crane"},banners={"OH WHEN THE SAINTS","THE SAINTS"}})

---------------------------------------------------------------- PREMIER LEAGUE
local PL = "Premier League"
C("coventry","Coventry City","Coventry",PL,"Coventry Building Society Arena",32609,"The Sky Blues","#6CACE4","#041E42",
 {shape="bowl",climate="midlands",stands={"North Stand","South Stand","West Stand","East Stand"},f={"screens"},banners={"PLAY UP SKY BLUES","SKY BLUE SONG"}})
C("ipswich","Ipswich Town","Ipswich",PL,"Portman Road",30311,"The Tractor Boys","#0044A9","#FFFFFF",
 {shape="box",climate="east",stands={"Sir Bobby Robson Stand","Sir Alf Ramsey Stand","Cobbold Stand","Magnus Volk Stand"},f={"big:N","pylons"},banners={"TRACTOR BOYS","PORTMAN ROAD"}})
C("hull","Hull City","Hull",PL,"MKM Stadium",25586,"The Tigers","#F2A900","#17181A",
 {seat="#F2A900",shape="bowl",roof="arch",climate="northeast",stands={"North Stand","South Stand","West Stand","East Stand"},f={"big:N","river:S"},banners={"THE TIGERS","CITY TILL I DIE"}})
C("bournemouth","AFC Bournemouth","Bournemouth",PL,"Vitality Stadium",11307,"The Cherries","#DA291C","#17181A",
 {shape="open",climate="coast",stands={"Steve Fletcher Stand","South Stand","Main Stand","East Stand"},f={"trees","sea:S"},banners={"THE CHERRIES","UP THE CHERRIES"}})
C("brentford","Brentford","Brentford",PL,"Gtech Community Stadium",17250,"The Bees","#E30613","#FFFFFF",
 {shape="bowl",climate="london",stands={"Bees End","North Stand","West Stand","East Stand"},f={"railway:N","railway:S","railway:E","skyline"},banners={"THE BEES","HEY JUDE"}})
C("palace","Crystal Palace","Palace",PL,"Selhurst Park",26309,"The Eagles","#1B458F","#C4122E",
 {pitch={101,68},shape="open",roof="old",climate="london",stands={"Holmesdale Road Stand","Whitehorse Lane Stand","Main Stand","Arthur Wait Stand"},f={"oldroof:N","oldroof:S","small:E","houses:E","skyline"},banners={"SOUTH LONDON AND PROUD","GLAD ALL OVER"}})
C("fulham","Fulham FC","Fulham",PL,"Craven Cottage",29589,"The Cottagers","#FFFFFF","#17181A",
 {seat="#17181A",pitch={100,65},shape="open",climate="london",stands={"Hammersmith End","Putney End","Johnny Haynes Stand","Riverside Stand"},
  f={"cottage","gable:N","oldroof:N","river:S","trees"},banners={"COME ON FULHAM","BY THE THAMES SINCE 1896"}})
C("forest","Nottingham Forest","Forest",PL,"The City Ground",30576,"The Tricky Trees","#DD0000","#FFFFFF",
 {pitch={105,71},shape="open",climate="midlands",stands={"Trent End","Bridgford Stand","Peter Taylor Stand","Brian Clough Stand"},f={"river:W","neighbour:W","trees"},banners={"MULL OF KINTYRE","TWO TIMES EUROPEAN CHAMPIONS"}})
C("brighton","Brighton & Hove Albion","Brighton",PL,"Amex Stadium",31872,"The Seagulls","#0057B8","#FFFFFF",
 {shape="bowl",roof="arch",climate="coast",stands={"North Stand","South Stand","West Stand","East Stand"},f={"hills","big:N"},banners={"SUSSEX BY THE SEA","THE SEAGULLS"}})
C("sunderland","Sunderland","Sunderland",PL,"Stadium of Light",49000,"The Black Cats","#EB172B","#FFFFFF",
 {shape="bowl",climate="northeast",stands={"North Stand","South Stand","West Stand","East Stand"},f={"lamp","river:N","big:W"},banners={"HA'WAY THE LADS","CAN'T HELP FALLING IN LOVE"}})
C("villa","Aston Villa","Villa",PL,"Villa Park",42657,"The Villans","#670E36","#95BFE5",
 {seat="#670E36",shape="box",climate="midlands",stands={"Holte End","Doug Ellis Stand","Trinity Road Stand","North Stand"},f={"kop:W","gable:W","big:N"},banners={"PREPARED","UP THE VILLA"}})
C("leeds","Leeds United","Leeds",PL,"Elland Road",37792,"The Whites","#FFFFFF","#1D428A",
 {seat="#1D428A",shape="box",climate="yorkshire",stands={"Don Revie Stand","South Stand","John Charles Stand","Jack Charlton East Stand"},f={"big:S","pylons","hills"},banners={"MARCHING ON TOGETHER","LEEDS LEEDS LEEDS"}})
C("everton","Everton","Everton",PL,"Hill Dickinson Stadium",52888,"The Toffees","#003399","#FFFFFF",
 {shape="bowl",climate="northwest",stands={"South Stand","North Stand","West Stand","East Stand"},f={"kop:W","gable:N","dock:N","dock:S","skyline","crane"},banners={"NIL SATIS NISI OPTIMUM","BRAMLEY-MOORE DOCK"}})
C("newcastle","Newcastle United","Newcastle",PL,"St James' Park",52305,"The Magpies","#241F20","#FFFFFF",
 {seat="#241F20",shape="open",climate="northeast",stands={"Gallowgate End","Sir John Hall Stand","Milburn Stand","East Stand"},f={"big:N","big:E","small:S","tynebridge","skyline"},banners={"HOWAY THE LADS","BLAYDON RACES"}})
C("chelsea","Chelsea","Chelsea",PL,"Stamford Bridge",40341,"The Blues","#034694","#FFFFFF",
 {pitch={103,67},shape="box",climate="london",stands={"Shed End","Matthew Harding Stand","West Stand","East Stand"},f={"hotel","big:N","railway:N","skyline"},banners={"KEEP THE BLUE FLAG FLYING HIGH","CAREFREE"}})
C("liverpool","Liverpool","Liverpool",PL,"Anfield",61276,"The Reds","#C8102E","#FFFFFF",
 {pitch={101,68},shape="box",climate="northwest",stands={"The Kop","Anfield Road End","Main Stand","Sir Kenny Dalglish Stand"},f={"kop:W","big:N","houses:S","trees"},banners={"YOU'LL NEVER WALK ALONE","THIS IS ANFIELD"}})
C("spurs","Tottenham Hotspur","Spurs",PL,"Tottenham Hotspur Stadium",62850,"Spurs","#FFFFFF","#132257",
 {seat="#132257",shape="bowl",roof="glass",climate="london",stands={"North Stand","South Stand","West Stand","East Stand"},f={"kop:E","cockerel","screens","skyline"},banners={"TO DARE IS TO DO","COME ON YOU SPURS"}})
C("arsenal","Arsenal","Arsenal",PL,"Emirates Stadium",60704,"The Gunners","#EF0107","#FFFFFF",
 {shape="bowl",roof="glass",climate="london",stands={"North Bank","Clock End","West Stand","East Stand"},f={"clock:E","cannon","screens","skyline"},banners={"VICTORIA CONCORDIA CRESCIT","NORTH LONDON IS RED"}})
C("mancity","Manchester City","Man City",PL,"Etihad Stadium",61470,"The Citizens","#6CABDD","#1C2C5B",
 {shape="bowl",climate="northwest",stands={"North Stand","South Stand","Colin Bell Stand","East Stand"},f={"cablemasts","big:W","skyline","screens"},banners={"BLUE MOON","SUPERBIA IN PROELIO"}})
C("manutd","Manchester United","Man United",PL,"Old Trafford",74197,"The Red Devils","#DA291C","#FFFFFF",
 {shape="bowl",climate="northwest",stands={"Stretford End","East Stand","Sir Alex Ferguson Stand","Sir Bobby Charlton Stand"},f={"big:N","clock:S","railway:S","skyline"},banners={"THEATRE OF DREAMS","GLORY GLORY MAN UNITED"}})

---------------------------------------------------------------- THE FINAL
-- After Old Trafford: the Cup Final at Wembley. Cut it and the season ends;
-- then a new season starts back in League Two with a bigger pay multiplier.
C("wembley","Wembley Cup Final","Wembley","Cup Final","Wembley Stadium",90000,"The Home of Football","#E4002B","#FFFFFF",
 {seat="#C8102E",shape="bowl",roof="arch",climate="london",stands={"West End","East End","North Stand","South Stand"},f={"big:N","big:S","screens","skyline"},banners={"THE HOME OF FOOTBALL","CUP FINAL","IT'S COMING HOME"}})

Clubs.list = list -- order = the climb: League Two first, Premier League last
Clubs.count = #list
function Clubs.get(id) return Clubs[id] end
function Clubs.indexOf(id)
	for i, c in ipairs(list) do if c.id == id then return i end end
	return nil
end

return Clubs
