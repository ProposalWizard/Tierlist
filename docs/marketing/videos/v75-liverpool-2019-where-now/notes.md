# v75 · Liverpool 2019 (Champions League final): where are they now? (short code 075)

Harry, 22 Dec 2026: "the united where are they now is popping off on facebook, what's another team we could do, maybe the
Prime klopp liverpool team? Do the whole process including higgsfeild".

## Photo
- Tottenham 0-2 Liverpool, Champions League final, Madrid, 1 June 2019. Line-up photo as published by the Liverpool
  Echo (article16365868, 1840x1227, no watermark). `.recordings/where-now-photos/liverpool2019.jpg`.
- Rejected: Reddit copy of the classic pitch-level line-up (1080x810, too small); Alamy/Dreamstime/Shutterstock
  (watermarks); celebration and trophy photos (not a line-up).

## Who is who (never by face alone)
dpa caption of the same line-up (Alamy listing title, text only): back row Alisson, Firmino, Matip, Fabinho, Van Dijk,
Salah; front row Wijnaldum, Alexander-Arnold, Henderson, Robertson, Mané. In this photo Wijnaldum stands at the far
left; the rest match it. Checked against the photo: keeper kit (Alisson), shorts 32 (Matip), 11 (Salah), 10 (Mané),
captain's armband (Henderson).

## Clubs, checked 22 Dec 2026 on ESPN (athlete record + club squad list + news)
| Player | Shown as | Source |
|---|---|---|
| Alisson | Liverpool | athlete 196876; on Liverpool's squad |
| Van Dijk | Liverpool | 157892; on Liverpool's squad |
| Firmino | Al Sadd | 147234; Al Sadd's AFC squad; ESPN 24 Jul 2025 "joins Qatar's Al Sadd" |
| Matip | RETIRED | ESPN inactive; BBC/Liverpool Echo 12 Oct 2024 "retires from football at 33" |
| Fabinho | Trabzonspor | 176287; on Trabzonspor's squad |
| Salah | Trabzonspor | 173896; on Trabzonspor's squad; ESPN 15 Aug 2026 debut, 13 Dec 2026 scored v Fenerbahçe |
| Wijnaldum | Al Ittihad | 98342; on Al Ittihad's squad |
| Alexander-Arnold | Real Madrid | 223532; on Real Madrid's squad |
| Henderson | Chelsea | 127262; on Chelsea's squad; ESPN 4 Aug 2026 "completes move to Chelsea", 10 Oct brace v Bournemouth |
| Robertson | Tottenham | 104943; on Spurs' squad; ESPN "joins Tottenham on free transfer after leaving Liverpool" |
| Mané | Al Nassr | 169797; on Al Nassr's squad |
New badges (ESPN 500 px logos): liverpool, alsadd, alittihad, realmadrid, tottenham.

## Build state
- Face boxes and SAM masks done: `players.draft.json`, `.recordings/v75-liverpool-2019-where-now/pmask/`.
- Higgsfield: 8 crops (540x960) uploaded and confirmed; prompts and media ids in `hf_requests.json`. Quote: 1 credit
  each (Seedream 5.5). BLOCKED 22 Dec: the Higgsfield account shows 0 credits on the free plan.
- No-AI fallback (`_shared/kitpaint.py`, new `all_red` rule) tried and dropped: Liverpool's deep red is too close to skin
  for the colour rules; kits came out as blocks and the crouching men barely changed. Not shipped.
- Alisson and Van Dijk stay in red (same club), Matip grey with the boots shield.
- Cover done (series look): `.recordings/v75-liverpool-2019-where-now/cover.jpg`, crop on Fabinho, Van Dijk, Salah,
  Mané, Robertson.
- Next once credits are back: run the 8 edits, write players.json (`edit` with pmask regions, as v71), build with
  `v70.../kitswap.py`, music `_shared/wn_music.py`, upload to Frame.io.
