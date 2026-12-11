"""Upload a Knowitball video to Frame.io (Personal project > Knowitball folder) and print a share link.
A file whose name starts with the same KEY goes on top of the old one as a new version.
Run with the frameio-mcp python:
  ~/.local/share/uv/tools/frameio-mcp/bin/python docs/marketing/videos/_shared/frameio_upload.py KEY <file.mp4> <name.mp4>"""
import sys; sys.exit("RETIRED 11 Dec 2026: this uploaded to the Zocialgen account by mistake. Use frameio_kib.py (Harry's Account > Knowitball).")

import asyncio, os, sys
from frameio.folders import FolderCreateParamsData
from frameio.files import FileMoveParamsData
from frameio.version_stacks import VersionStackCreateParamsData
from frameio.shares import CreateShareParamsData_Asset
from frameio_mcp._app import f
from frameio_mcp.uploads import upload_local_file
A, PROJECT, ROOT = '6002dd53-6844-4b0c-83a6-19e029f7ca57', '6dab3818-5e51-413a-8562-5ddd19f442fb', 'b14542d5-f38f-4b01-9cf4-4f134122a753'

async def main(key, path, name):
    fr = f()
    kb = None
    async for a in await fr.sdk.folders.index(A, ROOT):
        if a.type == 'folder' and a.name == 'Knowitball': kb = a.id
    if kb is None: kb = (await fr.sdk.folders.create(A, ROOT, data=FolderCreateParamsData(name='Knowitball'))).data.id
    old = None
    async for a in await fr.sdk.folders.index(A, kb):
        if a.type in ('file', 'version_stack') and a.name.startswith(key): old = a
    up = await upload_local_file(fr, A, kb, path, name=name)
    fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
    await asyncio.sleep(3)
    target = fid
    if old is not None and old.type == 'version_stack':
        await fr.sdk.files.move(A, fid, data=FileMoveParamsData(parent_id=old.id)); target = old.id
    elif old is not None:
        target = (await fr.sdk.version_stacks.create(A, kb, data=VersionStackCreateParamsData(file_ids=[old.id, fid]))).data.id
    sh = (await fr.sdk.shares.create(A, PROJECT, data=CreateShareParamsData_Asset(
        access='public', asset_ids=[target], commenting_enabled=True, name=name))).data
    print('VIEW', f'https://next.frame.io/project/{PROJECT}/view/{fid}')
    print('SHARE', getattr(sh, 'short_url', None) or getattr(sh, 'url', None))

asyncio.run(main(*sys.argv[1:4]))
