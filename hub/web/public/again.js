// The site's own files didn't come: an update in that very second, or a hiccup on the line. The page would stay empty, and an app on a phone has
// no button to load it again. So the page does it by itself, three times at most, and then it says so.
// (A file that only one page needs is looked after in web/src/kit/boundary.tsx.) At "load" every file has either come or failed.
addEventListener("load", function () {
  var html = document.documentElement, here = "hub" in html.dataset, whole = here, looks = document.querySelectorAll("link[rel=stylesheet]"), n = 3, i;
  for (i = 0; i < looks.length; i++) if (!looks[i].sheet) whole = false;
  try {
    if (whole) return sessionStorage.removeItem("hub-again");
    n = Number(sessionStorage.getItem("hub-again")) || 0; sessionStorage.setItem("hub-again", String(n + 1));
  } catch (e) { if (whole) return; /* a private window that keeps nothing: only the button, or it would go round and round */ }
  if (n < 3) return void setTimeout(function () { location.reload(); }, 800 * (n + 1));
  if (here) return;
  document.getElementById("root").innerHTML = '<div style="font:17px/1.5 system-ui,sans-serif;text-align:center;padding:30vh 24px 0"><p style="font-weight:600;margin:0 0 16px">The hub didn\'t load.</p><button type="button" style="font:inherit;font-weight:600;min-height:44px;padding:0 20px;border:0;border-radius:8px;background:#14432a;color:#fff">Load it again</button></div>';
  document.querySelector("#root button").onclick = function () { try { sessionStorage.removeItem("hub-again"); } catch (e) { /* nothing kept */ } location.reload(); };
});
