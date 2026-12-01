# Job M — women in 3D: the hooks in other chats' files (NOT made)

Everything for the women is in new files (`lib/star/people/women*.ts`, `tools/women3d/`,
`public/star/women3d/`, `app/star-people-women-dev/`). Nothing in the people, cut-scene, story or
world files was edited. These are the exact lines that would switch her on there, for the chat that
owns each file. Each is additive.

## 1. Cut-scene casting: a woman gets her look — `lib/star/cutscene/casting.ts`, `castAll`

At the top of the `for (const m of cast)` loop, after `const look = castLook(m, career);`:

```ts
const W = womanForCast({ id: m.id, role: m.role, ...(m.look as { female?: boolean; lifeRole?: string } | undefined) }, career?.clubName); if (W) { look.people = W; look.skin = W.skin; look.hair = W.hairColour; look.grey = W.grey; out.set(m.id, look); continue; }
```
(import `womanForCast` from `../people/womenCasting`; `career?.clubName` = whatever names the club there.)

## 2. Cut-scene people: her body — `lib/star/cutscene/peopleStub.ts`, `create(spec)`

First line after `const L = spec.look.people ?? null;`:

```ts
if (L && "woman" in L) { const w = await makeWoman3d(T, init.SkeletonUtils, loader, a, L as WomanLookResult, { outline: spec.outline, castShadow: spec.castShadow, outlineNear: 2.5, detail: spec.look.detail ?? 1 }); if (fb) addClips(T, w.person, fb); if (cs) addClips(T, w.person, cs); for (const act of Object.values(w.person.actions)) { act.enabled = true; act.play(); act.setEffectiveWeight(0); } const actor = new StubActor(T, spec.id, w.person); actor.face = w.face; actor.hair = w.hair; made.push(actor); return actor; }
```
(import `makeWoman3d` from `../people/women3d`, `type WomanLookResult` from `../people/women`.)

## 3. Story talks in 3D: she may stand there — `lib/star/life/talk3d.ts`

Line 30, once hooks 1 and 2 are in:

```ts
export const NO_3D_BODY = new Set<string>([]);
```
and where the cast member for the person is made, add `look: { lifeRole, female: isWomanRole(lifeRole) }`
(`isWomanRole` from `../people/women`). `components/star/life/LivePlace3D.tsx` line 180 reads the same set,
so it follows by itself.

## 4. The world kit (a woman at a spot, walking in a room) — no hook needed

`lib/star/world3d/npc.ts` `Npc` takes any `Person3D`: build her with `makeWoman3d(...)` and hand
`woman.person` to it, and call `woman.update(dt)` each frame for her hair. Same skeleton, same clip names
(walk, sit_down at 1.55 s, talk, nod, hug, handshake), so its routines and `measureSit` work unchanged.

## 5. Tidy-ups that would make her first-class (optional)

- `lib/star/people3d.ts` `toonIdleClip`: key the cache on the file too
  (``const key = `${toon}|${String(inner.userData?.model ?? "")}|${clip.uuid}`;`` or pass `meta.file`), then
  `women3d.ts womanAnims` (her own copy of the clips, made only so a man's baked idle is never reused on her)
  can go.
- `lib/star/style3d/toon/faceFileLandmarks.ts`: add the three `toon-w*` entries from
  `lib/star/people/womenLandmarks.ts` there, then `women3d.ts registerWomenFaces` (which writes them into that
  table at run time) can go.
- `lib/star/style3d/toon/clothes/outfits.ts`: `tabard` and `scarf` as cloth kinds, then `womenWear.ts` can go.
