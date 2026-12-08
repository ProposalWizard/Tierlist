# Data for the Dec 2026 batch of "winners" videos (cl.html engine). Lists written from memory and checked
# for the 2025/26 season against Wikipedia (8 Dec 2026). s = season list; yr = (first label year, kind)
# kind "season" -> 1992/93 labels from a start year list; "year" -> plain years.
S={}
def L(txt):  # "1992 Man United, 1993 Man United" -> [(1992,'Man United'),...]
    out=[]
    for part in txt.replace('\n',' ').split(','):
        part=part.strip()
        if not part:continue
        y,n=part.split(' ',1);out.append((int(y),n.strip()))
    return out
S['pl']=dict(title="PREMIER LEAGUE CHAMPIONS",end="MOST PREMIER LEAGUE TITLES",trophy="pl",kind="season",bmax=14,
 s=L("1992 Man United,1993 Man United,1994 Blackburn,1995 Man United,1996 Man United,1997 Arsenal,1998 Man United,1999 Man United,2000 Man United,2001 Arsenal,2002 Man United,2003 Arsenal,2004 Chelsea,2005 Chelsea,2006 Man United,2007 Man United,2008 Man United,2009 Chelsea,2010 Man United,2011 Man City,2012 Man United,2013 Man City,2014 Chelsea,2015 Leicester,2016 Chelsea,2017 Man City,2018 Man City,2019 Liverpool,2020 Man City,2021 Man City,2022 Man City,2023 Man City,2024 Liverpool,2025 Arsenal"),
 src="Premier League champions, 1992/93 to 2025/26.")
S['wc']=dict(title="WORLD CUP WINNERS",end="MOST WORLD CUPS",trophy="worldcup",kind="year",bmax=6,flags=1,
 s=L("1930 Uruguay,1934 Italy,1938 Italy,1950 Uruguay,1954 Germany,1958 Brazil,1962 Brazil,1966 England,1970 Brazil,1974 Germany,1978 Argentina,1982 Italy,1986 Argentina,1990 Germany,1994 Brazil,1998 France,2002 Brazil,2006 Italy,2010 Spain,2014 Germany,2018 France,2022 Argentina,2026 Spain"),
 src="FIFA World Cup winners, 1930 to 2026 (West Germany counted as Germany).")
S['euro']=dict(title="EUROS WINNERS",end="MOST EUROS",trophy="euros",kind="year",bmax=5,flags=1,
 s=L("1960 Soviet Union,1964 Spain,1968 Italy,1972 Germany,1976 Czechoslovakia,1980 Germany,1984 France,1988 Netherlands,1992 Denmark,1996 Germany,2000 France,2004 Greece,2008 Spain,2012 Spain,2016 Portugal,2020 Italy,2024 Spain"),
 src="European Championship winners, 1960 to 2024 (West Germany counted as Germany).")
S['copa']=dict(title="COPA AMERICA WINNERS",end="MOST COPA AMERICAS",trophy="copa",kind="year",bmax=16,flags=1,
 s=L("1916 Uruguay,1917 Uruguay,1919 Brazil,1920 Uruguay,1921 Argentina,1922 Brazil,1923 Uruguay,1924 Uruguay,1925 Argentina,1926 Uruguay,1927 Argentina,1929 Argentina,1935 Uruguay,1937 Argentina,1939 Peru,1941 Argentina,1942 Uruguay,1945 Argentina,1946 Argentina,1947 Argentina,1949 Brazil,1953 Paraguay,1955 Argentina,1956 Uruguay,1957 Argentina,1959 Argentina,1959 Uruguay,1963 Bolivia,1967 Uruguay,1975 Peru,1979 Paraguay,1983 Uruguay,1987 Uruguay,1989 Brazil,1991 Argentina,1993 Argentina,1995 Uruguay,1997 Brazil,1999 Brazil,2001 Colombia,2004 Brazil,2007 Brazil,2011 Uruguay,2015 Chile,2016 Chile,2019 Brazil,2021 Argentina,2024 Argentina"),
 src="Copa America winners, 1916 to 2024 (two tournaments in 1959).")
S['afcon']=dict(title="AFRICA CUP OF NATIONS WINNERS",end="MOST AFRICA CUPS",trophy="afcon",kind="year",bmax=7,flags=1,
 s=L("1957 Egypt,1959 Egypt,1962 Ethiopia,1963 Ghana,1965 Ghana,1968 DR Congo,1970 Sudan,1972 Congo,1974 DR Congo,1976 Morocco,1978 Ghana,1980 Nigeria,1982 Ghana,1984 Cameroon,1986 Egypt,1988 Cameroon,1990 Algeria,1992 Ivory Coast,1994 Nigeria,1996 South Africa,1998 Egypt,2000 Cameroon,2002 Cameroon,2004 Tunisia,2006 Egypt,2008 Egypt,2010 Egypt,2012 Zambia,2013 Nigeria,2015 Ivory Coast,2017 Cameroon,2019 Algeria,2021 Senegal,2023 Ivory Coast,2025 Senegal"),
 src="Africa Cup of Nations winners, 1957 to 2025 (Zaire counted as DR Congo; 2025 as the CAS ruling of Nov 2026).")
S['clloss']=dict(title="MOST CHAMPIONS LEAGUE FINAL DEFEATS",end="MOST FINALS LOST",trophy="heart",kind="season",bmax=8,
 s=L("1955 Reims,1956 Fiorentina,1957 Milan,1958 Reims,1959 Eintracht Frankfurt,1960 Barcelona,1961 Real Madrid,1962 Benfica,1963 Real Madrid,1964 Benfica,1965 Partizan,1966 Inter,1967 Benfica,1968 Ajax,1969 Celtic,1970 Panathinaikos,1971 Inter,1972 Juventus,1973 Atletico Madrid,1974 Leeds,1975 Saint-Etienne,1976 Monchengladbach,1977 Club Brugge,1978 Malmo,1979 Hamburg,1980 Real Madrid,1981 Bayern,1982 Juventus,1983 Roma,1984 Liverpool,1985 Barcelona,1986 Bayern,1987 Benfica,1988 Steaua,1989 Benfica,1990 Marseille,1991 Sampdoria,1992 Milan,1993 Barcelona,1994 Milan,1995 Ajax,1996 Juventus,1997 Juventus,1998 Bayern,1999 Valencia,2000 Valencia,2001 Leverkusen,2002 Juventus,2003 Monaco,2004 Milan,2005 Arsenal,2006 Liverpool,2007 Chelsea,2008 Man United,2009 Bayern,2010 Man United,2011 Bayern,2012 Dortmund,2013 Atletico Madrid,2014 Juventus,2015 Atletico Madrid,2016 Juventus,2017 Liverpool,2018 Tottenham,2019 PSG,2020 Man City,2021 Liverpool,2022 Inter,2023 Dortmund,2024 Inter,2025 Arsenal"),
 src="European Cup and Champions League final losers, 1955/56 to 2025/26.")
S['uefa']=dict(title="UEFA CUP AND EUROPA LEAGUE WINNERS",end="MOST EUROPA LEAGUES",trophy="uefa_cup",kind="season",bmax=7,
 s=L("1971 Tottenham,1972 Liverpool,1973 Feyenoord,1974 Monchengladbach,1975 Liverpool,1976 Juventus,1977 PSV,1978 Monchengladbach,1979 Eintracht Frankfurt,1980 Ipswich,1981 IFK Goteborg,1982 Anderlecht,1983 Tottenham,1984 Real Madrid,1985 Real Madrid,1986 IFK Goteborg,1987 Leverkusen,1988 Napoli,1989 Juventus,1990 Inter,1991 Ajax,1992 Juventus,1993 Inter,1994 Parma,1995 Bayern,1996 Schalke,1997 Inter,1998 Parma,1999 Galatasaray,2000 Liverpool,2001 Feyenoord,2002 Porto,2003 Valencia,2004 CSKA Moscow,2005 Sevilla,2006 Sevilla,2007 Zenit,2008 Shakhtar,2009 Atletico Madrid,2010 Porto,2011 Atletico Madrid,2012 Chelsea,2013 Sevilla,2014 Sevilla,2015 Sevilla,2016 Man United,2017 Atletico Madrid,2018 Chelsea,2019 Sevilla,2020 Villarreal,2021 Eintracht Frankfurt,2022 Sevilla,2023 Atalanta,2024 Tottenham,2025 Aston Villa"),
 src="UEFA Cup and Europa League winners, 1971/72 to 2025/26.")
S['bund']=dict(title="BUNDESLIGA CHAMPIONS",end="MOST BUNDESLIGA TITLES",trophy="bundesliga",kind="season",bmax=34,speed=.85,
 s=L("1963 Koln,1964 Werder Bremen,1965 1860 Munich,1966 Eintracht Braunschweig,1967 Nurnberg,1968 Bayern,1969 Monchengladbach,1970 Monchengladbach,1971 Bayern,1972 Bayern,1973 Bayern,1974 Monchengladbach,1975 Monchengladbach,1976 Monchengladbach,1977 Koln,1978 Hamburg,1979 Bayern,1980 Bayern,1981 Hamburg,1982 Hamburg,1983 Stuttgart,1984 Bayern,1985 Bayern,1986 Bayern,1987 Werder Bremen,1988 Bayern,1989 Bayern,1990 Kaiserslautern,1991 Stuttgart,1992 Werder Bremen,1993 Bayern,1994 Dortmund,1995 Dortmund,1996 Bayern,1997 Kaiserslautern,1998 Bayern,1999 Bayern,2000 Bayern,2001 Dortmund,2002 Bayern,2003 Werder Bremen,2004 Bayern,2005 Bayern,2006 Stuttgart,2007 Bayern,2008 Wolfsburg,2009 Bayern,2010 Dortmund,2011 Dortmund,2012 Bayern,2013 Bayern,2014 Bayern,2015 Bayern,2016 Bayern,2017 Bayern,2018 Bayern,2019 Bayern,2020 Bayern,2021 Bayern,2022 Bayern,2023 Leverkusen,2024 Bayern,2025 Bayern"),
 src="Bundesliga champions, 1963/64 to 2025/26.")
S['liga']=dict(title="LA LIGA CHAMPIONS",end="MOST LA LIGA TITLES",trophy="laliga",kind="season",bmax=36,speed=.8,
 s=L("1928 Barcelona,1929 Athletic Club,1930 Athletic Club,1931 Real Madrid,1932 Real Madrid,1933 Athletic Club,1934 Real Betis,1935 Athletic Club,1939 Atletico Madrid,1940 Atletico Madrid,1941 Valencia,1942 Athletic Club,1943 Valencia,1944 Barcelona,1945 Sevilla,1946 Valencia,1947 Barcelona,1948 Barcelona,1949 Atletico Madrid,1950 Atletico Madrid,1951 Barcelona,1952 Barcelona,1953 Real Madrid,1954 Real Madrid,1955 Athletic Club,1956 Real Madrid,1957 Real Madrid,1958 Barcelona,1959 Barcelona,1960 Real Madrid,1961 Real Madrid,1962 Real Madrid,1963 Real Madrid,1964 Real Madrid,1965 Atletico Madrid,1966 Real Madrid,1967 Real Madrid,1968 Real Madrid,1969 Atletico Madrid,1970 Valencia,1971 Real Madrid,1972 Atletico Madrid,1973 Barcelona,1974 Real Madrid,1975 Real Madrid,1976 Atletico Madrid,1977 Real Madrid,1978 Real Madrid,1979 Real Madrid,1980 Real Sociedad,1981 Real Sociedad,1982 Athletic Club,1983 Athletic Club,1984 Barcelona,1985 Real Madrid,1986 Real Madrid,1987 Real Madrid,1988 Real Madrid,1989 Real Madrid,1990 Barcelona,1991 Barcelona,1992 Barcelona,1993 Barcelona,1994 Real Madrid,1995 Atletico Madrid,1996 Real Madrid,1997 Barcelona,1998 Barcelona,1999 Deportivo,2000 Real Madrid,2001 Valencia,2002 Real Madrid,2003 Valencia,2004 Barcelona,2005 Barcelona,2006 Real Madrid,2007 Real Madrid,2008 Barcelona,2009 Barcelona,2010 Barcelona,2011 Real Madrid,2012 Barcelona,2013 Atletico Madrid,2014 Barcelona,2015 Barcelona,2016 Real Madrid,2017 Barcelona,2018 Barcelona,2019 Real Madrid,2020 Atletico Madrid,2021 Real Madrid,2022 Barcelona,2023 Real Madrid,2024 Barcelona,2025 Barcelona"),
 src="La Liga champions, 1929 to 2025/26.")
S['seriea']=dict(title="SERIE A CHAMPIONS",end="MOST SERIE A TITLES",trophy="serie_a",kind="season",bmax=34,speed=.8,
 s=L("1929 Inter,1930 Juventus,1931 Juventus,1932 Juventus,1933 Juventus,1934 Juventus,1935 Bologna,1936 Bologna,1937 Inter,1938 Bologna,1939 Inter,1940 Bologna,1941 Roma,1942 Torino,1945 Torino,1946 Torino,1947 Torino,1948 Torino,1949 Juventus,1950 Milan,1951 Juventus,1952 Inter,1953 Inter,1954 Milan,1955 Fiorentina,1956 Milan,1957 Juventus,1958 Milan,1959 Juventus,1960 Juventus,1961 Milan,1962 Inter,1963 Bologna,1964 Inter,1965 Inter,1966 Juventus,1967 Milan,1968 Fiorentina,1969 Cagliari,1970 Inter,1971 Juventus,1972 Juventus,1973 Lazio,1974 Juventus,1975 Torino,1976 Juventus,1977 Juventus,1978 Milan,1979 Inter,1980 Juventus,1981 Juventus,1982 Roma,1983 Juventus,1984 Verona,1985 Juventus,1986 Napoli,1987 Milan,1988 Inter,1989 Napoli,1990 Sampdoria,1991 Milan,1992 Milan,1993 Milan,1994 Juventus,1995 Milan,1996 Juventus,1997 Juventus,1998 Milan,1999 Lazio,2000 Roma,2001 Juventus,2002 Juventus,2003 Milan,2005 Inter,2006 Inter,2007 Inter,2008 Inter,2009 Inter,2010 Milan,2011 Juventus,2012 Juventus,2013 Juventus,2014 Juventus,2015 Juventus,2016 Juventus,2017 Juventus,2018 Juventus,2019 Juventus,2020 Inter,2021 Milan,2022 Napoli,2023 Inter,2024 Napoli,2025 Inter"),
 src="Serie A champions in the single-table era, 1929/30 to 2025/26 (2004/05 title not awarded).")
S['facup']=dict(title="FA CUP WINNERS",end="MOST FA CUPS",trophy="facup",kind="season",bmax=14,speed=.72,
 s=L("1871 Wanderers,1872 Wanderers,1873 Oxford University,1874 Royal Engineers,1875 Wanderers,1876 Wanderers,1877 Wanderers,1878 Old Etonians,1879 Clapham Rovers,1880 Old Carthusians,1881 Old Etonians,1882 Blackburn Olympic,1883 Blackburn Rovers,1884 Blackburn Rovers,1885 Blackburn Rovers,1886 Aston Villa,1887 West Brom,1888 Preston,1889 Blackburn Rovers,1890 Blackburn Rovers,1891 West Brom,1892 Wolves,1893 Notts County,1894 Aston Villa,1895 Sheffield Wednesday,1896 Aston Villa,1897 Nottingham Forest,1898 Sheffield United,1899 Bury,1900 Tottenham,1901 Sheffield United,1902 Bury,1903 Man City,1904 Aston Villa,1905 Everton,1906 Sheffield Wednesday,1907 Wolves,1908 Man United,1909 Newcastle,1910 Bradford City,1911 Barnsley,1912 Aston Villa,1913 Burnley,1914 Sheffield United,1919 Aston Villa,1920 Tottenham,1921 Huddersfield,1922 Bolton,1923 Newcastle,1924 Sheffield United,1925 Bolton,1926 Cardiff,1927 Blackburn Rovers,1928 Bolton,1929 Arsenal,1930 West Brom,1931 Newcastle,1932 Everton,1933 Man City,1934 Sheffield Wednesday,1935 Arsenal,1936 Sunderland,1937 Preston,1938 Portsmouth,1945 Derby,1946 Charlton,1947 Man United,1948 Wolves,1949 Arsenal,1950 Newcastle,1951 Newcastle,1952 Blackpool,1953 West Brom,1954 Newcastle,1955 Man City,1956 Aston Villa,1957 Bolton,1958 Nottingham Forest,1959 Wolves,1960 Tottenham,1961 Tottenham,1962 Man United,1963 West Ham,1964 Liverpool,1965 Everton,1966 Tottenham,1967 West Brom,1968 Man City,1969 Chelsea,1970 Arsenal,1971 Leeds,1972 Sunderland,1973 Liverpool,1974 West Ham,1975 Southampton,1976 Man United,1977 Ipswich,1978 Arsenal,1979 West Ham,1980 Tottenham,1981 Tottenham,1982 Man United,1983 Everton,1984 Man United,1985 Liverpool,1986 Coventry,1987 Wimbledon,1988 Liverpool,1989 Man United,1990 Tottenham,1991 Liverpool,1992 Arsenal,1993 Man United,1994 Everton,1995 Man United,1996 Chelsea,1997 Arsenal,1998 Man United,1999 Chelsea,2000 Liverpool,2001 Arsenal,2002 Arsenal,2003 Man United,2004 Arsenal,2005 Liverpool,2006 Chelsea,2007 Portsmouth,2008 Chelsea,2009 Chelsea,2010 Man City,2011 Chelsea,2012 Wigan,2013 Arsenal,2014 Arsenal,2015 Man United,2016 Arsenal,2017 Chelsea,2018 Man City,2019 Arsenal,2020 Leicester,2021 Liverpool,2022 Man City,2023 Man United,2024 Crystal Palace,2025 Man City"),
 src="FA Cup winners, 1871/72 to 2025/26.")
S['eng']=dict(title="ENGLISH CHAMPIONS SINCE 1888",end="MOST LEAGUE TITLES",trophy="pl",kind="season",bmax=20,speed=.72,
 s=L("1888 Preston,1889 Preston,1890 Everton,1891 Sunderland,1892 Sunderland,1893 Aston Villa,1894 Sunderland,1895 Aston Villa,1896 Aston Villa,1897 Sheffield United,1898 Aston Villa,1899 Aston Villa,1900 Liverpool,1901 Sunderland,1902 Sheffield Wednesday,1903 Sheffield Wednesday,1904 Newcastle,1905 Liverpool,1906 Newcastle,1907 Man United,1908 Newcastle,1909 Aston Villa,1910 Man United,1911 Blackburn Rovers,1912 Sunderland,1913 Blackburn Rovers,1914 Everton,1919 West Brom,1920 Burnley,1921 Liverpool,1922 Liverpool,1923 Huddersfield,1924 Huddersfield,1925 Huddersfield,1926 Newcastle,1927 Everton,1928 Sheffield Wednesday,1929 Sheffield Wednesday,1930 Arsenal,1931 Everton,1932 Arsenal,1933 Arsenal,1934 Arsenal,1935 Sunderland,1936 Man City,1937 Arsenal,1938 Everton,1946 Liverpool,1947 Arsenal,1948 Portsmouth,1949 Portsmouth,1950 Tottenham,1951 Man United,1952 Arsenal,1953 Wolves,1954 Chelsea,1955 Man United,1956 Man United,1957 Wolves,1958 Wolves,1959 Burnley,1960 Tottenham,1961 Ipswich,1962 Everton,1963 Liverpool,1964 Man United,1965 Liverpool,1966 Man United,1967 Man City,1968 Leeds,1969 Everton,1970 Arsenal,1971 Derby,1972 Liverpool,1973 Leeds,1974 Derby,1975 Liverpool,1976 Liverpool,1977 Nottingham Forest,1978 Liverpool,1979 Liverpool,1980 Aston Villa,1981 Liverpool,1982 Liverpool,1983 Liverpool,1984 Everton,1985 Liverpool,1986 Everton,1987 Liverpool,1988 Arsenal,1989 Liverpool,1990 Arsenal,1991 Leeds,1992 Man United,1993 Man United,1994 Blackburn Rovers,1995 Man United,1996 Man United,1997 Arsenal,1998 Man United,1999 Man United,2000 Man United,2001 Arsenal,2002 Man United,2003 Arsenal,2004 Chelsea,2005 Chelsea,2006 Man United,2007 Man United,2008 Man United,2009 Chelsea,2010 Man United,2011 Man City,2012 Man United,2013 Man City,2014 Chelsea,2015 Leicester,2016 Chelsea,2017 Man City,2018 Man City,2019 Liverpool,2020 Man City,2021 Man City,2022 Man City,2023 Man City,2024 Liverpool,2025 Arsenal"),
 src="English top-flight champions, 1888/89 to 2025/26.")
S['cwc']=dict(title="CLUB WORLD CHAMPIONS",end="MOST WORLD TITLES",trophy="cwc",kind="year",bmax=9,
 s=L("1960 Real Madrid,1961 Penarol,1962 Santos,1963 Santos,1964 Inter,1965 Inter,1966 Penarol,1967 Racing Club,1968 Estudiantes,1969 Milan,1970 Feyenoord,1971 Nacional,1972 Ajax,1973 Independiente,1974 Atletico Madrid,1976 Bayern,1977 Boca Juniors,1979 Olimpia,1980 Nacional,1981 Flamengo,1982 Penarol,1983 Gremio,1984 Independiente,1985 Juventus,1986 River Plate,1987 Porto,1988 Nacional,1989 Milan,1990 Milan,1991 Red Star,1992 Sao Paulo,1993 Sao Paulo,1994 Velez Sarsfield,1995 Ajax,1996 Juventus,1997 Dortmund,1998 Real Madrid,1999 Man United,2000 Corinthians,2000 Boca Juniors,2001 Bayern,2002 Real Madrid,2003 Boca Juniors,2004 Porto,2005 Sao Paulo,2006 Internacional,2007 Milan,2008 Man United,2009 Barcelona,2010 Inter,2011 Barcelona,2012 Corinthians,2013 Bayern,2014 Real Madrid,2015 Barcelona,2016 Real Madrid,2017 Real Madrid,2018 Real Madrid,2019 Liverpool,2020 Bayern,2021 Chelsea,2022 Real Madrid,2023 Man City,2024 Real Madrid,2025 Chelsea,2025 PSG"),
 src="Intercontinental Cup and FIFA Club World Cup winners, 1960 to 2025 (both in 2000 and 2025).")
S['gglove']=dict(title="PREMIER LEAGUE GOLDEN GLOVE",end="MOST GOLDEN GLOVES",trophy="glove",kind="season",bmax=7,
 s=L("2004 Chelsea|Petr Cech,2005 Liverpool|Pepe Reina,2006 Liverpool|Pepe Reina,2007 Liverpool|Pepe Reina,2008 Man United|Edwin van der Sar,2009 Chelsea|Petr Cech,2010 Man City|Joe Hart,2011 Man City|Joe Hart,2012 Man City|Joe Hart,2013 Chelsea|Petr Cech,2014 Man City|Joe Hart,2015 Arsenal|Petr Cech,2016 Chelsea|Thibaut Courtois,2017 Man United|David de Gea,2018 Liverpool|Alisson,2019 Man City|Ederson,2020 Man City|Ederson,2021 Liverpool|Alisson,2021 Man City|Ederson,2022 Man United|David de Gea,2023 Arsenal|David Raya,2024 Arsenal|David Raya,2024 Nottingham Forest|Matz Sels,2025 Arsenal|David Raya"),
 src="Premier League Golden Glove winners, 2004/05 to 2025/26 (2021/22 and 2024/25 shared).")
S['pots']=dict(title="PREMIER LEAGUE PLAYER OF THE SEASON",end="MOST PLAYER OF THE SEASONS",trophy="pots",kind="season",bmax=6,
 s=L("1994 Blackburn|Alan Shearer,1995 Man United|Peter Schmeichel,1996 Middlesbrough|Juninho,1997 Arsenal|Dennis Bergkamp,1998 Tottenham|David Ginola,1999 Sunderland|Kevin Phillips,2000 Man United|Teddy Sheringham,2001 Arsenal|Robert Pires,2002 Man United|Ruud van Nistelrooy,2003 Arsenal|Thierry Henry,2004 Chelsea|Frank Lampard,2005 Chelsea|John Terry,2006 Man United|Cristiano Ronaldo,2007 Man United|Cristiano Ronaldo,2008 Man United|Nemanja Vidic,2009 Man United|Wayne Rooney,2010 Man United|Nemanja Vidic,2011 Man City|Vincent Kompany,2012 Tottenham|Gareth Bale,2013 Liverpool|Luis Suarez,2014 Chelsea|Eden Hazard,2015 Leicester|Jamie Vardy,2016 Chelsea|N'Golo Kante,2017 Liverpool|Mohamed Salah,2018 Liverpool|Virgil van Dijk,2019 Man City|Kevin De Bruyne,2020 Man City|Ruben Dias,2021 Man City|Kevin De Bruyne,2022 Man City|Erling Haaland,2023 Man City|Phil Foden,2024 Liverpool|Mohamed Salah,2025 Man United|Bruno Fernandes"),
 src="Premier League Player of the Season, 1994/95 to 2025/26, counted for the club.")
S['wcboot']=dict(title="WORLD CUP GOLDEN BOOT",end="MOST GOLDEN BOOTS",trophy="boot",kind="year",bmax=4,flags=1,
 s=L("1930 Argentina|Guillermo Stabile,1934 Czechoslovakia|Oldrich Nejedly,1938 Brazil|Leonidas,1950 Brazil|Ademir,1954 Hungary|Sandor Kocsis,1958 France|Just Fontaine,1962 Brazil|Garrincha and Vava,1966 Portugal|Eusebio,1970 Germany|Gerd Muller,1974 Poland|Grzegorz Lato,1978 Argentina|Mario Kempes,1982 Italy|Paolo Rossi,1986 England|Gary Lineker,1990 Italy|Toto Schillaci,1994 Russia|Oleg Salenko,1994 Bulgaria|Hristo Stoichkov,1998 Croatia|Davor Suker,2002 Brazil|Ronaldo,2006 Germany|Miroslav Klose,2010 Germany|Thomas Muller,2014 Colombia|James Rodriguez,2018 England|Harry Kane,2022 France|Kylian Mbappe,2026 France|Kylian Mbappe"),
 src="World Cup top scorers, 1930 to 2026, counted for the country (1962 six-way tie: Brazil's two counted once; 1994 shared).")
# 5 more of Claude's choice
S['lcup']=dict(title="LEAGUE CUP WINNERS",end="MOST LEAGUE CUPS",trophy="leaguecup",kind="season",bmax=10,
 s=L("1960 Aston Villa,1961 Norwich,1962 Birmingham,1963 Leicester,1964 Chelsea,1965 West Brom,1966 QPR,1967 Leeds,1968 Swindon,1969 Man City,1970 Tottenham,1971 Stoke,1972 Tottenham,1973 Wolves,1974 Aston Villa,1975 Man City,1976 Aston Villa,1977 Nottingham Forest,1978 Nottingham Forest,1979 Wolves,1980 Liverpool,1981 Liverpool,1982 Liverpool,1983 Liverpool,1984 Norwich,1985 Oxford United,1986 Arsenal,1987 Luton,1988 Nottingham Forest,1989 Nottingham Forest,1990 Sheffield Wednesday,1991 Man United,1992 Arsenal,1993 Aston Villa,1994 Liverpool,1995 Aston Villa,1996 Leicester,1997 Chelsea,1998 Leicester,1999 Tottenham,2000 Liverpool,2001 Blackburn Rovers,2002 Liverpool,2003 Chelsea,2004 Man United,2005 Man United,2006 Chelsea,2007 Tottenham,2008 Man United,2009 Man United,2010 Birmingham,2011 Liverpool,2012 Swansea,2013 Man City,2014 Chelsea,2015 Man City,2016 Man United,2017 Man City,2018 Man City,2019 Man City,2020 Man City,2021 Liverpool,2022 Man United,2023 Liverpool,2024 Newcastle,2025 Man City"),
 src="League Cup winners, 1960/61 to 2025/26.")
S['libert']=dict(title="COPA LIBERTADORES WINNERS",end="MOST LIBERTADORES",trophy="libert",kind="year",bmax=7,
 s=L("1960 Penarol,1961 Penarol,1962 Santos,1963 Santos,1964 Independiente,1965 Independiente,1966 Penarol,1967 Racing Club,1968 Estudiantes,1969 Estudiantes,1970 Estudiantes,1971 Nacional,1972 Independiente,1973 Independiente,1974 Independiente,1975 Independiente,1976 Cruzeiro,1977 Boca Juniors,1978 Boca Juniors,1979 Olimpia,1980 Nacional,1981 Flamengo,1982 Penarol,1983 Gremio,1984 Independiente,1985 Argentinos Juniors,1986 River Plate,1987 Penarol,1988 Nacional,1989 Atletico Nacional,1990 Olimpia,1991 Colo-Colo,1992 Sao Paulo,1993 Sao Paulo,1994 Velez Sarsfield,1995 Gremio,1996 River Plate,1997 Cruzeiro,1998 Vasco da Gama,1999 Palmeiras,2000 Boca Juniors,2001 Boca Juniors,2002 Olimpia,2003 Boca Juniors,2004 Once Caldas,2005 Sao Paulo,2006 Internacional,2007 Boca Juniors,2008 LDU Quito,2009 Estudiantes,2010 Internacional,2011 Santos,2012 Corinthians,2013 Atletico Mineiro,2014 San Lorenzo,2015 River Plate,2016 Atletico Nacional,2017 Gremio,2018 River Plate,2019 Flamengo,2020 Palmeiras,2021 Palmeiras,2022 Flamengo,2023 Fluminense,2024 Botafogo,2025 Flamengo"),
 src="Copa Libertadores winners, 1960 to 2025.")
S['ered']=dict(title="EREDIVISIE CHAMPIONS",end="MOST EREDIVISIE TITLES",trophy="ligue1",kind="season",bmax=30,speed=.85,
 s=L("1956 Ajax,1957 DOS,1958 Sparta Rotterdam,1959 Ajax,1960 Feyenoord,1961 Feyenoord,1962 PSV,1963 DWS,1964 Feyenoord,1965 Ajax,1966 Ajax,1967 Ajax,1968 Ajax,1969 Feyenoord,1970 Ajax,1971 Feyenoord,1972 Ajax,1973 Ajax,1974 Feyenoord,1975 PSV,1976 PSV,1977 Ajax,1978 PSV,1979 Ajax,1980 AZ,1981 Ajax,1982 Ajax,1983 Feyenoord,1984 Ajax,1985 PSV,1986 PSV,1987 PSV,1988 PSV,1989 PSV,1990 Ajax,1991 PSV,1992 PSV,1993 Feyenoord,1994 Ajax,1995 Ajax,1996 Ajax,1997 PSV,1998 Ajax,1999 Feyenoord,2000 PSV,2001 PSV,2002 Ajax,2003 PSV,2004 Ajax,2005 PSV,2006 PSV,2007 PSV,2008 AZ,2009 Twente,2010 Ajax,2011 Ajax,2012 Ajax,2013 Ajax,2014 PSV,2015 PSV,2016 Feyenoord,2017 PSV,2018 Ajax,2020 Ajax,2021 Ajax,2022 Feyenoord,2023 PSV,2024 PSV,2025 PSV"),
 src="Eredivisie champions, 1956/57 to 2025/26 (2019/20 not awarded).")
S['ligue1']=dict(title="LIGUE 1 CHAMPIONS",end="MOST LIGUE 1 TITLES",trophy="ligue1",kind="season",bmax=13,speed=.85,
 s=L("1932 Lille,1933 Sete,1934 Sochaux,1935 Racing Paris,1936 Marseille,1937 Sochaux,1938 Sete,1945 Lille,1946 Lille,1947 Roubaix-Tourcoing,1948 Marseille,1949 Bordeaux,1950 Nice,1951 Nice,1952 Reims,1953 Lille,1954 Nice,1955 Reims,1956 Saint-Etienne,1957 Reims,1958 Nice,1959 Reims,1960 Monaco,1961 Reims,1962 Monaco,1963 Saint-Etienne,1964 Nantes,1965 Nantes,1966 Saint-Etienne,1967 Saint-Etienne,1968 Saint-Etienne,1969 Saint-Etienne,1970 Marseille,1971 Marseille,1972 Nantes,1973 Saint-Etienne,1974 Saint-Etienne,1975 Saint-Etienne,1976 Nantes,1977 Monaco,1978 Strasbourg,1979 Nantes,1980 Saint-Etienne,1981 Monaco,1982 Nantes,1983 Bordeaux,1984 Bordeaux,1985 Nantes,1986 Bordeaux,1987 Monaco,1988 Marseille,1989 Marseille,1990 Marseille,1991 Marseille,1993 PSG,1994 Nantes,1995 Auxerre,1996 Monaco,1997 Lens,1998 Bordeaux,1999 Monaco,2000 Nantes,2001 Lyon,2002 Lyon,2003 Lyon,2004 Lyon,2005 Lyon,2006 Lyon,2007 Lyon,2008 Bordeaux,2009 Marseille,2010 Lille,2011 Montpellier,2012 PSG,2013 PSG,2014 PSG,2015 PSG,2016 Monaco,2017 PSG,2018 PSG,2019 PSG,2020 Lille,2021 PSG,2022 PSG,2023 PSG,2024 PSG,2025 PSG"),
 src="French champions, 1932/33 to 2025/26 (1992/93 title stripped).")
S['spl']=dict(title="SCOTTISH CHAMPIONS SINCE 1998",end="MOST SCOTTISH TITLES",trophy="ligue1",kind="season",bmax=22,
 s=L("1998 Rangers,1999 Rangers,2000 Celtic,2001 Celtic,2002 Rangers,2003 Rangers,2004 Celtic,2005 Rangers,2006 Celtic,2007 Celtic,2008 Celtic,2009 Rangers,2010 Rangers,2011 Celtic,2012 Celtic,2013 Celtic,2014 Celtic,2015 Celtic,2016 Celtic,2017 Celtic,2018 Celtic,2019 Celtic,2020 Rangers,2021 Celtic,2022 Celtic,2023 Celtic,2024 Celtic,2025 Celtic"),
 src="Scottish top-flight champions, 1998/99 to 2025/26.")
# Ballon d'Or, from data/ballondor (ballondor.com) + 2026 (Wikipedia, 8 Dec 2026). A split year counts for the club he was at when it was awarded.
import json as _j,os as _o
_r=_j.load(open(_o.path.join(_o.path.dirname(_o.path.abspath(__file__)),'..','..','..','data','ballondor','rankings.json')))
_CL={'FC Barcelona':'Barcelona','Manchester United':'Man United','AC Milan':'Milan','Bayern Munich':'Bayern','Ajax Amsterdam':'Ajax','Borussia Monchengladbach':'Monchengladbach','Inter Milan':'Inter','Paris Saint-Germain':'PSG','Manchester City':'Man City','Borussia Dortmund':'Dortmund'}
_NAT={'USSR':'Soviet Union','West Germany':'Germany','Czech Republic':'Czechia','Northern Ireland':'Northern Ireland'}
_bc=[];_bp=[]
for _y in sorted(_r):
    if not _r[_y]:continue
    _w=[x for x in _r[_y] if x[0]=='1'][0];_name=' '.join(_w[1:-2]);_club=_CL.get(_w[-2].split('/')[-1],_w[-2].split('/')[-1])
    _bc.append((int(_y),_club+'|'+_name));_bp.append((int(_y),_name+'|'+_NAT.get(_w[-1],_w[-1])))
_bc.append((2026,'Bayern|Harry Kane'));_bp.append((2026,'Harry Kane|England'))
S['bdoclub']=dict(title="BALLON D'OR BY CLUB",end="MOST BALLON D'ORS",trophy="ballon",kind="year",bmax=12,s=_bc,
 src="Ballon d'Or winners 1956 to 2026 (ballondor.com; 2026 Wikipedia). No award in 2020.")
S['bdo']=dict(title="BALLON D'OR WINNERS",end="MOST BALLON D'ORS",trophy="ballon",kind="year",bmax=8,s=_bp,players=1,
 src="Ballon d'Or winners 1956 to 2026 (ballondor.com; 2026 Wikipedia). No award in 2020.")
# Lists from Wikipedia (8 Dec 2026, via fetch). Counted for the club the player was at that season.
def W(txt):
    out=[]
    for ln in txt.strip().split('\n'):
        y,p,c=[x.strip() for x in ln.split('|')];out.append((int(y[:4]),c+'|'+p))
    return out
S['clscorer']=dict(title="CHAMPIONS LEAGUE TOP SCORER",end="MOST TOP SCORERS",trophy="boot",kind="season",bmax=8,src="Champions League top scorers 1992/93 to 2025/26 by club (ties: every player counts). Wikipedia.",s=W("""
1992|Romario|PSV
1993|Ronald Koeman|Barcelona
1994|George Weah|PSG
1995|Jari Litmanen|Ajax
1996|Milinko Pantic|Atletico Madrid
1997|Alessandro Del Piero|Juventus
1998|Andriy Shevchenko|Dynamo Kyiv
1998|Dwight Yorke|Man United
1999|Mario Jardel|Porto
1999|Rivaldo|Barcelona
1999|Raul|Real Madrid
2000|Raul|Real Madrid
2001|Ruud van Nistelrooy|Man United
2002|Ruud van Nistelrooy|Man United
2003|Fernando Morientes|Monaco
2004|Ruud van Nistelrooy|Man United
2005|Andriy Shevchenko|Milan
2006|Kaka|Milan
2007|Cristiano Ronaldo|Man United
2008|Lionel Messi|Barcelona
2009|Lionel Messi|Barcelona
2010|Lionel Messi|Barcelona
2011|Lionel Messi|Barcelona
2012|Cristiano Ronaldo|Real Madrid
2013|Cristiano Ronaldo|Real Madrid
2014|Neymar|Barcelona
2014|Cristiano Ronaldo|Real Madrid
2014|Lionel Messi|Barcelona
2015|Cristiano Ronaldo|Real Madrid
2016|Cristiano Ronaldo|Real Madrid
2017|Cristiano Ronaldo|Real Madrid
2018|Lionel Messi|Barcelona
2019|Robert Lewandowski|Bayern
2020|Erling Haaland|Dortmund
2021|Karim Benzema|Real Madrid
2022|Erling Haaland|Man City
2023|Harry Kane|Bayern
2023|Kylian Mbappe|PSG
2024|Serhou Guirassy|Dortmund
2024|Raphinha|Barcelona
2025|Kylian Mbappe|Real Madrid"""))
S['pichichi']=dict(title="LA LIGA TOP SCORER (PICHICHI)",end="MOST PICHICHIS",trophy="boot",kind="season",bmax=30,speed=.85,src="Pichichi winners 1928/29 to 2025/26 by club (ties: every player counts). Wikipedia.",s=W("""
1928|Paco Bienzobas|Real Sociedad
1929|Guillermo Gorostiza|Athletic Club
1930|Bata|Athletic Club
1931|Guillermo Gorostiza|Athletic Club
1932|Manuel Olivares|Real Madrid
1933|Isidro Langara|Oviedo
1934|Isidro Langara|Oviedo
1935|Isidro Langara|Oviedo
1939|Victorio Unamuno|Athletic Club
1940|Pruden|Atletico Madrid
1941|Mundo|Valencia
1942|Mariano Martin|Barcelona
1943|Mundo|Valencia
1944|Telmo Zarra|Athletic Club
1945|Telmo Zarra|Athletic Club
1946|Telmo Zarra|Athletic Club
1947|Pahino|Celta Vigo
1948|Cesar Rodriguez|Barcelona
1949|Telmo Zarra|Athletic Club
1950|Telmo Zarra|Athletic Club
1951|Pahino|Real Madrid
1952|Telmo Zarra|Athletic Club
1953|Alfredo Di Stefano|Real Madrid
1954|Juan Arza|Sevilla
1955|Alfredo Di Stefano|Real Madrid
1956|Alfredo Di Stefano|Real Madrid
1957|Ricardo Alos|Valencia
1957|Manuel Badenes|Valladolid
1957|Alfredo Di Stefano|Real Madrid
1958|Alfredo Di Stefano|Real Madrid
1959|Ferenc Puskas|Real Madrid
1960|Ferenc Puskas|Real Madrid
1961|Juan Seminario|Zaragoza
1962|Ferenc Puskas|Real Madrid
1963|Ferenc Puskas|Real Madrid
1964|Cayetano Re|Barcelona
1965|Vava|Elche
1966|Waldo|Valencia
1967|Fidel Uriarte|Athletic Club
1968|Amancio|Real Madrid
1968|Jose Eulogio Garate|Atletico Madrid
1969|Amancio|Real Madrid
1969|Luis Aragones|Atletico Madrid
1969|Jose Eulogio Garate|Atletico Madrid
1970|Jose Eulogio Garate|Atletico Madrid
1970|Carles Rexach|Barcelona
1971|Enrique Porta|Granada
1972|Marianin|Oviedo
1973|Quini|Sporting Gijon
1974|Carlos|Athletic Club
1975|Quini|Sporting Gijon
1976|Mario Kempes|Valencia
1977|Mario Kempes|Valencia
1978|Hans Krankl|Barcelona
1979|Quini|Sporting Gijon
1980|Quini|Barcelona
1981|Quini|Barcelona
1982|Hipolito Rincon|Real Betis
1983|Jorge da Silva|Valladolid
1983|Juanito|Real Madrid
1984|Hugo Sanchez|Atletico Madrid
1985|Hugo Sanchez|Real Madrid
1986|Hugo Sanchez|Real Madrid
1987|Hugo Sanchez|Real Madrid
1988|Baltasar|Atletico Madrid
1989|Hugo Sanchez|Real Madrid
1990|Emilio Butragueno|Real Madrid
1991|Manolo|Atletico Madrid
1992|Bebeto|Deportivo
1993|Romario|Barcelona
1994|Ivan Zamorano|Real Madrid
1995|Juan Antonio Pizzi|Tenerife
1996|Ronaldo|Barcelona
1997|Christian Vieri|Atletico Madrid
1998|Raul|Real Madrid
1999|Salva|Racing Santander
2000|Raul|Real Madrid
2001|Diego Tristan|Deportivo
2002|Roy Makaay|Deportivo
2003|Ronaldo|Real Madrid
2004|Diego Forlan|Villarreal
2005|Samuel Eto'o|Barcelona
2006|Ruud van Nistelrooy|Real Madrid
2007|Dani Guiza|Mallorca
2008|Diego Forlan|Atletico Madrid
2009|Lionel Messi|Barcelona
2010|Cristiano Ronaldo|Real Madrid
2011|Lionel Messi|Barcelona
2012|Lionel Messi|Barcelona
2013|Cristiano Ronaldo|Real Madrid
2014|Cristiano Ronaldo|Real Madrid
2015|Luis Suarez|Barcelona
2016|Lionel Messi|Barcelona
2017|Lionel Messi|Barcelona
2018|Lionel Messi|Barcelona
2019|Lionel Messi|Barcelona
2020|Lionel Messi|Barcelona
2021|Karim Benzema|Real Madrid
2022|Robert Lewandowski|Barcelona
2023|Artem Dovbyk|Girona
2024|Kylian Mbappe|Real Madrid
2025|Kylian Mbappe|Real Madrid"""))
S['capo']=dict(title="SERIE A TOP SCORER",end="MOST CAPOCANNONIERI",trophy="boot",kind="season",bmax=18,speed=.85,src="Serie A top scorers 1929/30 to 2025/26 by club (ties: every player counts; 1943-45 not played). Wikipedia.",s=W("""
1929|Giuseppe Meazza|Inter
1930|Rodolfo Volk|Roma
1931|Angelo Schiavio|Bologna
1931|Pedro Petrone|Fiorentina
1932|Felice Borel|Juventus
1933|Felice Borel|Juventus
1934|Enrique Guaita|Roma
1935|Giuseppe Meazza|Inter
1936|Silvio Piola|Lazio
1937|Giuseppe Meazza|Inter
1938|Aldo Boffi|Milan
1938|Ettore Puricelli|Bologna
1939|Aldo Boffi|Milan
1940|Ettore Puricelli|Bologna
1941|Aldo Boffi|Milan
1942|Silvio Piola|Lazio
1945|Guglielmo Gabetto|Torino
1946|Valentino Mazzola|Torino
1947|Giampiero Boniperti|Juventus
1948|Istvan Nyers|Inter
1949|Gunnar Nordahl|Milan
1950|Gunnar Nordahl|Milan
1951|John Hansen|Juventus
1952|Gunnar Nordahl|Milan
1953|Gunnar Nordahl|Milan
1954|Gunnar Nordahl|Milan
1955|Gino Pivatelli|Bologna
1956|Dino da Costa|Roma
1957|John Charles|Juventus
1958|Antonio Angelillo|Inter
1959|Omar Sivori|Juventus
1960|Sergio Brighenti|Sampdoria
1961|Jose Altafini|Milan
1961|Aurelio Milani|Fiorentina
1962|Harald Nielsen|Bologna
1962|Pedro Manfredini|Roma
1963|Harald Nielsen|Bologna
1964|Sandro Mazzola|Inter
1964|Alberto Orlando|Fiorentina
1965|Luis Vinicio|Vicenza
1966|Gigi Riva|Cagliari
1967|Pierino Prati|Milan
1968|Gigi Riva|Cagliari
1969|Gigi Riva|Cagliari
1970|Roberto Boninsegna|Inter
1971|Roberto Boninsegna|Inter
1972|Giuseppe Savoldi|Bologna
1972|Paolino Pulici|Torino
1972|Gianni Rivera|Milan
1973|Giorgio Chinaglia|Lazio
1974|Paolino Pulici|Torino
1975|Paolino Pulici|Torino
1976|Francesco Graziani|Torino
1977|Paolo Rossi|Vicenza
1978|Bruno Giordano|Lazio
1979|Roberto Bettega|Juventus
1980|Roberto Pruzzo|Roma
1981|Roberto Pruzzo|Roma
1982|Michel Platini|Juventus
1983|Michel Platini|Juventus
1984|Michel Platini|Juventus
1985|Roberto Pruzzo|Roma
1986|Pietro Paolo Virdis|Milan
1987|Diego Maradona|Napoli
1988|Aldo Serena|Inter
1989|Marco van Basten|Milan
1990|Gianluca Vialli|Sampdoria
1991|Marco van Basten|Milan
1992|Giuseppe Signori|Lazio
1993|Giuseppe Signori|Lazio
1994|Gabriel Batistuta|Fiorentina
1995|Igor Protti|Bari
1995|Giuseppe Signori|Lazio
1996|Filippo Inzaghi|Atalanta
1997|Oliver Bierhoff|Udinese
1998|Marcio Amoroso|Udinese
1999|Andriy Shevchenko|Milan
2000|Hernan Crespo|Lazio
2001|David Trezeguet|Juventus
2001|Dario Hubner|Piacenza
2002|Christian Vieri|Inter
2003|Andriy Shevchenko|Milan
2004|Cristiano Lucarelli|Livorno
2005|Luca Toni|Fiorentina
2006|Francesco Totti|Roma
2007|Alessandro Del Piero|Juventus
2008|Zlatan Ibrahimovic|Inter
2009|Antonio Di Natale|Udinese
2010|Antonio Di Natale|Udinese
2011|Zlatan Ibrahimovic|Milan
2012|Edinson Cavani|Napoli
2013|Ciro Immobile|Torino
2014|Mauro Icardi|Inter
2014|Luca Toni|Verona
2015|Gonzalo Higuain|Napoli
2016|Edin Dzeko|Roma
2017|Mauro Icardi|Inter
2017|Ciro Immobile|Lazio
2018|Fabio Quagliarella|Sampdoria
2019|Ciro Immobile|Lazio
2020|Cristiano Ronaldo|Juventus
2021|Ciro Immobile|Lazio
2022|Victor Osimhen|Napoli
2023|Lautaro Martinez|Inter
2024|Mateo Retegui|Atalanta
2025|Lautaro Martinez|Inter"""))
S['assists']=dict(title="MOST PREMIER LEAGUE ASSISTS",end="MOST ASSIST TITLES",trophy="pots",kind="season",bmax=8,src="Premier League assist leader each season, 1992/93 to 2025/26, by club (ties: every player counts). Wikipedia.",s=W("""
1992|Eric Cantona|Leeds
1993|Andy Cole|Newcastle
1993|Eric Cantona|Man United
1994|Matt Le Tissier|Southampton
1995|Steve McManaman|Liverpool
1996|Eric Cantona|Man United
1997|David Beckham|Man United
1998|Dennis Bergkamp|Arsenal
1998|Jimmy Floyd Hasselbaink|Leeds
1999|David Beckham|Man United
1999|Nolberto Solano|Newcastle
2000|David Beckham|Man United
2001|Robert Pires|Arsenal
2002|Thierry Henry|Arsenal
2003|Muzzy Izzet|Leicester
2004|Frank Lampard|Chelsea
2005|Didier Drogba|Chelsea
2006|Cesc Fabregas|Arsenal
2006|Wayne Rooney|Man United
2007|Cesc Fabregas|Arsenal
2008|Frank Lampard|Chelsea
2008|Robin van Persie|Arsenal
2009|Frank Lampard|Chelsea
2010|Nani|Man United
2011|David Silva|Man City
2012|Juan Mata|Chelsea
2013|Luis Suarez|Liverpool
2013|Steven Gerrard|Liverpool
2014|Cesc Fabregas|Chelsea
2015|Mesut Ozil|Arsenal
2016|Kevin De Bruyne|Man City
2017|Kevin De Bruyne|Man City
2018|Eden Hazard|Chelsea
2019|Kevin De Bruyne|Man City
2020|Harry Kane|Tottenham
2021|Mohamed Salah|Liverpool
2022|Kevin De Bruyne|Man City
2023|Ollie Watkins|Aston Villa
2024|Mohamed Salah|Liverpool
2025|Bruno Fernandes|Man United"""))
S['young']=dict(title="PFA YOUNG PLAYER OF THE YEAR",end="MOST YOUNG PLAYER AWARDS",trophy="pots",kind="season",bmax=9,src="PFA Young Player of the Year 1973/74 to 2025/26, by club (Parker 2003/04 counted for Chelsea). Wikipedia.",s=W("""
1973|Kevin Beattie|Ipswich
1974|Mervyn Day|West Ham
1975|Peter Barnes|Man City
1976|Andy Gray|Aston Villa
1977|Tony Woodcock|Nottingham Forest
1978|Cyrille Regis|West Brom
1979|Glenn Hoddle|Tottenham
1980|Gary Shaw|Aston Villa
1981|Steve Moran|Southampton
1982|Ian Rush|Liverpool
1983|Paul Walsh|Luton
1984|Mark Hughes|Man United
1985|Tony Cottee|West Ham
1986|Tony Adams|Arsenal
1987|Paul Gascoigne|Newcastle
1988|Paul Merson|Arsenal
1989|Matt Le Tissier|Southampton
1990|Lee Sharpe|Man United
1991|Ryan Giggs|Man United
1992|Ryan Giggs|Man United
1993|Andy Cole|Newcastle
1994|Robbie Fowler|Liverpool
1995|Robbie Fowler|Liverpool
1996|David Beckham|Man United
1997|Michael Owen|Liverpool
1998|Nicolas Anelka|Arsenal
1999|Harry Kewell|Leeds
2000|Steven Gerrard|Liverpool
2001|Craig Bellamy|Newcastle
2002|Jermaine Jenas|Newcastle
2003|Scott Parker|Chelsea
2004|Wayne Rooney|Man United
2005|Wayne Rooney|Man United
2006|Cristiano Ronaldo|Man United
2007|Cesc Fabregas|Arsenal
2008|Ashley Young|Aston Villa
2009|James Milner|Aston Villa
2010|Jack Wilshere|Arsenal
2011|Kyle Walker|Tottenham
2012|Gareth Bale|Tottenham
2013|Eden Hazard|Chelsea
2014|Harry Kane|Tottenham
2015|Dele Alli|Tottenham
2016|Dele Alli|Tottenham
2017|Leroy Sane|Man City
2018|Raheem Sterling|Man City
2019|Trent Alexander-Arnold|Liverpool
2020|Phil Foden|Man City
2021|Phil Foden|Man City
2022|Bukayo Saka|Arsenal
2023|Cole Palmer|Chelsea
2024|Morgan Rogers|Aston Villa
2025|Nico O'Reilly|Man City"""))
