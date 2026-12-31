"""The nine strikers' 2026 (1 Jan to 31 Dec), checked 31 Dec 2026.
Goals, assists, games: counted match by match from FotMob's public player pages (year_stats.py): club and country, internationals with friendlies, no club friendlies.
Same totals as Yahoo/foot.mundo (Transfermarkt, 30 Dec) for Kane, Mbappe, Haaland, Raphinha, Malen, and foot.mundo for Messi. Trophies: finals in those match lists + Wikipedia honours. Awards: Wikipedia, mlssoccer.com.
Not used: Community Shield (City lost 0-3), August's Trophee des Champions (Paris lost 0-1), Supercoppa (Inter lost), Villa's Europa League (Malen left in January)."""
# key, name, short, club badge, flag, club colour, (goals, assists, games), trophies, what else
MEN=[
('harrykane','Harry Kane','Harry Kane','bayern','england','#dc052d',(56,17,57),[('bundesliga','Bundesliga'),('pokal','German Cup'),('gsuper','German|Super Cup')],['Won the Ballon d\'Or','European Golden Shoe 2025/26','Hat-trick in the German Cup final']),
('kylianmbappe','Kylian Mbappé','Mbappé','realmadrid','france','#c9b26a',(50,12,58),[],['World Cup Golden Boot: 10 goals','Champions League top scorer 2025/26','2nd in the Ballon d\'Or']),
('erlinghaaland','Erling Haaland','Haaland','mancity','norway','#6cabdd',(48,7,65),[('facup','FA Cup'),('leaguecup','League Cup')],['Premier League Golden Boot 2025/26','7 goals in 5 World Cup games','8th in the Ballon d\'Or']),
('raphinha','Raphinha','Raphinha','barcelona','brazil','#a50044',(44,11,49),[('laliga','La Liga'),('supercopa','Spanish|Super Cup')],['43 club goals, most in the top 5 leagues','30 goals in 28 La Liga games','2 goals v Real Madrid in the Super Cup final']),
('ousmanedembele','Ousmane Dembélé','Dembélé','psg','france','#1c4fb0',(28,17,57),[('cl','Champions|League'),('ligue1','Ligue 1'),('uefasuper','UEFA|Super Cup'),('interc','Inter-|continental'),('tdc','French|Super Cup')],['Scored in the Champions League final','Ligue 1 Player of the Year','7th in the Ballon d\'Or']),
('lionelmessi','Lionel Messi','Messi','intermiami_real','argentina','#f7a8c4',(41,21,50),[('campeones','Campeones Cup')],['MLS MVP and Golden Boot: 26 goals','8 goals on the way to the World Cup final','5th in the Ballon d\'Or']),
('lautaromartinez','Lautaro Martínez','Lautaro','inter','argentina','#0a5ad6',(25,14,47),[('serie_a','Serie A'),('coppaitalia','Italian Cup')],['Serie A top scorer 2025/26','Scored in the Italian Cup final','22nd in the Ballon d\'Or']),
('donyellmalen','Donyell Malen','Malen','roma','netherlands','#b5122e',(35,10,53),[],['28 Serie A goals since joining Roma','Serie A Player of the Month three times','Three Serie A hat-tricks in 2026']),
('julianalvarez','Julián Álvarez','Álvarez','atleticomadrid','argentina','#d8232a',(19,11,59),[],['Reached the World Cup final with Argentina','8 Champions League goals','Scored in the Spanish Cup final']),
]

# Mikey, 31 Dec 2026: "more random, starting with Raphinha and having Kane as the 4th player shown, and Alvarez one of the last 2"
ORDER='raphinha lautaromartinez erlinghaaland harrykane donyellmalen lionelmessi ousmanedembele julianalvarez kylianmbappe'.split()
MEN.sort(key=lambda m:ORDER.index(m[0]))
