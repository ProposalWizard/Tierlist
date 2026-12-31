# The places behind you on the main menu (card E1, 30 Dec 2026)

`public/star/menu/place/{new,non,lea,top,leg}{,-wide}.webp` are the five pictures of `public/star/menu/you/` with the painted
man taken out, so the player's own 3D man (`lib/star/menu/career/you3d.ts`) can stand there. Local tools only (python3,
numpy, OpenCV, Pillow); nothing was sent anywhere. The place behind him is out of focus, and the new man hides most of the fill.

1. `fill.py`: takes the man out and fills the hole from the picture itself.
2. `wide.py`: the same for the wide pictures.
3. `post.py`: matches light and grain over the join.
4. `spark.py`: takes the painted ball's sparkle off the last picture.
5. `web.py`: writes the webp files (phone under 200 KB, wide under 300 KB: `tests/star/careerMenu.mts`).

Run them in this order from an empty work folder: they write `bgpng/` (step 3 reads step 1's own copies, `bgpng0/`) and `tool/bg/` in the folder you stand in.

`bench/`: draws the man over a place in a small page of its own, without the game running (`f.sh`, esbuild + Playwright), and
`first.mjs` makes `public/star/menu/place/you-new.webp`, the still for a phone with no career yet. Make that one again when
`MENU_YOU_VERSION` goes up. After changing a picture: `node scripts/perf3d/asset-versions.mjs`.
