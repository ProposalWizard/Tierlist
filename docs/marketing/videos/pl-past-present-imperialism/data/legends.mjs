// Pre-2006 Premier League legends: our data starts at FIFA 07 (2006/07), so these are ESTIMATED peak ratings
// (Harry, 17 Dec 2026: "add pre-2006 legends ... estimate their peak ratings, mark them as estimated").
// Claude's estimate, on the FIFA scale of the FIFA 07 rows in sofifa_players: a league-best player of his era ~90,
// a top-four regular ~85, a mid-table hero ~80. Every one is marked est: true in squads.json and the run sheet.
// A legend whose FIFA 07+ row is at a later club (Owen at Newcastle, Viduka at Newcastle) moves to his legend club:
// `moves` names his data row, which is then dropped from every Past squad.
export const LEGENDS = {
  "Arsenal": [["Dennis Bergkamp", "CF,ST", 90], ["Patrick Vieira", "CDM,CM", 90], ["David Seaman", "GK", 87], ["Tony Adams", "CB", 87],
    ["Ian Wright", "ST", 87], ["Robert Pires", "LM,CAM", 88], ["Sol Campbell", "CB", 87], ["Marc Overmars", "LM,LW", 86]],
  "Chelsea": [["Gianfranco Zola", "CF,CAM", 88], ["Marcel Desailly", "CB", 87], ["Dennis Wise", "CM", 82], ["Ruud Gullit", "CM,CF", 85]],
  "Manchester United": [["Eric Cantona", "CF,ST", 90], ["Roy Keane", "CDM,CM", 90], ["Peter Schmeichel", "GK", 91], ["David Beckham", "RM,CM", 89],
    ["Ruud van Nistelrooy", "ST", 89], ["Jaap Stam", "CB", 88], ["Andy Cole", "ST", 85], ["Denis Irwin", "LB,RB", 85], ["Gary Neville", "RB", 85]],
  "Liverpool": [["Michael Owen", "ST", 90, "M. Owen"], ["Robbie Fowler", "ST", 87], ["Steve McManaman", "RM,LM", 85], ["Sami Hyypiä", "CB", 86], ["John Barnes", "LM,CM", 84]],
  "Newcastle United": [["Alan Shearer", "ST", 91], ["David Ginola", "LM,LW", 87], ["Les Ferdinand", "ST", 86], ["Peter Beardsley", "CF,CAM", 84],
    ["Shay Given", "GK", 85], ["Robert Lee", "CM", 82]],
  "Tottenham Hotspur": [["Jürgen Klinsmann", "ST", 88], ["Teddy Sheringham", "CF,ST", 86], ["Darren Anderton", "RM", 82]],
  "Manchester City": [["Georgi Kinkladze", "CAM", 84], ["Shaun Goater", "ST", 78]],
  "Everton": [["Neville Southall", "GK", 86], ["Duncan Ferguson", "ST", 82], ["Tim Cahill", "CAM,ST", 82]],
  "Aston Villa": [["Paul McGrath", "CB", 86], ["Dwight Yorke", "ST", 85], ["Gareth Southgate", "CB", 82], ["Dean Saunders", "ST", 81]],
  "Leeds United": [["Harry Kewell", "LW,LM", 86], ["Mark Viduka", "ST", 86, "M. Viduka"], ["Nigel Martyn", "GK", 85], ["Lucas Radebe", "CB", 83],
    ["Tony Yeboah", "ST", 84], ["Gary Kelly", "RB", 80]],
  "Crystal Palace": [["Attilio Lombardo", "RM", 81], ["Chris Armstrong", "ST", 78]],
  "Nottingham Forest": [["Stuart Pearce", "LB", 85], ["Stan Collymore", "ST", 84], ["Pierre van Hooijdonk", "ST", 82], ["Steve Stone", "RM", 79], ["Mark Crossley", "GK", 78]],
  "Ipswich Town": [["Marcus Stewart", "ST", 78], ["Matt Holland", "CM", 78], ["Kieron Dyer", "RM,CM", 80], ["Richard Wright", "GK", 78]],
  "Coventry City": [["Dion Dublin", "ST,CB", 82], ["Gary McAllister", "CM", 85], ["Mustapha Hadji", "CAM,LM", 80], ["Darren Huckerby", "ST", 77], ["Steve Ogrizovic", "GK", 78]],
  "Sunderland": [["Kevin Phillips", "ST", 84], ["Niall Quinn", "ST", 80], ["Thomas Sørensen", "GK", 81], ["Julio Arca", "LM", 78]],
  "Fulham FC": [["Louis Saha", "ST", 82], ["Steed Malbranque", "CAM,RM", 80]],
};
// Coventry's FIFA 07-26 rows carry no positions in sofifa_players: Claude's reading of where each played (estimated).
export const POS_PATCH = {
  "Mofe Jemide": "CB",
  "A. De Zeeuw": "CB", "B. Sheaf": "CM,CDM", "C. O'Hare": "CAM,CM", "E. Cairo": "RM,RW", "J. Gray": "LM", "K. Westwood": "GK", "T. Sakamoto": "RW,RM",
  "S. Hughes": "CM", "M. King": "ST", "K. Kyle": "ST", "J. Bidwell": "LB", "M. Hughes": "CM,LM", "M. Doyle": "CM,CDM", "D. Hyam": "CB", "J. Tabb": "RM",
  "F. Dabo": "RB", "V. Gadzhev": "CM,CDM", "L. Østigård": "CB", "J. Paterson": "CAM,LM", "S. Moore": "GK", "M. Godden": "ST", "M. Rose": "CB", "S. McCallum": "LB",
  // 25 Dec 2026: 58 more men had no position in the source, so they all stood in midfield (two of them goalkeepers). Positions by hand (Claude's football knowledge).
  // today's squads
  "Christos Tzolis": "LW,LM", "Michele Di Gregorio": "GK", "Bradley Barcola": "LW,LM", "Jean-Mattéo Bahoya": "LM,LW", "W. Benítez": "GK", "Honest Ahanor": "CB,LB",
  "Ilyas Ansah": "ST,LW", "Sorba Thomas": "RM,LM", "Ryan Giles": "LB,LWB", "Eliot Matazo": "CDM,CM", "Olivier Boscagli": "CB,LB", "Matias Fernandez-Pardo": "ST,LW",
  "Igor Jesus": "ST", "Exequiel Palacios": "CM,CDM", "Abdul Fatawu": "RM,RW", "Cédric Kipré": "CB", "Kasey McAteer": "RM,RW", "Ayyoub Bouaddi": "CDM,CM",
  "Ibrahim Mbaye": "RW,RM", "Alysson": "RW,LW", "Hugo Larsson": "CM,CDM", "Malick Fofana": "LW,LM", "W. Isidor": "ST", "Gustavo Hamer": "CAM,CM",
  "Matt Grimes": "CDM,CM", "Bobby Thomas": "CB", "Sidiki Chérif": "ST",
  // the past sides
  "B. Pearson": "CDM,CM", "A. Bjelland": "CB,LB", "S. Benrahma": "LW,CAM", "A. Judge": "CAM,LM", "L. Vibe": "ST", "H. Dalsgaard": "RB", "W. Reid": "CB", "Y. Barbet": "CB,LB",
  "R. Woods": "CDM,CM", "K. Mokotjo": "CM,CDM", "H. Dean": "CB", "M. Colin": "RB", "F. Jozefzoon": "RM,LM", "K. Grosicki": "LM,RM", "D. Pelkas": "CAM,ST", "A. Zaroury": "LW,LM",
  "Lincoln": "CAM,CM", "B. Jokič": "LB", "J. Lolley": "RM,LM", "H. Soudani": "ST,LM", "B. Białkowski": "GK", "S. Legwinski": "CM,CDM", "C. Berra": "CB", "S. Morsy": "CDM,CM",
  "T. Lawrence": "LM,CAM", "Dan Neil": "CM,CDM", "N. Forster": "ST", "E. Diouf": "RM,ST", "R. Johnson": "CB,LB", "M. Heath": "CB", "D. McGoldrick": "ST,CAM",
};
// in the source's 2026/27 rows but not at the club any more (checked 25 Dec 2026, facts-check.md)
export const NOT_THERE = new Set(["Yakubu Aiyegbeni", "Simon Dawkins", "Caleb Chukwuemeka", "Ben Morris", "Norman Bassette", "Matheus França", "Tyler Bindon"]);
export const NAME_FIX = { "Ebereche Eze": "Eberechi Eze", "Ian  Maatsen": "Ian Maatsen" };
