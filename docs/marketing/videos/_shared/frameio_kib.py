"""Knowitball on Frame.io, in HARRY'S OWN layout (fixed 11 Dec 2026).

WHERE: Harry's Account > Harry + other clients > Knowitball. NEVER the Zocialgen account and NEVER
any "Personal" folder or project (Harry, 11 Dec 2026: "dont ever touch 'personal' when doing knowitball stuff").
Harry's layout (seen in his Frame.io, 11 Dec):
  <Week folder, e.g. "December Week 2">/<NNN Name, e.g. "005 Dele Alli">/Long | Short | Thumbnails
  file names: "NNN - Title - Long|Short - vN - 16x9|9x16.mp4"
  Youtube long form/<video>/   Harry's own older folder; leave it as it is.

Run with the frameio-mcp python (needs the Frame.io login: skill `frameio-login`):
  PY=~/.local/share/uv/tools/frameio-mcp/bin/python; T=docs/marketing/videos/_shared/frameio_kib.py
  $PY $T up   "<week>" "<NNN Name>" long|short|thumb <file> <name>   upload (makes folders if missing);
                                     a name that starts the same as an old one, up to " - vN", stacks on it
  $PY $T sched <YYYY-MM-DD> <file> "<Name>" ["caption"] [slot]   a static into Knowitball/Upload Schedule/<date>/
                                     (Harry, 12 Dec 2026), the caption as a comment starting "CAPTION:"
  $PY $T lib <video> "<code> - <Title> - v<n>.mp4" <cover> ["caption"] ["<Competition>"]   a last-to-win video and its cover into
                                     Knowitball/Short Form/Bank/Last To Win/<Competition>/<Bucket>/ (Harry, 14 Dec 2026); the cover
                                     sits beside the video as "<Name> - COVER", the caption is a "CAPTION:" comment on the video
  $PY $T todo                         every open comment (not ticked done) in Knowitball
  $PY $T done <comment id>            tick a comment done after the change is made
Reorganising (14 Dec 2026; move or copy only, NEVER delete; paths are inside Knowitball, "/" between folders):
  $PY $T tree ["<path>"] [--files]    the folder tree (with ids); --files lists files and version stacks too
  $PY $T mkdir "<a/b/c>" ...          make nested folders; a folder that is already there is reused
  $PY $T mv <id> "<dest path>"        move a file, version stack or folder (by id, from `tree --files`) into dest
  $PY $T cp <id> "<dest path>"        copy a file or version stack into dest (the original stays)
  $PY $T rename <id> "<new name>"    rename a folder or a file (Knowitball only)
  $PY $T put <file> "<dest path>" [name]   upload one local file into a folder path (no stacking)
  $PY $T link "<path>"                a public share link (f.io) for a folder or file at that path
  $PY $T resolve <f.io link>          which asset a share link points at (id, name, where)
Layout: docs/marketing/videos/FRAMEIO_LAYOUT.md
Our own "TITLE: ..." comments on thumbnails are not to-dos and are skipped."""
import asyncio, os, re, sys
from frameio.folders import FolderCreateParamsData
from frameio.files import FileMoveParamsData
from frameio.version_stacks import VersionStackCreateParamsData
from frameio.shares import CreateShareParamsData_Asset
from frameio_mcp._app import f
from frameio_mcp.uploads import upload_local_file
A, PROJECT, ROOT = 'fae6c712-e523-4944-b956-fdb09c964686', '79d90870-6d80-479b-b5f5-3f6e778b22ed', 'f349ae90-a8b6-4422-af05-a64fb4709d84'  # Harry's Account / Harry + other clients
KINDS = {'long': 'Long', 'short': 'Short', 'thumb': 'Thumbnails'}

async def folder(fr, parent, name):
    async for a in await fr.sdk.folders.index(A, parent):
        if a.type == 'folder' and a.name.strip() == name: return a.id
    return (await fr.sdk.folders.create(A, parent, data=FolderCreateParamsData(name=name))).data.id

def key(name):   # a platform version (" - v1 - FB") is its own file, never stacked on the plain one
    n = os.path.splitext(name)[0]; m = re.search(r' - (FB|IG|TT|YT)$', n)
    return re.split(r'( - |_| )v\d', n)[0] + (m.group(0) if m else '')

async def share(fr, asset, name):
    sh = (await fr.sdk.shares.create(A, PROJECT, data=CreateShareParamsData_Asset(
        access='public', asset_ids=[asset], commenting_enabled=True, name=name))).data
    return getattr(sh, 'short_url', None) or getattr(sh, 'url', None)

async def upload(fr, parent, path, name, stack=True):
    old = None
    if stack:
        async for a in await fr.sdk.folders.index(A, parent):
            if a.type in ('file', 'version_stack') and key(a.name) == key(name) and a.name != name: old = a
    up = await upload_local_file(fr, A, parent, path, name=name)
    fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
    target = fid
    if old is not None:
        await asyncio.sleep(3)
        if old.type == 'version_stack':
            await fr.sdk.files.move(A, fid, data=FileMoveParamsData(parent_id=old.id)); target = old.id
        else:
            target = (await fr.sdk.version_stacks.create(A, parent, data=VersionStackCreateParamsData(file_ids=[old.id, fid]))).data.id
    print('VIEW', f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    print('SHARE', await share(fr, target, name))

async def attach(fr, file_id, path, text):
    """a comment on a file with a picture attached (Harry 14 Dec: "each video's cover goes in that video's comments")"""
    import httpx
    from frameio.comments import CreateCommentParamsData
    from frameio import AttachmentInput
    c = (await fr.sdk.comments.create(A, file_id, data=CreateCommentParamsData(text=text))).data
    data = open(path, 'rb').read(); mt = 'image/jpeg' if path.lower().endswith(('.jpg', '.jpeg')) else 'image/png'
    at = (await fr.sdk.comments.create_attachment(A, c.id, data=AttachmentInput(file_size=len(data), media_type=mt, name=os.path.basename(path)))).data
    off = 0
    async with httpx.AsyncClient(timeout=120) as h:
        urls = at.upload_urls if isinstance(at.upload_urls, list) else [at.upload_urls]
        step = -(-len(data) // len(urls))
        for u in urls:
            url = u if isinstance(u, str) else u.url; n = (getattr(u, 'size', None) if not isinstance(u, str) else None) or step
            part = data[off:off + n]; off += len(part)
            r = await h.put(url, content=part, headers={'Content-Type': mt, 'x-amz-acl': 'private'}); r.raise_for_status()
    return c.id

import datetime as _dt
SLOTS = {1: 'Slot 1 - Morning', 2: 'Slot 2 - Afternoon', 3: 'Slot 3 - Evening'}   # Harry 14 Dec: up to 3 slots a day (analytics will set times)
def day_name(iso):
    """2026-12-14 -> 'Monday 14th December 2026' (Harry, 14 Dec 2026)"""
    d = _dt.date.fromisoformat(iso); n = d.day
    suf = 'th' if 10 <= n % 100 <= 20 else {1: 'st', 2: 'nd', 3: 'rd'}.get(n % 10, 'th')
    return f"{d.strftime('%A')} {n}{suf} {d.strftime('%B')} {d.year}"

async def walk(fr, parent, path=''):
    async for a in await fr.sdk.folders.index(A, parent):
        if a.type == 'folder':
            async for x in walk(fr, a.id, f'{path}/{a.name}'): yield x
        elif a.type == 'version_stack':
            async for v in await fr.sdk.version_stacks.index(A, a.id): yield (f'{path}/{a.name}', v)
        else:
            yield (path, a)

async def mkpath(fr, kb, path):
    d = kb
    for part in [p.strip() for p in path.split('/') if p.strip()]: d = await folder(fr, d, part)
    return d

async def find(fr, kb, path):
    """The asset at <path> inside Knowitball (never creates anything)."""
    cur, typ = kb, 'folder'
    for part in [p.strip() for p in path.split('/') if p.strip()]:
        hit = None
        async for a in await fr.sdk.folders.index(A, cur):
            if a.name.strip() == part: hit = a; break
        assert hit, f'not found: {part!r} in {path!r}'
        cur, typ = hit.id, hit.type
    return cur, typ

async def tree(fr, parent, files, depth=0):
    async for a in await fr.sdk.folders.index(A, parent):
        if a.type == 'folder':
            print('  ' * depth + f'{a.name}/  [{a.id}]')
            await tree(fr, a.id, files, depth + 1)
        elif files and a.type == 'version_stack':
            print('  ' * depth + f'{a.name}  (version stack) [{a.id}]')
            async for v in await fr.sdk.version_stacks.index(A, a.id): print('  ' * (depth + 1) + f'- {v.name} [{v.id}]')
        elif files:
            print('  ' * depth + f'{a.name}  [{a.id}]')

async def kind_of(fr, kb, aid):
    for show, t in ((fr.sdk.files.show, 'file'), (fr.sdk.version_stacks.show, 'version_stack'), (fr.sdk.folders.show, 'folder')):
        try:
            r = (await show(A, aid)).data
            # Knowitball only: walk up until we meet the Knowitball folder
            p, hops = getattr(r, 'parent_id', None), 0
            while p and p != kb and hops < 20:
                p = getattr((await fr.sdk.folders.show(A, p)).data, 'parent_id', None); hops += 1
            assert p == kb, f'{aid} is not inside Knowitball; refusing'
            return t, r
        except AssertionError: raise
        except Exception: continue
    raise SystemExit(f'no file, version stack or folder with id {aid}')

async def main(cmd, *args):
    fr = f(); kb = await folder(fr, ROOT, 'Knowitball')
    if cmd == 'up':
        week, video, kind, path, name = args
        v = await folder(fr, await folder(fr, await folder(fr, kb, week), video), KINDS[kind])
        await upload(fr, v, path, name)
    elif cmd == 'sched':
        from frameio.comments import CreateCommentParamsData
        # sched <YYYY-MM-DD> <file> "<name>" ["caption"] [slot 1|2|3]: Upload Schedule/<Monday 14th December 2026>/[Slot n - ...]/
        day, path, name = args[:3]
        slot = int(args[4]) if len(args) > 4 and args[4] else None
        # Harry 14 Dec: inside each day "long form (youtube), short form ... and then statics"; slots inside a type when it has several
        kind = 'Long Form (YouTube)' if ' - Long - ' in name else ('Short Form' if path.lower().endswith(('.mp4', '.mov')) else 'Statics')
        d = await folder(fr, await folder(fr, await folder(fr, kb, 'Upload Schedule'), day_name(day)), kind)
        if slot: d = await folder(fr, d, SLOTS[slot])
        up = await upload_local_file(fr, A, d, path, name=name)
        fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
        if len(args) > 3 and args[3]: await fr.sdk.comments.create(A, fid, data=CreateCommentParamsData(text=f'CAPTION: {args[3]}'))
        if len(args) > 5 and args[5]: await attach(fr, fid, args[5], 'COVER (attached)')   # sched ... [slot] <cover>: Harry 14 Dec, every short's cover in its comments
        elif kind == 'Short Form': print('WARNING: no cover given - every short needs its cover in a COVER comment (pass it as the 6th argument)')
        print('VIEW', f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    elif cmd == 'lib':
        # lib <video> "<name>" <cover> ["caption"]: Short Form/Bank/Last To Win/ (one folder, Harry 14 Dec); a name that matches an
        # older file up to " - v<n>" stacks on it as a new version; the cover goes in a "COVER" comment, the caption in a "CAPTION:" one
        from frameio.comments import CreateCommentParamsData
        video, name, cov = args[:3]
        d = await folder(fr, await folder(fr, await folder(fr, kb, 'Short Form'), 'Bank'), 'Last To Win')
        if len(args) > 4 and args[4]: d = await folder(fr, d, args[4])        # the competition folder (Harry 14 Dec: folders inside Last To Win)
        old = None
        async for a in await fr.sdk.folders.index(A, d):
            if a.type in ('file', 'version_stack') and key(a.name) == key(name): old = a
        up = await upload_local_file(fr, A, d, video, name=name)
        fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
        if old is not None:
            await asyncio.sleep(3)
            if old.type == 'version_stack': await fr.sdk.files.move(A, fid, data=FileMoveParamsData(parent_id=old.id))
            else: await fr.sdk.version_stacks.create(A, d, data=VersionStackCreateParamsData(file_ids=[old.id, fid]))
        if len(args) > 3: await fr.sdk.comments.create(A, fid, data=CreateCommentParamsData(text=f'CAPTION: {args[3]}'))
        await attach(fr, fid, cov, 'COVER (attached)')
        print('VIEW', f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    elif cmd == 'libfile':   # libfile "<Competition>/<Bucket>" <file> "<name>": one more file into a last-to-win folder (a new cover)
        where, path, name = args[:3]
        d = await folder(fr, await folder(fr, await folder(fr, kb, 'Short Form'), 'Bank'), 'Last To Win')
        for part in where.split('/'): d = await folder(fr, d, part)
        await upload(fr, d, path, name)
    elif cmd == 'ls':        # ls ["A/B/C"]: the folders and files under Knowitball (or a path inside it), 2 levels down
        d = kb
        for part in (args[0].split('/') if args and args[0] else []): d = await folder(fr, d, part)
        async def show(p, ind, depth):
            async for a in await fr.sdk.folders.index(A, p):
                print('  ' * ind + ('[' + a.name + ']' if a.type == 'folder' else a.name))
                if a.type == 'folder' and depth > 1: await show(a.id, ind + 1, depth - 1)
        await show(d, 0, int(args[1]) if len(args) > 1 else 2)
    elif cmd in ('archive', 'retire'):   # archive <file id>: it has gone live -> Short Form/Archive (Harry 14 Dec: "'archive' are the
        # uploaded ones, ones yet to go live can be called bank"); retire <file id>: replaced, never posted -> Short Form/Bank/Not used.
        # Either way the "<name> - COVER" beside it moves too.
        sf = await folder(fr, kb, 'Short Form')
        chain, p_ = [], (await fr.sdk.files.show(A, args[0])).data.parent_id     # keep the WHOLE series path under Bank (Last To Win/Premier League)
        for _ in range(8):
            fd = (await fr.sdk.folders.show(A, p_)).data
            if fd.name == 'Bank' or fd.id == sf: break
            chain.insert(0, fd.name); p_ = fd.parent_id
        ar = await folder(fr, sf, 'Archive')
        for part in chain: ar = await folder(fr, ar, part)
        print('to', 'Short Form/Archive/' + '/'.join(chain))
        fl = (await fr.sdk.files.show(A, args[0])).data; base = os.path.splitext(fl.name)[0]
        async for a in await fr.sdk.folders.index(A, fl.parent_id):
            if a.id == fl.id or a.name.startswith(base + ' - COVER'):
                await fr.sdk.files.move(A, a.id, data=FileMoveParamsData(parent_id=ar)); print('archived', a.name)
    elif cmd == 'todo':
        n = 0
        async for where, a in walk(fr, kb):
            if getattr(a, 'type', 'file') != 'file': continue
            async for c in await fr.sdk.comments.index(A, a.id):
                if c.completed_at is None and not c.text.startswith(('TITLE:', 'CAPTION:', 'COVER', 'UPLOAD COPY', 'QUIZ')):
                    n += 1; print(f'{c.id} | {where}/{a.name} | {c.timestamp} | {c.text}')
        print(f'{n} open')
    elif cmd == 'note':
        # note <week> <video> <kind> <name contains> <text file>: post the upload copy (or a quiz) as a comment on the NEWEST
        # file whose name contains <name contains>, so we can always see what each upload went out with (Harry, 12 Dec 2026)
        from frameio.comments import CreateCommentParamsData
        week, video, kind, part, tfile = args
        v = await folder(fr, await folder(fr, await folder(fr, kb, week), video), KINDS[kind]); best = None
        async for where, a in walk(fr, v):
            if getattr(a, 'type', 'file') == 'file' and part in a.name and (best is None or str(a.created_at) > str(best.created_at)): best = a
        assert best, f'no file with {part!r}'
        await fr.sdk.comments.create(A, best.id, data=CreateCommentParamsData(text=open(tfile).read().strip()))
        print('noted on', best.name, best.created_at, f'https://next.frame.io/project/{PROJECT}/view/{best.id}')
    elif cmd == 'tree':
        files = '--files' in args; rest = [a for a in args if a != '--files']
        start = kb if not rest else (await find(fr, kb, rest[0]))[0]
        print(('Knowitball/' + rest[0] if rest else 'Knowitball') + '/'); await tree(fr, start, files, 1)
    elif cmd == 'mkdir':
        for p in args: print(p, '->', await mkpath(fr, kb, p))
    elif cmd in ('mv', 'cp'):
        from frameio.files import FileCopyParamsData
        from frameio.folders import FolderMoveParamsData
        from frameio.version_stacks import VersionStackMoveParamsData, VersionStackCopyParamsData
        aid, dest = args; t, r = await kind_of(fr, kb, aid); d = await mkpath(fr, kb, dest)
        if cmd == 'mv':
            if t == 'file': await fr.sdk.files.move(A, aid, data=FileMoveParamsData(parent_id=d))
            elif t == 'version_stack': await fr.sdk.version_stacks.move(A, aid, data=VersionStackMoveParamsData(parent_id=d))
            else: await fr.sdk.folders.move(A, aid, data=FolderMoveParamsData(parent_id=d))
            print('moved', t, r.name, '->', dest)
        else:
            if t == 'file': out = await fr.sdk.files.copy(A, aid, copy_comments='all', data=FileCopyParamsData(parent_id=d))
            elif t == 'version_stack': out = await fr.sdk.version_stacks.copy(A, aid, data=VersionStackCopyParamsData(parent_id=d))
            else: raise SystemExit('cp copies files and version stacks only')
            print('copied', t, r.name, '->', dest, getattr(getattr(out, 'data', None), 'id', ''))
            nid = getattr(getattr(out, 'data', None), 'id', '')
            if t == 'file' and nid and r.name.lower().endswith(('.mp4', '.mov')):   # a copied short must keep its cover (Harry 14 Dec: the Monday 011 copy lost it)
                await asyncio.sleep(3); ok = False
                async for c in await fr.sdk.comments.index(A, nid): ok = ok or c.text.startswith('COVER')
                if not ok: print('WARNING: the copy has no COVER comment - attach it: attach', nid, '<cover file>')
    elif cmd == 'stack':     # stack <old id> <new id>: put a new version on top of the old file/stack (same folder)
        told, rold = await kind_of(fr, kb, args[0]); tnew, rnew = await kind_of(fr, kb, args[1]); assert tnew == 'file'
        if told == 'version_stack': await fr.sdk.files.move(A, args[1], data=FileMoveParamsData(parent_id=args[0])); print('added', rnew.name, 'on top of', rold.name)
        else:
            pid = rold.parent_id
            out = await fr.sdk.version_stacks.create(A, pid, data=VersionStackCreateParamsData(file_ids=[args[0], args[1]]))
            print('stacked', rold.name, '+', rnew.name, out.data.id)
    elif cmd == 'renamev':   # renamev <file id> <name>: rename a file that sits INSIDE a version stack (ids from `tree --files`)
        from frameio.files import FileUpdateParamsData
        await fr.sdk.files.update(A, args[0], data=FileUpdateParamsData(name=args[1])); print('renamed version ->', args[1])
    elif cmd == 'rmdir':     # rmdir <folder id>: removes a folder ONLY if it is empty (never anything with files in it)
        t, r = await kind_of(fr, kb, args[0]); assert t == 'folder'
        kids = [a async for a in await fr.sdk.folders.index(A, args[0])]
        if kids: raise SystemExit(f'not empty ({len(kids)} items), left alone: {r.name}')
        await fr.sdk.folders.delete(A, args[0]); print('removed empty folder', r.name)
    elif cmd == 'rename':
        from frameio.folders import FolderUpdateParamsData
        from frameio.files import FileUpdateParamsData
        t, r = await kind_of(fr, kb, args[0]); assert t in ('folder', 'file'), 'rename is for folders and files'
        if t == 'folder': await fr.sdk.folders.update(A, args[0], data=FolderUpdateParamsData(name=args[1]))
        else: await fr.sdk.files.update(A, args[0], data=FileUpdateParamsData(name=args[1]))
        print('renamed', t, r.name, '->', args[1])
    elif cmd == 'put':
        d = await mkpath(fr, kb, args[1]); name = args[2] if len(args) > 2 else os.path.basename(args[0])
        have = [a.name async for a in await fr.sdk.folders.index(A, d)]
        if name in have: print('SKIP (already there)', name)
        else:
            up = await upload_local_file(fr, A, d, args[0], name=name)
            fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
            print('UP', name, f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    elif cmd == 'short':     # short <video> "<name>" <cover> "<Series>" ["caption"]: any short -> Short Form/Bank/<Series>/, cover + caption in comments
        from frameio.comments import CreateCommentParamsData
        video, name, cov, series = args[:4]
        d = await mkpath(fr, kb, f'Short Form/Bank/{series}')
        up = await upload_local_file(fr, A, d, video, name=name)
        fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
        if len(args) > 4 and args[4]: await fr.sdk.comments.create(A, fid, data=CreateCommentParamsData(text=f'CAPTION: {args[4]}'))
        await attach(fr, fid, cov, 'COVER (attached)')
        print('VIEW', f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    elif cmd == 'attach':    # attach <file id> <picture> ["text"]: a picture in a comment (a short's cover: text defaults to "COVER (attached)")
        await attach(fr, args[0], args[1], args[2] if len(args) > 2 else 'COVER (attached)'); print('attached', args[1], '->', args[0])
    elif cmd == 'link':
        aid, t = await find(fr, kb, args[0]); print('SHARE', await share(fr, aid, args[0].split('/')[-1]))
    elif cmd == 'resolve':
        import http.client, urllib.parse
        u = urllib.parse.urlparse(args[0]); c = http.client.HTTPSConnection(u.netloc); c.request('HEAD', u.path)
        loc = c.getresponse().getheader('Location') or args[0]; print('URL', loc)
        for sid in re.findall(r'/share/([0-9a-f-]{36})', loc):
            r = await fr.sdk.shares.list_assets(A, sid)
            for a in (getattr(r, 'data', None) or []): print('ASSET', a.id, a.type, a.name, 'parent', getattr(a, 'parent_id', None))
    elif cmd == 'done':
        from frameio.comments import UpdateCommentParamsData
        await fr.sdk.comments.update(A, args[0], data=UpdateCommentParamsData(completed=True))
        print('ticked', args[0])

if __name__ == "__main__": asyncio.run(main(*sys.argv[1:]))
