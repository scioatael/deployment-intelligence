import html
E=html.escape
W,H=1600,880
o=[]
def t(x,y,s,cls="",anchor="start"): o.append(f'<text x="{x}" y="{y}" class="{cls}" text-anchor="{anchor}">{E(s)}</text>')
def box(x,y,w,h,cls="box",r=12): o.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" rx="{r}" class="{cls}"/>')
def path(d,cls="ln",start=False,end=True):
    o.append(f'<path d="{d}" class="{cls}" fill="none"{" marker-start=\"url(#as)\"" if start else ""}{" marker-end=\"url(#ae)\"" if end else ""}/>')
# marks
def claude(x,y,s=1):
    import math
    g=[f'<g transform="translate({x},{y}) scale({s})">']
    for i in range(8):
        a=math.pi*2*i/8;x1,y1=3*math.cos(a),3*math.sin(a);x2,y2=11*math.cos(a),11*math.sin(a)
        g.append(f'<line x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}" stroke="#D97757" stroke-width="3.4" stroke-linecap="round"/>')
    g.append('</g>');o.append("".join(g))
def sheets(x,y):
    o.append(f'<g transform="translate({x},{y})"><path d="M0 0h13l7 7v19H0z" fill="#0F9D58"/><path d="M13 0v7h7z" fill="#87CEAC"/><rect x="4" y="11" width="12" height="11" fill="#fff"/><path d="M4 14.7h12M4 18.3h12M10 11v11" stroke="#0F9D58" stroke-width="1.3"/></g>')
def drive(x,y):
    o.append(f'<g transform="translate({x},{y}) scale(1.15)"><path d="M7 0 0 12l3.5 6 7-12z" fill="#0F9D58"/><path d="M7 0h7l7 12h-7z" fill="#F4B400"/><path d="M3.5 18h14l3.5-6H7z" fill="#4285F4"/></g>')
def gmail(x,y):
    o.append(f'<g transform="translate({x},{y})"><rect x="0" y="0" width="24" height="18" rx="2" class="mk"/><path d="M1.5 2 12 10 22.5 2" fill="none" stroke="#EA4335" stroke-width="2.6" stroke-linejoin="round"/></g>')
def globe(x,y):
    o.append(f'<g transform="translate({x},{y})" class="mkl"><circle cx="11" cy="11" r="10"/><ellipse cx="11" cy="11" rx="4.5" ry="10"/><path d="M1 11h20M3 5.5h16M3 16.5h16"/></g>')
def doc(x,y):
    o.append(f'<g transform="translate({x},{y})" class="mkl"><path d="M2 1h11l6 6v15H2z"/><path d="M13 1v6h6M6 12h9M6 16h9"/></g>')
def clock(x,y):
    o.append(f'<g transform="translate({x},{y})" class="acs"><circle cx="7" cy="7" r="6"/><path d="M7 3.5V7l2.5 1.5"/></g>')
def bolt(x,y):
    o.append(f'<g transform="translate({x},{y})" class="mkl"><circle cx="7" cy="7" r="6"/><path d="M5 7h4"/></g>')
def lock(x,y):
    o.append(f'<g transform="translate({x},{y})" class="mkl"><rect x="1" y="6" width="11" height="8" rx="1.5"/><path d="M3.5 6V4a3 3 0 0 1 6 0v2"/></g>')
def person(x,y):
    o.append(f'<g transform="translate({x},{y})" class="mkl"><circle cx="9" cy="6" r="4.5"/><path d="M1 20c0-5 3.5-8 8-8s8 3 8 8"/></g>')

# title
t(40,70,"Deployment Intelligence: how it works","h1")
# column headers
for x,s in [(40,"SOURCES"),(360,"CLAUDE"),(770,"SYSTEM OF RECORD"),(1160,"FRONT END")]: t(x,140,s,"cap")

# sources (one container)
box(40,150,260,395,"zone",16)
src=[(170,globe,"AI market news","web, searched every morning"),
     (290,gmail,"AI newsletters","e.g. TLDR AI, from Gmail"),
     (410,doc,"Partner emails, notes","pasted in the Inbox")]
for y,ic,a,b in src:
    box(56,y,228,100,"card",10)
    ic(72,y+18)
    t(104,y+34,a,"b"); t(72,y+72,b,"m")
path("M300 348H360")
t(330,338,"inputs","al","middle")

# claude
box(360,150,312,480,"zone",16)
claude(386,180,1.05); t(406,187,"Claude","h2")
jobs=[(198,"Ask","live: answers only from tool data",0),
      (264,"Market scan","scheduled, daily",1),
      (330,"Newsletter reader","live: keeps only what fits the tree",0),
      (396,"Tree mapping","prompt: matches it to S, O or P",0),
      (462,"Eval proposals","prompt: drafts evals for gaps",0),
      (528,"Results import","scheduled, daily",1)]
for y,a,tag,sch in jobs:
    box(378,y,276,58,"card",10)
    t(396,y+24,a,"b")
    (clock if sch else bolt)(396,y+33)
    t(416,y+45,tag,"acc" if sch else "m")
t(516,614,"Code checks every quote and tree id","s","middle")

# sheet
box(770,150,300,300,"box",12)
sheets(790,162); t(820,183,"Google Sheet","h2"); t(1052,183,"one tab each","s","end")
rows=[("Opportunity tree","agents: read-only"),("Inbox","candidates, decisions"),("Tests","eval library"),("Results","eval runs"),("Market signals","saved for later"),("Import log","imported files")]
for i,(a,b) in enumerate(rows):
    y=200+i*40
    o.append(f'<line x1="784" y1="{y}" x2="1056" y2="{y}" class="sep"/>')
    t(790,y+26,a,"r"); t(1034 if i==0 else 1052,y+26,b,"s","end")
lock(1040,213)
# drive
box(770,505,300,120,"box",12)
drive(790,518); t(820,535,"Google Drive","h2")
t(790,572,"results/","r"); t(1052,572,"CSV in, then imported/","s","end")
t(790,604,"Eval run plans","r"); t(1052,604,"Docs for testers","s","end")

# browser
box(1160,150,400,475,"box",12)
o.append('<path d="M1160 186h400" class="sep"/>')
for i,c in enumerate(["#ED6A5E","#F5BF4F","#62C554"]): o.append(f'<circle cx="{1180+i*16}" cy="168" r="5" fill="{c}"/>')
t(1236,173,"Claude artifact","s")
t(1180,222,"Deployment Intelligence","h2")
x=1180
for i,(lab,w) in enumerate([("Inbox",62),("Evals",60),("Results",74),("Ask",48)]):
    box(x,238,w,30,"pill",15); t(x+w/2,258,lab,"pt","middle"); x+=w
    if i<3: t(x+11,258,"→","pt","middle"); x+=22
x=1180
for lab,w in [("Opportunity tree",128),("Eval library",98),("Market signals",118)]:
    box(x,280,w,28,"pill2",14); t(x+w/2,299,lab,"s","middle"); x+=w+8
feat=[("Inbox","source, quote, tree match"),("Evals","eval set per solution, run plan"),("Results","latest run per eval"),("Ask","every point tagged by source"),("Tree","proof chips per partner")]
for i,(a,b) in enumerate(feat):
    y=350+i*44
    t(1180,y,a,"b"); t(1262,y,b,"m")
o.append('<line x1="1180" y1="568" x2="1540" y2="568" class="sep"/>')
t(1180,600,"Reads and writes through connectors","s")

# claude -> sheet
path("M672 300H770")
t(721,290,"writes rows","al","middle")
path("M770 578H672")
t(721,568,"new CSV","al","middle")
# ask lane
path("M520 150V112H1500V150",start=True)
t(1010,104,"question and tool data in, tagged answer out","al","middle")
# sheet <-> app
path("M1070 300H1160",start=True)
t(1115,290,"read","al","middle"); t(1115,320,"write","al","middle")
# app -> drive
path("M1160 565H1070")
t(1115,555,"run plan","al","middle")

# product team
box(40,690,1520,170,"people",16)
person(60,706); t(88,723,"PRODUCT TEAM","cap")
def term(x,y): o.append(f'<g transform="translate({x},{y})" class="mkl"><rect x="0" y="0" width="22" height="18" rx="3"/><path d="M5 6l4 3-4 3M11 13h6"/></g>')
cards=[(60,300,person,"Own the opportunity tree","edit it by hand; agents only read it"),
       (380,250,None,"",""),
       (640,230,term,"Eval scripts","bash runs, CSV into results/"),
       (890,230,person,"Manual evals","by hand, CSV into results/"),
       (1160,380,person,"Decide in the Inbox","qualify, save for later or reject")]
for x,w,ic,a,b in cards:
    if not a: continue
    box(x,745,w,90,"card",10)
    ic(x+16,y:=762) if ic else None
    t(x+48,779,a,"b"); t(x+16,815,b,"m")
path("M800 745V625")
t(810,664,"CSV results","al")
path("M1040 625V745")
t(1030,664,"eval run plans","al","end")
path("M1360 745V625")
t(1370,664,"decisions","al")

svg=f'''<svg viewBox="0 0 {W} {H}" role="img" aria-label="Architecture of Deployment Intelligence: web news and pasted newsletters go to Claude, which writes candidates to the Google Sheet; a daily results import reads CSV files from Google Drive; the Claude artifact front end reads and writes the Sheet, saves run plans to Drive and asks Claude; people decide in the Inbox, run the evals and own the opportunity tree." xmlns="http://www.w3.org/2000/svg">
<defs><marker id="ae" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker>
<marker id="as" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="8" markerHeight="8" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>
{"".join(o)}
</svg>'''
page=f'''<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Deployment Intelligence: architecture</title>
<style>
:root{{--bg:#fafaf9;--fg:#18181b;--mute:#6b6b70;--line:#d4d4d8;--card:#ffffff;--zone:#f1f1f0;--acc:#C2410C}}
@media (prefers-color-scheme:dark){{:root{{--bg:#151517;--fg:#ececee;--mute:#a1a1aa;--line:#3f3f46;--card:#1f1f23;--zone:#1b1b1e;--acc:#FB923C}}}}
html,body{{margin:0;background:var(--bg);color:var(--fg);font-family:Inter,ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}}
main{{max-width:1500px;margin:0 auto;padding:24px}}
figure{{margin:0}} svg{{display:block;width:100%;height:auto;color:var(--fg)}}
figcaption{{color:var(--mute);font-size:14px;line-height:1.5;max-width:900px;margin:12px 4px 0}}
svg text{{fill:var(--fg);font-size:15px}}
svg .h1{{font-size:30px;font-weight:650}} svg .h2{{font-size:18px;font-weight:600}}
svg .sub{{fill:var(--mute);font-size:16px}} svg .cap{{fill:var(--mute);font-size:13px;letter-spacing:.12em;font-weight:600}}
svg .b{{font-size:16px;font-weight:600}} svg .r{{font-size:15px}} svg .m{{fill:var(--mute);font-size:14px}}
svg .s{{fill:var(--mute);font-size:13px}} svg .al{{fill:var(--mute);font-size:13px}} svg .acc{{fill:var(--acc);font-size:14px}}
svg .pt{{font-size:14px;font-weight:600}}
svg .box{{fill:var(--card);stroke:var(--line);stroke-width:1.5}} svg .card{{fill:var(--card);stroke:var(--line);stroke-width:1.2}}
svg .zone{{fill:var(--zone);stroke:var(--line);stroke-width:1.5}} svg .people{{fill:none;stroke:var(--line);stroke-width:1.5;stroke-dasharray:6 6}}
svg .pill{{fill:none;stroke:var(--fg);stroke-width:1.4}} svg .pill2{{fill:none;stroke:var(--line);stroke-width:1.2}}
svg .sep{{stroke:var(--line);stroke-width:1}} svg .ln{{stroke:var(--fg);stroke-width:1.6}}
svg .mk{{fill:var(--card);stroke:var(--fg);stroke-width:1.4}} svg .mkl{{fill:none;stroke:var(--fg);stroke-width:1.5;stroke-linecap:round;stroke-linejoin:round}}
svg .acs{{fill:none;stroke:var(--acc);stroke-width:1.6;stroke-linecap:round}}
</style></head><body><main>
<figure>{svg}
<figcaption>All sources feed Claude. Two scheduled Claude tasks run every morning: the market scan adds candidates to the Inbox, and the results import reads new CSV files from Drive. AI newsletters such as TLDR AI are pasted into the Inbox and read live; prompts map each candidate to the tree and draft evals for gaps. The Google Sheet is the system of record. The front end is a Claude artifact that reads and writes it through connectors and saves eval run plans to Drive for the product team. The product team decides on each candidate, runs the evals (scripts and manual checks) and owns the opportunity tree. Example data only; the product marks are simplified.</figcaption>
</figure></main></body></html>'''
open("/mnt/project-files/vendor-intel/di/architecture/index.html","w").write(page)
print("ok")
