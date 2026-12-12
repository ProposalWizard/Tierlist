# Frame.io login from a cloud machine, in two steps (the normal login waits on localhost, which is the user's device).
#   step 1: python twostep.py url <client_id>      -> prints the sign-in link, keeps the PKCE verifier here
#   step 2: python twostep.py code '<full localhost callback URL the browser landed on>'
import asyncio, json, secrets, sys, urllib.parse
from frameio_mcp import auth, config
P = config.CONFIG_DIR / "pending.json"
if sys.argv[1] == "url":
    config.save_client_id(sys.argv[2]); spa = auth.build_spa_auth(sys.argv[2], import_saved=False)
    st = secrets.token_urlsafe(24); u = spa.get_authorization_url(st)
    P.write_text(json.dumps({"state": st, "verifier": u.code_verifier})); P.chmod(0o600); print(u.url)
else:
    q = urllib.parse.parse_qs(urllib.parse.urlparse(sys.argv[2]).query); pend = json.loads(P.read_text())
    if q.get("state", [None])[0] != pend["state"]: sys.exit("state does not match: start again with step 1")
    spa = auth.build_spa_auth(config.require_client_id(), import_saved=False)
    asyncio.run(spa.exchange_code(q["code"][0], pend["verifier"])); auth.save_tokens_dict(spa.export_tokens()); P.unlink()
    print("signed in, tokens saved")
