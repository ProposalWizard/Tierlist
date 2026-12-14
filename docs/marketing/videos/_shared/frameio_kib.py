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
  $PY $T sched <YYYY-MM-DD> <file> "<HH:MM - Name>" ["caption"]   a static into Knowitball/Upload Schedule/<date>/
                                     (Harry, 12 Dec 2026), the caption as a comment starting "CAPTION:"
  $PY $T lib "<Competition>/<Bucket>" <video> "<Name>" <cover> ["caption"]   a last-to-win video and its cover into
                                     Knowitball/Short Form/Last To Win/<Competition>/<Bucket>/ (Harry, 14 Dec 2026); the cover
                                     sits beside the video as "<Name> - COVER", the caption is a "CAPTION:" comment on the video
  $PY $T todo                         every open comment (not ticked done) in Knowitball
  $PY $T done <comment id>            tick a comment done after the change is made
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

def key(name): return re.split(r'( - |_| )v\d', os.path.splitext(name)[0])[0]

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

async def walk(fr, parent, path=''):
    async for a in await fr.sdk.folders.index(A, parent):
        if a.type == 'folder':
            async for x in walk(fr, a.id, f'{path}/{a.name}'): yield x
        elif a.type == 'version_stack':
            async for v in await fr.sdk.version_stacks.index(A, a.id): yield (f'{path}/{a.name}', v)
        else:
            yield (path, a)

async def main(cmd, *args):
    fr = f(); kb = await folder(fr, ROOT, 'Knowitball')
    if cmd == 'up':
        week, video, kind, path, name = args
        v = await folder(fr, await folder(fr, await folder(fr, kb, week), video), KINDS[kind])
        await upload(fr, v, path, name)
    elif cmd == 'sched':
        from frameio.comments import CreateCommentParamsData
        day, path, name = args[:3]
        d = await folder(fr, await folder(fr, kb, 'Upload Schedule'), day)
        up = await upload_local_file(fr, A, d, path, name=name)
        fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
        if len(args) > 3: await fr.sdk.comments.create(A, fid, data=CreateCommentParamsData(text=f'CAPTION: {args[3]}'))
        print('VIEW', f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    elif cmd == 'lib':
        from frameio.comments import CreateCommentParamsData
        where, video, name, cov = args[:4]
        d = await folder(fr, await folder(fr, kb, 'Short Form'), 'Last To Win')
        for part in where.split('/'): d = await folder(fr, d, part)
        up = await upload_local_file(fr, A, d, video, name=name + os.path.splitext(video)[1])
        fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
        if len(args) > 4: await fr.sdk.comments.create(A, fid, data=CreateCommentParamsData(text=f'CAPTION: {args[4]}'))
        await upload_local_file(fr, A, d, cov, name=name + ' - COVER' + os.path.splitext(cov)[1])
        print('VIEW', f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    elif cmd == 'libfile':   # libfile "<Competition>/<Bucket>" <file> "<name>": one more file into a last-to-win folder (a new cover)
        where, path, name = args[:3]
        d = await folder(fr, await folder(fr, kb, 'Short Form'), 'Last To Win')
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
    elif cmd == 'todo':
        n = 0
        async for where, a in walk(fr, kb):
            if getattr(a, 'type', 'file') != 'file': continue
            async for c in await fr.sdk.comments.index(A, a.id):
                if c.completed_at is None and not c.text.startswith(('TITLE:', 'CAPTION:', 'UPLOAD COPY', 'QUIZ')):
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
    elif cmd == 'done':
        from frameio.comments import UpdateCommentParamsData
        await fr.sdk.comments.update(A, args[0], data=UpdateCommentParamsData(completed=True))
        print('ticked', args[0])

asyncio.run(main(*sys.argv[1:]))
