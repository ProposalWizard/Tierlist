/**
 * TOWN NAMES (towns, 3 Dec 2026; docs/plans/FREE_DRIVE_AND_MAP.md "Towns").
 *
 * Every town you live in gets an invented, British-sounding name ("New town: Brackwold"), made from syllables
 * and picked by the town's seed, so the same club's town always has the same name. Never a real place: each
 * name is checked against a list of real UK towns and cities (REAL_TOWNS below, kept only to be AVOIDED) and
 * against a few real-sounding pieces; a hit is thrown away and the next one tried.
 *
 * Pure: no three.js, no React.
 */

/** First parts: chosen to be unusual in real English place names. */
const HEADS = [
  "Brack", "Cald", "Dunmer", "Fenn", "Hask", "Kell", "Lox", "Morr", "Pell", "Quarn", "Ruck", "Shap", "Tibb", "Wex", "Yarl",
  "Brin", "Elsk", "Gorm", "Hollin", "Kest", "Lund", "Marl", "Ness", "Penn", "Rook", "Skel",
  "Udd", "Vell", "Wend", "Arn", "Bex", "Dimm", "Fald", "Garr", "Heff", "Ings", "Jarr", "Kirr", "Lisk", "Mott",
] as const;

/** Second parts (the old English endings). */
const TAILS = [
  "wold", "ley", "ton", "by", "wick", "ham", "bury", "field", "mouth", "stead", "worth", "combe", "bridge", "thorpe",
  "dale", "hurst", "well", "brook", "cott", "ford", "minster", "hythe", "stow", "marsh",
] as const;

/** A joining piece now and then ("Kell-ing-ford"). */
const MIDS = ["", "", "", "", "ing", "er", "e", "s"] as const;

/** Now and then a second word, as real towns have. */
const FRONTS = ["Market ", "Upper ", "Great ", "Little ", "East ", "West "] as const;
const BACKS = [" Vale", " Green", " Cross", " Heath", " on Sea", " Magna"] as const;

/**
 * Real UK towns and cities (the big ones and the well-known small ones), kept ONLY so that a made-up name is never
 * one of them. Lower case, no spaces or hyphens.
 */
const REAL_TOWNS = new Set(`
london birmingham manchester liverpool leeds sheffield bristol newcastle nottingham leicester coventry bradford
stoke hull plymouth derby southampton portsmouth wolverhampton reading northampton luton bolton bournemouth norwich
swindon southend middlesbrough peterborough cambridge oxford ipswich york gloucester watford slough blackpool
blackburn burnley preston stockport oldham rochdale wigan salford huddersfield halifax wakefield doncaster rotherham
barnsley chesterfield mansfield lincoln grimsby scunthorpe sunderland gateshead durham darlington hartlepool carlisle
lancaster warrington chester crewe macclesfield shrewsbury telford worcester hereford cheltenham bath exeter torquay
taunton yeovil salisbury winchester basingstoke guildford woking crawley brighton hastings eastbourne maidstone
canterbury dover folkestone margate chatham gillingham rochester colchester chelmsford basildon harlow stevenage
bedford milton keynes aylesbury highwycombe wycombe bracknell newbury oxford banbury kettering corby wellingborough
rugby nuneaton tamworth walsall dudley westbromwich solihull redditch kidderminster stafford burton lichfield
cannock loughborough hinckley grantham boston kingslynn yarmouth lowestoft bury stedmunds buryst edmunds haverhill
huntingdon stneots st albans hemel hertford harrow ealing croydon bromley romford enfield barnet kingston richmond
cardiff swansea newport wrexham bangor aberystwyth carmarthen llanelli merthyr pontypridd barry bridgend neath
edinburgh glasgow aberdeen dundee inverness perth stirling paisley kilmarnock ayr falkirk livingston motherwell
hamilton dumfries belfast derry lisburn newry armagh ballymena coleraine portadown enniskillen
ashford ashby ashton ashley bradley bramley bromley chorley crawley dudley fenton hampton kendal kenley langley
morley oakley ripley shipley stanley staveley wembley whitley thornton thornbury thornaby thorne newton norton
sutton stockton preston kingston weston easton aston acton alton barton carlton chilton clifton compton dalton
felton hilton horton hutton kirton marston merton milton morton overton skelton stratton walton warton wilton
selby whitby rugby derby kirkby grimsby denby ashby appleby formby hornby crosby
wexford wexcombe ledbury tewkesbury shaftesbury salisbury canterbury sudbury dewsbury
northwich nantwich middlewich ipswich norwich alnwick berwick warwick keswick
lewisham bromwich oldham durham chatham eltham feltham horsham ringwood mortlake
falmouth exmouth weymouth sidmouth teignmouth monmouth portsmouth plymouth tynemouth yarmouth
hampstead halstead stansted
cranbrook cranleigh crantock cranford
marlow marlborough marlbrook marlpit
pellworth thornfield brinsley rookwood rookley wendover wendens
hythe stow chepstow padstow bristow
bexley brackley loxley drayton shapwick thornley uddingston collingham kellington ockley pennington rokeby kelling
`.split(/\s+/).filter(Boolean));

/** Pieces a made-up name must never contain (a real city sits inside it). */
const NEVER_IN = ["london", "york", "leeds", "derby", "hull", "bath", "wells", "ely", "ripon", "truro", "chester", "bury"];

const key = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "");

/** True if the name is (or contains) a real UK place on our list. */
export function isRealTownName(name: string): boolean {
  const k = key(name);
  if (REAL_TOWNS.has(k)) return true;
  // the main word alone ("Market Hask-ford" → "haskford")
  for (const w of name.split(/\s+/)) if (REAL_TOWNS.has(key(w))) return true;
  return NEVER_IN.some((n) => k.includes(n) && !(n === "bury" && k.endsWith("bury") && k.length > 7));
}

const rng = (seed: number) => { let a = (seed >>> 0) || 1; return () => { a = (Math.imul(a, 1664525) + 1013904223) >>> 0; return a / 4294967296; }; };

/**
 * A made-up British town name for a seed. `avoid`: names already taken in this career (two towns never share a
 * name). The same seed and the same `avoid` give the same name.
 */
export function townName(seed: number, avoid: Iterable<string> = []): string {
  const taken = new Set(Array.from(avoid, key));
  const r = rng(seed * 7919 + 13);
  const pick = <T,>(a: readonly T[]) => a[Math.floor(r() * a.length) % a.length];
  for (let tries = 0; tries < 200; tries++) {
    const head = pick(HEADS), mid = pick(MIDS), tail = pick(TAILS);
    // no doubled letters across a join ("Kell" + "ley" → "Kelley" is fine, "Wexx…" is not)
    let word = head + (mid && /[aeiou]$/i.test(head) && /^[aeiou]/.test(mid) ? "" : mid) + tail;
    word = word.replace(/(.)\1\1/g, "$1$1");
    const roll = r();
    const name = roll < 0.12 ? pick(FRONTS) + word : roll < 0.22 ? word + pick(BACKS) : word;
    if (word.length < 6 || word.length > 12) continue;
    if (isRealTownName(name) || taken.has(key(name))) continue;
    return name;
  }
  return `Town ${seed}`;
}
