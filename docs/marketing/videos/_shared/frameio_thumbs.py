"""Put a long video's thumbnails on Frame.io: Personal > Knowitball > Long form > <video folder> > Thumbnails.
Each thumbnail gets one comment, "TITLE: ...", the title we pair it with. Harry replies on Frame.io to change it.
Harry, 11 Dec 2026: "every long form folder should have a thumbnails folder where we also assign a title using comments".
Run with the frameio-mcp python:
  ~/.local/share/uv/tools/frameio-mcp/bin/python docs/marketing/videos/_shared/frameio_thumbs.py "<video folder>" "<image>|<title>" ...
A file already in the folder with the same name is skipped (no duplicates)."""
import sys; sys.exit("RETIRED 11 Dec 2026: this uploaded to the Zocialgen account by mistake. Use frameio_kib.py (Harry's Account > Knowitball).")

import asyncio, os, sys
from frameio.folders import FolderCreateParamsData
from frameio.comments import CreateCommentParamsData
from frameio.shares import CreateShareParamsData_Asset
from frameio_mcp._app import f
from frameio_mcp.uploads import upload_local_file
A, PROJECT, ROOT = '6002dd53-6844-4b0c-83a6-19e029f7ca57', '6dab3818-5e51-413a-8562-5ddd19f442fb', 'b14542d5-f38f-4b01-9cf4-4f134122a753'

async def folder(fr, parent, name):
    async for a in await fr.sdk.folders.index(A, parent):
        if a.type == 'folder' and a.name == name: return a.id
    return (await fr.sdk.folders.create(A, parent, data=FolderCreateParamsData(name=name))).data.id

async def main(video, pairs):
    fr = f()
    kb = await folder(fr, ROOT, 'Knowitball')
    vid = await folder(fr, await folder(fr, kb, 'Long form'), video)
    th = await folder(fr, vid, 'Thumbnails')
    have = set()
    async for a in await fr.sdk.folders.index(A, th): have.add(a.name)
    for p in pairs:
        path, title = p.split('|', 1)
        name = os.path.basename(path)
        if name in have: print('SKIP', name); continue
        up = await upload_local_file(fr, A, th, path, name=name)
        fid = up['id'] if isinstance(up, dict) else getattr(up, 'id', None) or up.data.id
        await fr.sdk.comments.create(A, fid, data=CreateCommentParamsData(text=f'TITLE: {title}'))
        print('UP', name, '->', title)
    sh = (await fr.sdk.shares.create(A, PROJECT, data=CreateShareParamsData_Asset(
        access='public', asset_ids=[th], commenting_enabled=True, name=f'{video} thumbnails'))).data
    print('SHARE', getattr(sh, 'short_url', None) or getattr(sh, 'url', None))

asyncio.run(main(sys.argv[1], sys.argv[2:]))
