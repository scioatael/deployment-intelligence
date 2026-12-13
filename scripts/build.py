"""Rebuild the demo data and the single-file app. Run from anywhere: python3 scripts/build.py

Ids (Google Sheet, Drive folders) live in config.local.json, which git ignores.
- frontend/index.html        : built with placeholders, safe to commit (runs on the built-in snapshot)
- frontend/index.local.html  : built with your real ids, the one to publish (git ignores it)
- scheduled/local/*.md       : scheduled-task prompts with your ids filled in (git ignores them)
"""
import subprocess,os,json,glob
R=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
P=lambda *a:os.path.join(R,*a)
subprocess.run(["python3",P("data/gen.py"),P("data")],check=True)
os.replace(P("data/snapshot.json"),P("frontend/snapshot.json"))
f=lambda p:open(P("frontend",p)).read()
html=f("page.html").replace("/*STYLE*/",f("style.css"))+'<script id="snap" type="application/json">'+f("snapshot.json")+'</script>\n<script>'+f("app.js")+'</script>\n</body></html>\n'
open(P("frontend/index.html"),"w").write(html);print("built frontend/index.html (placeholders)")
if not os.path.exists(P("config.local.json")):
    print("no config.local.json: copy config.example.json, fill in your ids, run again");raise SystemExit
cfg=json.load(open(P("config.local.json")))
local=html.replace("__SHEET_ID__",cfg["sheet_id"]).replace("__PLANS_FOLDER_ID__",cfg["plans_folder_id"])
open(P("frontend/index.local.html"),"w").write(local);print("built frontend/index.local.html (your ids)")
os.makedirs(P("scheduled/local"),exist_ok=True)
for src in glob.glob(P("scheduled/*.md")):
    s=open(src).read()
    for k,v in cfg.items(): s=s.replace("{{"+k+"}}",v)
    open(P("scheduled/local",os.path.basename(src)),"w").write(s)
print("wrote scheduled/local/ prompts (your ids)")
