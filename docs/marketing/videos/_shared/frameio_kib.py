"""Knowitball on Frame.io: one tool for the team system (Harry, 11 Dec 2026).

Layout (Personal project > Knowitball), Harry 11 Dec: "not every video has a long form ... a short form only area and a statics area":
  Long form/<video>/Long form | Short form | Thumbnails    a long video and the shorts cut from it
  Shorts only/<video>/                                    a short with no long video (cover sits next to it)
  Statics/<name>/                                         still posts
  Upload Schedule/    copies of finished pieces, named "YYYY-MM-DD · PLATFORM · name", so the folder sorts by post date.

Run with the frameio-mcp python (needs the Frame.io login: skill `frameio-login`):
  PY=~/.local/share/uv/tools/frameio-mcp/bin/python; T=docs/marketing/videos/_shared/frameio_kib.py
  $PY $T setup  long|shorts|static "<video>"                make the folder (long also gets its 3 sub-folders)
  $PY $T up     long "<video>" long|short|thumb <file> <name>   upload into a long video's sub-folder
  $PY $T up     shorts|static "<video>" <file> <name>       upload into a Shorts only / Statics folder;
                                                            a file whose name starts the same as an
                                                            old one goes on top of it as a new version
  $PY $T sched  <file> <YYYY-MM-DD> <FB|TT|YT|IG> <name>    copy a final into Upload Schedule
  $PY $T todo                                               every open comment (not ticked done) in Knowitball
  $PY $T done   <comment id>                                 tick a comment done after the change is made
Our own "TITLE: ..." comments on thumbnails are not to-dos and are skipped.
Version key = the name up to "_v<number>", e.g. "Knowitball_v51-pl_v3.mp4" stacks on "Knowitball_v51-pl_v2.mp4"."""
import asyncio, os, re, sys
from frameio.folders import FolderCreateParamsData
from frameio.files import FileMoveParamsData
from frameio.version_stacks import VersionStackCreateParamsData
from frameio.shares import CreateShareParamsData_Asset
from frameio_mcp._app import f
from frameio_mcp.uploads import upload_local_file
A, PROJECT, ROOT = '6002dd53-6844-4b0c-83a6-19e029f7ca57', '6dab3818-5e51-413a-8562-5ddd19f442fb', 'b14542d5-f38f-4b01-9cf4-4f134122a753'
KINDS = {'long': 'Long form', 'short': 'Short form', 'thumb': 'Thumbnails'}
AREAS = {'long': 'Long form', 'shorts': 'Shorts only', 'static': 'Statics'}

async def folder(fr, parent, name):
    async for a in await fr.sdk.folders.index(A, parent):
        if a.type == 'folder' and a.name == name: return a.id
    return (await fr.sdk.folders.create(A, parent, data=FolderCreateParamsData(name=name))).data.id

def key(name): return re.split(r'_v\d+', os.path.splitext(name)[0])[0]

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
    if cmd == 'setup':
        v = await folder(fr, await folder(fr, kb, AREAS[args[0]]), args[1])
        if args[0] == 'long':
            for k in KINDS.values(): await folder(fr, v, k)
        print('SHARE', await share(fr, v, args[1]))
    elif cmd == 'up':
        v = await folder(fr, await folder(fr, kb, AREAS[args[0]]), args[1])
        if args[0] == 'long': v = await folder(fr, v, KINDS[args[2]]); args = args[1:]
        await upload(fr, v, args[2], args[3])
    elif cmd == 'sched':
        path, day, plat, name = args
        s = await folder(fr, kb, 'Upload Schedule')
        await upload(fr, s, path, f'{day} · {plat.upper()} · {name}', stack=False)
    elif cmd == 'todo':
        n = 0
        async for where, a in walk(fr, kb):
            if getattr(a, 'type', 'file') != 'file': continue
            async for c in await fr.sdk.comments.index(A, a.id):
                if c.completed_at is None and not c.text.startswith('TITLE:'):
                    n += 1; print(f'{c.id} | {where}/{a.name} | {c.timestamp} | {c.text}')
        print(f'{n} open')
    elif cmd == 'done':
        from frameio.comments import UpdateCommentParamsData
        await fr.sdk.comments.update(A, args[0], data=UpdateCommentParamsData(completed=True))
        print('ticked', args[0])

asyncio.run(main(*sys.argv[1:]))
