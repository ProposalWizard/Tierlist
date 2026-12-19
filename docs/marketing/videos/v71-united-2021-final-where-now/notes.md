# v71 · Man United 2021 (Europa League final): where are they now? (short code 071)

Harry, 17 Dec 2026: "now you've seen how it comes out try and do the others as best as possible with no higgsfield".
- Photo: Villarreal v Man United, Europa League final, Gdańsk, 26 May 2021 (ESPN event 602343). Getty 1320208526 as
  published by The Busby Babe (SB Nation), 2940x1962, no watermark.
- Who is who: back row by shorts numbers (7 Cavani, 29 Wan-Bissaka, 6 Pogba) and the "23" printed on Shaw's shirt;
  keeper De Gea; Bailly by elimination. Front row: Harry named them (McTominay, Rashford, Greenwood, Lindelöf), Bruno
  has the armband.
- Clubs (ESPN squad lists, 17 Dec 2026): De Gea Fiorentina, Bailly Columbus Crew (also Wikipedia), Wan-Bissaka and
  Lindelöf Aston Villa, McTominay Napoli, Greenwood Fenerbahçe, Shaw/Rashford/Bruno Man United. Free agents: Pogba
  (ESPN 19 Aug 2026 left Monaco), Cavani (left Boca 2026; Google results conflict on retirement, shown as free).
- Kits: NO AI. `docs/marketing/videos/_shared/kitpaint.py` repaints each kit on the body (kit.json), then the v70
  builder (`edit`) with players.json. Music: `_shared/wn_music.py --grey 3,8`.

## v2 with Higgsfield (Harry, 19 Dec 2026: "Make the United where are they now but with higgs")
- Six Seedream 5.5 edits (model auto), one per changing player: De Gea, Bailly, Wan-Bissaka, McTominay, Greenwood,
  Lindelöf. All six came back first time and pixel-aligned (1-4 grey levels off at the crop edges). About 9 credits.
- Crops: `.recordings/.../hfcrops/` (+ crops.json); results `hf/`. players.json now uses them (`edit` with the pmask
  region); the no-AI painted version is kept as `players_nohiggs.json`.
- Shaw, Rashford, Bruno stay in United red (same club); Cavani and Pogba grey (free agents).
