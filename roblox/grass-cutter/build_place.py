#!/usr/bin/env python3
"""Packs the scripts in src/ into GrassCutter.rbxlx, a Roblox place file that
opens in Roblox Studio with a double-click. Run again after changing src/."""
import os, html
here = os.path.dirname(os.path.abspath(__file__))
src = lambda n: open(os.path.join(here, "src", n), encoding="utf-8").read()
ref = iter(range(1, 1000))

def script(cls, name, file):
    code = src(file)
    assert "]]>" not in code
    return (f'<Item class="{cls}" referent="RBX{next(ref)}"><Properties>'
            f'<string name="Name">{html.escape(name)}</string>'
            f'<ProtectedString name="Source"><![CDATA[{code}]]></ProtectedString>'
            f'</Properties></Item>')

def item(cls, name, inner="", props=""):
    return (f'<Item class="{cls}" referent="RBX{next(ref)}"><Properties>'
            f'<string name="Name">{html.escape(name)}</string>{props}</Properties>{inner}</Item>')

place = (
    '<roblox xmlns:xmime="http://www.w3.org/2005/05/xmlmime" '
    'xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance" '
    'xsi:noNamespaceSchemaLocation="http://www.roblox.com/roblox.xsd" version="4">'
    + item("Workspace", "Workspace", props='<bool name="StreamingEnabled">false</bool>')
    + item("Lighting", "Lighting", props='<token name="Technology">3</token>')
    + item("ReplicatedStorage", "ReplicatedStorage",
           item("Folder", "GrassCutter",
                script("ModuleScript", "Config", "Config.lua")
                + script("ModuleScript", "Clubs", "Clubs.lua")
                + script("ModuleScript", "StadiumBuilder", "StadiumBuilder.lua")))
    + item("ServerScriptService", "ServerScriptService",
           script("Script", "GrassServer", "GrassServer.server.lua"))
    + item("StarterPlayer", "StarterPlayer",
           item("StarterPlayerScripts", "StarterPlayerScripts",
                script("LocalScript", "GrassClient", "GrassClient.client.lua")))
    + "</roblox>"
)
out = os.path.join(here, "GrassCutter.rbxlx")
open(out, "w", encoding="utf-8").write(place)
print("wrote", out, len(place), "bytes")
