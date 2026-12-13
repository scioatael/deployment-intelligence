/* Deployment Intelligence: Personal AI assistant ecosystem.
   Sheet = system of record. Opportunity tree is read only. Claude reads and matches; code checks quotes, ids and the map. */
/* Ids come from config.local.json at build time (scripts/build.py). Placeholders = snapshot only. */
const SHEET="__SHEET_ID__",OUTFOLDER="__PLANS_FOLDER_ID__";
const SNAP=JSON.parse(document.getElementById("snap").textContent);
const $=id=>document.getElementById(id);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const today=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,"0")}-${String(d.getDate()).padStart(2,"0")}`};
const norm=s=>String(s||"").toLowerCase().replace(/[‘’]/g,"'").replace(/[“”]/g,'"').replace(/\s+/g," ").trim();
const S={edit:"",tree:[],cats:[],inbox:[],tests:[],results:[],signals:[],live:false,filter:"new"};
let MCP=null,SAMPLE;const getSample=async()=>SAMPLE===undefined?(SAMPLE=await claude.use("sample")):SAMPLE;
const parse=x=>{if(typeof x==="string"){try{return JSON.parse(x)}catch(e){return null}}return x};
function findValues(x){x=parse(x);if(!x||typeof x!=="object")return null;if(Array.isArray(x.values)&&Array.isArray(x.values[0]))return x.values;for(const k in x){const v=findValues(x[k]);if(v)return v}return null}
function findFiles(x,out=[]){x=parse(x);if(Array.isArray(x))x.forEach(y=>findFiles(y,out));else if(x&&typeof x==="object"){if(x.title&&(x.viewUrl||x.id))out.push(x);else for(const k in x)findFiles(x[k],out)}return out}
async function call(server,tool,args){if(!MCP)throw new Error("Google connectors are not connected");const r=await MCP.callTool(server,tool,args);return r?.payload??r}

/* ---------- data ---------- */
const rows=(vals,keys)=>vals.slice(1).map((r,i)=>{const o={row:i+2};keys.forEach((k,j)=>o[k]=String(r[j]??"").trim());return o}).filter(o=>o[keys[0]]);
const IK=["id","date","name","company","kind","origin","source","url","quote","match","to","why","status","decided"];
const TK=["id","sol","cat","test","metric","method","pass","core","status","vof","created"];
const active=()=>S.tests.filter(t=>t.status!=="retired"&&t.status!=="replaced");
const isCore=t=>/^y/i.test(t.core);const coreSet=()=>active().filter(isCore);
const setFor=sol=>active().filter(t=>t.sol===sol&&!isCore(t));
const scope=c=>[...setFor(c.to),...coreSet()];
const runsOf=id=>S.results.filter(r=>r.test===id);
const locked=id=>runsOf(id).length>0;
const companies=()=>[...new Set([...S.inbox.filter(c=>c.status==="qualified").map(c=>c.company),...S.results.map(r=>r.company)])];
const scopeOfCompany=co=>{const ids=new Set();S.inbox.filter(c=>c.status==="qualified"&&c.company===co).forEach(c=>scope(c).forEach(t=>ids.add(t.id)));S.results.filter(r=>r.company===co).forEach(r=>{const t=S.tests.find(x=>x.id===r.test);if(t&&t.status!=="replaced"&&t.status!=="retired")ids.add(t.id)});return active().filter(t=>ids.has(t.id))};
const RK=["date","company","test","cat","result","pass","by"];
const SK=["id","saved","name","company","kind","source","url","quote","to","why","use"];
const set={tree:v=>S.tree=rows(v,["id","type","parent","title","detail"]),cats:v=>S.cats=rows(v,["name","covers","sols"]),
  inbox:v=>S.inbox=rows(v,IK),tests:v=>S.tests=rows(v,TK),results:v=>S.results=rows(v,RK),signals:v=>S.signals=rows(v,SK)};
const node=id=>S.tree.find(n=>n.id===id);
const cand=id=>S.inbox.find(c=>c.id===id);
const nextId=(list,p,w)=>{let m=0;list.forEach(x=>{const n=+String(x.id).split("-")[1];if(String(x.id).startsWith(p+"-")&&n>m)m=n});return k=>`${p}-${String(m+k).padStart(w,"0")}`};
const A=(id,label)=>{const n=node(id);return n?`<a class="id" href="#tree" title="${esc(n.title)}">${esc(label||id)}</a>`:esc(id)};
function matchHtml(c){
  if(c.match==="solution")return `<span class="match">Serves ${A(c.to)}: ${esc(node(c.to)?.title||"")}</span>`;
  if(c.match==="opportunity")return `<span class="match">Addresses problem ${A(c.to)}: ${esc(node(c.to)?.title||"")}</span>`;
  if(c.match==="new solution")return `<span class="match new">New solution for ${A(c.to)}: ${esc(node(c.to)?.title||"")}</span>`;
  return `<span class="match none">No match in the tree</span>`}
const originTag=o=>`<span class="tag${o==="market scan"?" k":""}">${esc(o)}</span>`;

/* ---------- maturity ---------- */
function latest(){const m={};S.results.forEach(r=>{const k=r.company+"|"+r.test;if(!m[k]||r.date>=m[k].date)m[k]=r});return m}
function proofs(sol){const L=latest(),ts=setFor(sol),out={};
  ts.forEach(t=>Object.values(L).filter(r=>r.test===t.id).forEach(r=>{(out[r.company]=out[r.company]||[]).push({id:t.id,test:t.test,ok:/^y/i.test(r.pass),result:r.result,date:r.date})}));
  return Object.entries(out).map(([co,items])=>({co,items:items.sort((a,b)=>a.id.localeCompare(b.id))}))}
const proofKey=()=>JSON.stringify(S.tree.filter(n=>n.type==="solution").map(n=>[n.id,proofs(n.id)]));
function mapData(){const L=latest();
  return companies().map(c=>{const sc=scopeOfCompany(c);return {c,cells:S.cats.map(cat=>{const ts=sc.filter(t=>t.cat===cat.name);
    const rs=ts.map(t=>L[c+"|"+t.id]).filter(Boolean),pass=rs.filter(r=>/^y/i.test(r.pass)).length;
    const lvl=!ts.length?-1:!rs.length?0:pass===ts.length?4:pass?3:1;return {cat:cat.name,tests:ts.length,run:rs.length,pass,lvl}})}}).filter(r=>r.cells.some(x=>x.lvl>=0))}
/* ---------- render ---------- */
function renderInbox(){const f=S.filter,list=S.inbox.filter(c=>f==="all"||c.status===f).sort((a,b)=>(b.date===today()&&b.origin!=="market scan")-(a.date===today()&&a.origin!=="market scan")||(b.origin==="market scan")-(a.origin==="market scan")||a.id.localeCompare(b.id));
  $("ncount").textContent=S.inbox.filter(c=>c.status==="new").length||"";
  $("ilist").innerHTML=list.length?list.map(c=>`<div class="card"><div>
    <h3>${esc(c.name)} <span class="note" style="font-weight:400">· ${esc(c.company)}</span></h3>
    <div class="meta">${esc(c.id)} · ${esc(c.date)} · ${esc(c.kind)} · ${originTag(c.origin)} ${c.url?`<a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.source)}</a>`:esc(c.source)}</div>
    ${c.quote?`<q>${esc(c.quote)}</q>`:""}
    <div>${matchHtml(c)}</div><div class="note">${esc(c.why)}</div></div>
    <div class="acts">${c.status==="new"?`<button class="k" data-q="${esc(c.id)}">Qualify</button><button data-s="${esc(c.id)}"><svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5h8v11l-4-3-4 3z"/></svg>Save for later</button><button data-r="${esc(c.id)}">Reject</button>`:`<span class="tag${c.status==="qualified"?" k":""}">${esc(c.status)}</span><span class="note">${esc(c.decided)}</span>${c.status==="qualified"?`<a href="#prep">Evals</a>`:c.status==="saved"?`<a href="#signals">Market signals</a><button class="k" data-q="${esc(c.id)}">Qualify for testing</button>`:""}`}</div></div>`).join(""):`<p class="note">Nothing here.</p>`;
  const scans=S.inbox.filter(c=>c.origin==="market scan").map(c=>c.date).sort();
  $("scaninfo").textContent=`A scheduled run scans the web every day and adds new items here.`}
function evalRow(t){const runs=runsOf(t.id);
  if(S.edit===t.id)return `<tr class="ed"><td><b>${esc(t.id)}</b>${locked(t.id)?' <span class="note">new version</span>':""}<input id="e-test" value="${esc(t.test)}" aria-label="Test"><input id="e-metric" value="${esc(t.metric)}" aria-label="Metric" placeholder="Metric"><input id="e-method" value="${esc(t.method)}" aria-label="How we measure" placeholder="How we measure"></td><td><select id="e-cat" aria-label="Category">${S.cats.map(x=>`<option${x.name===t.cat?" selected":""}>${esc(x.name)}</option>`).join("")}</select></td><td><input id="e-pass" value="${esc(t.pass)}" aria-label="Pass when"></td><td></td><td class="ea"><button class="k sm" data-esave="${esc(t.id)}">${locked(t.id)?"Save as new version":"Save"}</button><button class="sm" data-ecancel="1">Cancel</button></td></tr>`;
  return `<tr><td><b>${esc(t.id)}</b> ${esc(t.test)}${t.vof?` <span class="note">(new version of ${esc(t.vof)})</span>`:""}<div class="note">${esc(t.metric)} · ${esc(t.method)}${isCore(t)?" · core: run on every candidate":""}</div></td><td>${esc(t.cat)}</td><td>${esc(t.pass)}</td>
  <td>${runs.length?runs.map(r=>`<div><span class="${/^y/i.test(r.pass)?"ok":"no"}">${esc(r.company)}: ${esc(r.result)}</span> <span class="note">${esc(r.date)}</span></div>`).join(""):'<span class="note">no runs yet</span>'}</td>
  <td class="ea">${locked(t.id)?`<button class="sm" data-edit="${esc(t.id)}" title="It has runs, so changes become a new version">New version</button><button class="sm" data-retire="${esc(t.id)}">Retire</button>`:`<button class="sm" data-edit="${esc(t.id)}">Edit</button><button class="sm" data-del="${esc(t.id)}">Remove</button>`}</td></tr>`}
function renderPrep(){const q=S.inbox.filter(c=>c.status==="qualified"),L=latest();
  $("pcount").textContent=q.filter(c=>!scope(c).length).length||"";
  const core=coreSet(),sols=[...new Set(active().filter(t=>!isCore(t)).map(t=>t.sol))].filter(Boolean).sort();
  const tbl=ts=>`<div class="scroll"><table><tr><th>Eval</th><th>Category</th><th>Pass when</th><th>Runs</th><th></th></tr>${ts.map(evalRow).join("")}</table></div>`;
  $("eset").innerHTML=`<div class="card" id="set-core"><div><h3>Core evals</h3><div class="note">Run on every candidate, always. They don't belong to any solution.</div>${core.length?tbl(core):`<p class="note">No core evals.</p>`}<div class="status" id="es-core"></div></div><div></div></div>`+sols.map(sol=>{const own=setFor(sol),users=q.filter(c=>c.to===sol);
    return `<div class="card" id="set-${esc(sol)}"><div><h3>Eval set ${A(sol)}: ${esc(node(sol)?.title||"")}</h3><div class="note">Used by: ${users.length?users.map(c=>`${esc(c.company)} (${esc(c.id)})`).join(", "):"no qualified candidate yet"}</div>
    ${tbl(own)}<div class="status" id="es-${esc(sol)}"></div></div><div></div></div>`}).join("");
  $("plist").innerHTML=q.map(c=>{const ts=scope(c);
    return `<div class="card"><div><h3>${esc(c.name)} <span class="note" style="font-weight:400">· ${esc(c.company)} · ${esc(c.id)}</span></h3><div>${matchHtml(c)}</div>
    <div class="note">Runs the eval set of ${A(c.to)} plus the core evals: ${ts.length} eval${ts.length===1?"":"s"}, ${ts.filter(t=>L[c.company+"|"+t.id]).length} run for ${esc(c.company)}. <a href="#library">See the ${esc(c.to)} set in the library</a></div>
    ${ts.length?`<div class="scroll"><table><tr><th>Eval</th><th>Category</th><th>Pass when</th><th>Latest run for ${esc(c.company)}</th></tr>${ts.map(t=>{const r=L[c.company+"|"+t.id];return `<tr><td><b>${esc(t.id)}</b> ${esc(t.test)}</td><td>${esc(t.cat)}</td><td>${esc(t.pass)}</td><td>${r?`<span class="${/^y/i.test(r.pass)?"ok":"no"}">${esc(r.result)}</span> <span class="note">${esc(r.date)}</span>`:'<span class="note">not run yet</span>'}</td></tr>`}).join("")}</table></div>`:`<p class="note">No eval set for ${esc(c.to)} yet: generate one.</p>`}
    <div class="status" id="ps-${esc(c.id)}"></div></div>
    <div class="acts">${ts.length?`<button class="k" data-plan="${esc(c.id)}"><svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 2.5h9l2 2v9h-11zM5 2.5v3.5h5.5V2.5M5 13.5V9.5h6v4"/></svg>Save run plan to Drive</button><button class="lnk" data-g="${esc(c.id)}">Propose evals for gaps</button>`:`<button class="k" data-g="${esc(c.id)}">Generate evals</button>`}</div></div>`}).join("")||`<p class="note">Qualify a candidate in the Inbox first.</p>`}
function renderResults(){
  const L=Object.values(latest()).sort((a,b)=>a.company.localeCompare(b.company)||a.test.localeCompare(b.test));
  $("rtab").innerHTML=`<tr><th>Vendor</th><th>Test</th><th>Result</th><th>Date</th></tr>`+L.map(r=>{const t=S.tests.find(x=>x.id===r.test);return `<tr><td>${esc(r.company)}</td><td><b>${esc(r.test)}</b> ${esc(t?.test||"")}<div class="note">${esc(r.cat)} · pass when ${esc(t?.pass||"")}</div></td><td class="${/^y/i.test(r.pass)?"ok":"no"}">${esc(r.result)}</td><td class="note" style="white-space:nowrap">${esc(r.date)}</td></tr>`}).join("")}
function renderTree(){const kids=p=>S.tree.filter(n=>n.parent===p);
  const items=id=>{const cs=S.inbox.filter(c=>c.to===id);return cs.length?`<div class="mini">${cs.map(c=>`<span class="tag${c.match==="new solution"?" o":c.status==="qualified"?" k":""}">${esc(c.company)}: ${esc(c.name)}${c.match==="new solution"?" (new solution)":""} · ${esc(c.status)}</span>`).join(" ")}</div>`:""};
  const proven=id=>{const P=proofs(id);return P.length?`<div class="proof"><span class="note">Proven by our evals:</span> ${P.map(p=>{const n=p.items.filter(x=>x.ok).length;return `<button type="button" class="pf${n===p.items.length?" all":""}" data-pf="${esc(id)}|${esc(p.co)}" aria-label="${esc(p.co)}: ${n} of ${p.items.length} evals passed">${esc(p.co)} <span class="note">${n}/${p.items.length}</span></button>`}).join(" ")}</div>`:(n=>n&&n.type==="solution"?`<div class="proof note">Proven by our evals: nothing yet</div>`:"")(node(id))};
  const one=(n,cls)=>`<div class="node${cls} t-${esc(String(n.type||"").split(" ")[0])}"><span class="k">${esc(n.type)} ${esc(n.id)}</span><div><b>${esc(n.title)}</b></div>${n.detail?`<div class="note">${esc(n.detail)}</div>`:""}${items(n.id)}${proven(n.id)}</div>`;
  const root=S.tree.find(n=>!n.parent);if(!root){$("ost").innerHTML='<p class="note">No tree found in the Sheet.</p>';return}
  $("ost").innerHTML=one(root,"")+kids(root.id).map(p=>one(p,"")+kids(p.id).map(s=>one(s," sol")).join("")).join("")}
function renderSignals(){const L=[...S.signals].sort((a,b)=>b.saved.localeCompare(a.saved)||a.id.localeCompare(b.id));
  $("slist").innerHTML=L.length?L.map(g=>`<div class="card"><div><h3>${esc(g.name)} <span class="note" style="font-weight:400">· ${esc(g.company)}</span></h3>
    <div class="meta">${esc(g.id)} · saved ${esc(g.saved)} · ${esc(g.kind)} · ${g.url?`<a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.source)}</a>`:esc(g.source)}</div>
    ${g.quote?`<q>${esc(g.quote)}</q>`:""}<div>${g.to?`<span class="match">Related to ${A(g.to)}: ${esc(node(g.to)?.title||"")}</span>`:`<span class="match none">No link to the tree</span>`}</div><div class="note">${esc(g.why)}</div></div>
    <div class="acts"><span class="note">Use for: ${esc(g.use)}</span>${cand(g.id)?.status==="saved"?`<button class="sm" data-q="${esc(g.id)}">Qualify for testing</button>`:cand(g.id)?.status==="qualified"?`<span class="tag k">qualified</span><a href="#prep">Evals</a>`:""}</div></div>`).join(""):`<p class="note">Nothing saved yet. Use "Save for later" in the Inbox.</p>`}
function renderAll(){renderInbox();if(!S.edit)renderPrep();renderResults();renderTree();renderSignals()}

/* ---------- actions ---------- */
async function saveSignal(id){const c=cand(id);if(!c)return;await decide(id,"saved");if(c.status!=="saved"||S.signals.some(g=>g.id===id))return;
  const v=[c.id,c.decided,c.name,c.company,c.kind,c.source,c.url,c.quote,c.to,c.why,"workshops, exploration, benchmarks"];
  try{if(MCP)await call("Google Sheets","append_values",{spreadsheetId:SHEET,range:"'Market signals'!A1",values:[v]});S.signals.push(Object.fromEntries(SK.map((k,j)=>[k,v[j]])));renderAll();
    alertLine("istat",`${c.name} saved to Market signals for the development team.${MCP?"":" (Snapshot mode: not saved.)"}`)}catch(e){alertLine("istat",`Marked saved, but not added to Market signals: ${e.message||e}`)}}
async function decide(id,status){const c=cand(id);if(!c)return;const prev=[c.status,c.decided];c.status=status;c.decided=today();renderAll();
  if(!MCP)return;try{await call("Google Sheets","update_values",{spreadsheetId:SHEET,range:`Inbox!M${c.row}:N${c.row}`,values:[[status,c.decided]]})}catch(e){[c.status,c.decided]=prev;renderAll();alertLine("istat",`Not saved: ${e.message||e}`)}}
const alertLine=(id,t)=>{const el=$(id);if(el)el.textContent=t};
const treeText=()=>S.tree.map(n=>`${n.id} (${n.type}${n.parent?", under "+n.parent:""}): ${n.title}`).join("\n");
const SAMPLE_NEWS=`AI Assistant Weekly (sample newsletter), 11 Dec 2026

1. Tessely launched Household Mode: one assistant shared by a family, with private memories for each member and a shared shopping list.
2. Fernhill Labs released an on-device German speech model; in their own benchmark it reaches a 4% word error rate on phone audio.
3. Cadenza Labs release 4.3 adds caller ID passthrough, so outbound calls show the brand's own phone number.
4. Fernhill Labs is hiring a VP of Sales in Berlin.`;
async function findCandidates(){const text=$("itext").value.trim(),origin=$("iorigin").value;if(!text){alertLine("istat","Paste some text first.");return}
  const sample=await getSample();if(!sample){alertLine("istat","Claude is not available here.");return}
  $("igo").disabled=true;alertLine("istat","Reading and matching to our customer problems… (a long newsletter can take up to a minute)");
  try{const out=await sample.json(`You scout the personal AI assistant ecosystem for a product team. Their opportunity solution tree (fixed, human-owned):
${treeText()}

The text below is a newsletter, email or notes. Most of it will be noise for this team. Keep ONLY the new tools, models, agents, features or releases that serve a solution or address a customer problem in this tree (at most 6). Skip everything else: sponsored items and ads, research and policy essays, funding, data centres, hiring, and products with no link to the tree. For each kept item:
- name (short), company, kind (tool|model|agent|release|partner)
- quote: 6 to 30 words copied EXACTLY from the text
- url: the item's own link exactly as written in the text (if the text uses numbered references like [9], take the link listed under that number), or "" if there is none
- match: "solution" if it serves an existing solution (give its S id), "opportunity" if it addresses a customer problem but fits no listed solution (give the O or P id), "new solution" if it is a new way to solve a listed problem (give the O or P id)
- to: the id
- why: one plain sentence, no hype. A vendor's own benchmark is a claim, not proof.
Also return source: the newsletter or sender name and the issue date if the text states them (like "TLDR AI 2026-12-11"), else "". And skipped: short titles of the items you left out (at most 12).
Return JSON only: {"source":"","items":[{"name":"","company":"","kind":"","quote":"","url":"","match":"","to":"","why":""}],"skipped":[""]}

TEXT:
${text}`,{cache:false});
    const items=(out?.items||[]).filter(i=>i&&i.name),ok=[],dropped=[],skipped=(out?.skipped||[]).filter(Boolean),seen=new Set(S.inbox.map(c=>norm(c.name)+"|"+norm(c.company)));
    items.forEach(i=>{if(i.match==="none"||!i.to){skipped.push(i.name);return}
      if(seen.has(norm(i.name)+"|"+norm(i.company))){dropped.push(i);return}
      if(i.quote&&norm(text).includes(norm(i.quote))&&node(i.to)){i.url=(i.url&&text.includes(i.url))?String(i.url).replace(/[?&]utm_[^#]*$/,""):"";ok.push(i)}else dropped.push(i)});
    const id=nextId(S.inbox,"IN",2),src={newsletter:"Newsletter",inbox:"Email",drive:"Drive notes",web:"Web page"}[origin]||origin;
    const srcName=String(out?.source||"").slice(0,80)||src+" (pasted "+today()+")";
    const vals=ok.map((i,k)=>[id(k+1),today(),i.name,i.company||"",i.kind||"release",origin,srcName,i.url||"",i.quote,i.match,i.to,i.why||"","new",""]);
    if(MCP&&vals.length)await call("Google Sheets","append_values",{spreadsheetId:SHEET,range:"Inbox!A1",values:vals});
    vals.forEach(v=>S.inbox.push(Object.fromEntries(IK.map((k,j)=>[k,v[j]]).concat([["row",S.inbox.length+2]]))));
    S.filter="new";setChips();renderAll();
    const sk=skipped.length?` ${skipped.length} item${skipped.length===1?"":"s"} skipped as not relevant to the tree (${skipped.slice(0,4).join("; ")}${skipped.length>4?"; …":""}).`:"";
    alertLine("istat",`${ok.length} candidate${ok.length===1?"":"s"} added to the inbox${out?.source?" from "+srcName:""}.${sk}${dropped.length?` ${dropped.length} left out (already in the inbox, quote not word for word, or unknown tree id).`:""}${MCP?"":" (Snapshot mode: not saved.)"}`)}
  catch(e){alertLine("istat",`Stopped: ${e.message||e}`)}finally{$("igo").disabled=false}}
const METHODS=["transcript check","timed on the recording","code check","manual review","document check"];
const STYLE=()=>["E-01","E-02","E-06"].map(i=>S.tests.find(t=>t.id===i)).filter(Boolean).map(t=>`- test "${t.test}" | metric "${t.metric}" | method "${t.method}" | pass_when "${t.pass}"`).join("\n");
const clip=(v,w,c)=>{let x=String(v||"").trim().replace(/\s+/g," ").replace(/[.;]+$/,"").replace(/^the assistant (should |can |will |must )?/i,"");x=x.charAt(0).toUpperCase()+x.slice(1);let ws=x.split(" ");if(ws.length>w)x=ws.slice(0,w).join(" ");while(x.length>c&&x.includes(" "))x=x.slice(0,x.lastIndexOf(" "));return x.replace(/[,:;–-]+$/,"").trim()};
async function genTests(cid){const c=cand(cid),sample=await getSample(),st=`ps-${cid}`;if(!sample){alertLine(st,"Claude is not available here.");return}
  alertLine(st,"Drafting evals…");
  try{const n=node(c.to),have=scope(c),ex=(have.length?have:active().slice(0,4)).map(t=>`${t.id} ${t.cat}: ${t.test} | ${t.metric} | ${t.method} | ${t.pass}`).join("\n");
    const out=await sample.json(`${have.length?"This candidate already runs the eval set below. Propose 0 to 3 NEW evals only for gaps the set does not cover; do not repeat or reword existing ones.":"Draft 2 to 4 evals that would show whether this candidate really delivers."} They become a reusable eval set for ${c.to}: ${n?.title||""}, used for every candidate that serves it, in a personal AI assistant run by a telco for its customers.
Candidate: ${c.name} by ${c.company}. ${c.quote?`Source says: "${c.quote}".`:""}
Categories (use exactly one per eval): ${S.cats.map(x=>`${x.name} (${x.covers})`).join("; ")}.
Each eval is a real user job with a measurable pass bar, run by our team outside this tool. Plain words.
Keep every field as short as our library examples: test at most 7 words (no full sentences, no "the assistant"), metric at most 6 words, method one of ${METHODS.join(", ")}, pass_when at most 4 words (a number or count, like "18 of 20" or "1.0 s or less").
Library examples (match their length and style):
${STYLE()}
${have.length?"Existing set for this solution":"More examples"}:
${ex}
Return JSON only: {"tests":[{"category":"","test":"","metric":"","method":"","pass_when":""}]}`,{cache:false});
    const cats=S.cats.map(x=>x.name),seen=new Set(active().map(t=>norm(t.test))),ts=(out?.tests||[]).filter(t=>t&&t.test&&cats.includes(t.category)&&!seen.has(norm(t.test))).slice(0,4);
    if(!ts.length){alertLine(st,have.length?"No gaps found: the existing eval set covers it.":"No usable evals came back. Try again.");return}
    const id=nextId(S.tests,"E",2);
    const vals=ts.map((t,k)=>[id(k+1),c.to,t.category,clip(t.test,7,60),clip(t.metric,6,45),METHODS.includes(String(t.method||"").trim().toLowerCase())?String(t.method).trim().toLowerCase():clip(t.method,4,30),clip(t.pass_when,5,30),"no","active","",today()]);
    if(MCP)await call("Google Sheets","append_values",{spreadsheetId:SHEET,range:"Tests!A1",values:vals});
    vals.forEach(v=>S.tests.push(Object.fromEntries(TK.map((k,j)=>[k,v[j]]))));renderAll();alertLine(`ps-${cid}`,`${vals.length} eval${vals.length===1?"":"s"} added to the ${c.to} set.${MCP?"":" (Snapshot mode: not saved.)"}`)}
  catch(e){alertLine(st,`Stopped: ${e.message||e}`)}}
const csvOf=cid=>{const c=cand(cid);return ["company,test,result,pass",...scope(c).map(t=>`${c.company},${t.id},,`)].join("\n")};
async function savePlan(cid){const c=cand(cid),ts=scope(c),st=`ps-${cid}`;
  const md=`# Eval run plan: ${c.name} (${c.company}), ${today()}\n\nA snapshot. The eval set itself lives in the Sheet's Tests tab and may change later.\n\nWhy we test it: ${c.why}\nTree: ${c.match} ${c.to} ${node(c.to)?.title||""}\n${c.url?`Source: ${c.url}\n`:""}\n${ts.map(t=>`## ${t.id} ${t.test}\n- Eval set: ${t.sol||"core"}\n- Category: ${t.cat}\n- Metric: ${t.metric}\n- How we measure: ${t.method}\n- Pass when: ${t.pass}\n`).join("\n")}\n## Return the results as CSV\n\n${csvOf(cid)}\n`;
  if(!MCP){alertLine(st,"Snapshot mode: connect Google Drive to save.");return}
  try{const r=await call("Google Drive","create_file",{title:`Eval run plan ${c.id} ${c.company} – ${today()}`,parentId:OUTFOLDER,contentMimeType:"text/markdown",textContent:md});const f=findFiles(r)[0];
    $(st).innerHTML=`Saved: ${f?.viewUrl?`<a href="${esc(f.viewUrl)}" target="_blank" rel="noopener">${esc(f.title)}</a>`:"run plan in Drive"}`}catch(e){alertLine(st,`Not saved: ${e.message||e}`)}}
async function importResults(){const lines=$("rtext").value.trim().split(/\r?\n/).filter(Boolean);if(lines.length<2){alertLine("rstat","Paste a header row and at least one result.");return}
  const h=lines[0].toLowerCase().split(",").map(s=>s.trim()),ix=k=>h.indexOf(k);
  if(["company","test","result","pass"].some(k=>ix(k)<0)){alertLine("rstat","The header needs company, test, result, pass.");return}
  const pv=p=>p[p.length-(h.length-ix("pass"))]||"";const ok=[],bad=[];lines.slice(1).forEach(l=>{const p=l.split(",").map(s=>s.trim()),t=S.tests.find(x=>x.id===p[ix("test")]);
    const res=p.slice(ix("result"),p.length-(h.length-1-ix("result"))).join(", ");
    if(t&&p[ix("company")]&&res&&/^(yes|no)$/i.test(pv(p)))ok.push([today(),p[ix("company")],t.id,t.cat,res,pv(p).toLowerCase(),"imported "+today()]);else bad.push(p[ix("test")]||l)});
  const before=proofKey(),bp=Object.fromEntries(JSON.parse(before));
  try{if(MCP&&ok.length)await call("Google Sheets","append_values",{spreadsheetId:SHEET,range:"Results!A1",values:ok});
    ok.forEach(v=>S.results.push(Object.fromEntries(RK.map((k,j)=>[k,v[j]]))));renderAll();
    const changed=JSON.parse(proofKey()).filter(([id,p])=>JSON.stringify(p)!==JSON.stringify(bp[id])).map(([id])=>id);
    alertLine("rstat",`${ok.length} result${ok.length===1?"":"s"} imported${bad.length?`; ${bad.length} skipped (unknown test id, wrong company or pass not yes/no: ${bad.join(", ")})`:""}.${changed.length?` Customer problems updated under ${changed.join(", ")}.`:""}${MCP?"":" (Snapshot mode: not saved.)"}`)}
  catch(e){alertLine("rstat",`Not imported: ${e.message||e}`)}}

/* ---------- edit evals ---------- */
const testRow=t=>TK.map(k=>t[k]??"");
const evSt=t=>isCore(t)?"es-core":`es-${t.sol}`;
async function rewriteTests(old){if(!MCP)return;const n=Math.max(old.length,S.tests.length)+1,vals=[SNAP.Tests[0],...S.tests.map(testRow)];while(vals.length<n)vals.push(Array(TK.length).fill(""));
  await call("Google Sheets","update_values",{spreadsheetId:SHEET,range:`Tests!A1:K${n}`,values:vals})}
async function saveEdit(id){const t=S.tests.find(x=>x.id===id);if(!t)return;const st=evSt(t),old=S.tests.map(x=>({...x}));
  const v=k=>($("e-"+k)?.value||"").trim();if(!v("test")||!v("pass")){alertLine(st,"An eval needs a name and a pass bar.");return}
  const f={test:v("test"),metric:v("metric"),method:v("method"),pass:v("pass"),cat:v("cat")};S.edit="";let msg;
  if(locked(id)){const base=t.vof||t.id,vs=S.tests.filter(x=>x.vof===base).length,nid=base+"bcdefghij"[vs];
    t.status="replaced";S.tests.push({...t,...f,id:nid,status:"active",vof:base,created:today()});msg=`${nid} created as a new version of ${base}. Runs of ${id} stay on record; ${nid} needs fresh runs.`}
  else{Object.assign(t,f);msg=`${id} updated.`}
  renderAll();try{await rewriteTests(old);alertLine(st,msg+(MCP?" Save a run plan again to refresh a Drive copy.":" (Snapshot mode: not saved.)"))}catch(e){S.tests=old;renderAll();alertLine(st,`Not saved: ${e.message||e}`)}}
async function removeTest(id,retire){const k=S.tests.findIndex(x=>x.id===id);if(k<0)return;const t=S.tests[k],st=evSt(t),old=S.tests.map(x=>({...x}));
  if(!retire&&locked(id)){alertLine(st,`${id} has runs, so it can only be retired.`);return}
  if(retire)t.status="retired";else S.tests.splice(k,1);renderAll();
  try{await rewriteTests(old);alertLine(st,`${id} ${retire?"retired: its runs stay on record, but it no longer counts in the map":"removed"}.${MCP?"":" (Snapshot mode: not saved.)"}`)}catch(e){S.tests=old;renderAll();alertLine(st,`Not saved: ${e.message||e}`)}}
/* ---------- ask ---------- */
function sources(){const src={};
  S.tree.forEach(n=>src[n.id]={type:"tr",label:"customer problems",text:`${n.type}: ${n.title}${n.parent?` (under ${n.parent})`:""}`,href:"#tree"});
  S.inbox.forEach(c=>src[c.id]={type:"sg",label:c.status==="saved"?"market signal, saved":"market signal",text:`${c.company}: ${c.name}. ${c.origin}, ${c.source}, ${c.date}.${c.quote?` Says: "${c.quote}".`:""} Matched to ${c.to||"nothing"} (${c.match}). Status: ${c.status}.`,href:c.status==="saved"?"#signals":"#inbox",url:c.url});
  const Lt=latest();S.tests.forEach(t=>{const runs=Object.values(Lt).filter(r=>r.test===t.id),planned=companies().filter(co=>scopeOfCompany(co).some(x=>x.id===t.id)&&!Lt[co+"|"+t.id]);
    const head=`Eval ${t.id} (${t.sol?`set ${t.sol}`:"core"}, ${t.cat}${t.status!=="active"?`, ${t.status}`:""}): ${t.test}. Pass when ${t.pass}.`;
    src[t.id]=runs.length?{type:"ev",label:"test evidence",text:`${head} Our latest runs: ${runs.map(r=>`${r.company} ${r.date}: ${r.result}, ${/^y/i.test(r.pass)?"PASSED":"FAILED"}`).join("; ")}.${planned.length?` Planned, not run yet for: ${planned.join(", ")}.`:""}`,href:"#results"}
      :{type:"pl",label:"test planned",text:`${head} Not run yet${planned.length?` (planned for ${planned.join(", ")})`:""}.`,href:"#prep"}});
  return src}
const ASKED=[];
async function ask(q){q=(q||$("aq").value).trim();if(!q){alertLine("astat","Type a question first.");return}
  const sample=await getSample();if(!sample){alertLine("astat","Claude is not available here.");return}
  const src=sources(),ctx=Object.entries(src).map(([id,x])=>`[${id}] (${x.label}) ${x.text}`).join("\n");
  $("ago").disabled=true;alertLine("astat","Reading the tree, signals, tests and results…");
  try{const out=await sample.json(`You answer questions for a product team that runs a personal AI assistant for a telco's customers. Use ONLY the sources below. Each source has an id and a type:
- opportunity tree: our validated customer problems and solutions
- market signal: what a company or source says; a claim, not proof, even if it quotes a benchmark
- test planned: a test we wrote but have not run
- test evidence: our own test result (pass or fail)
Rules: cite the id in square brackets after every claim, like [E-02] or [IN-01]. Never present a market signal as tested. Say plainly what we have tested and what is only claimed. If the sources do not answer the question, say so. Plain words.\nFormat the answer in Markdown: one short opening sentence; when the question is about a vendor, a solution or coverage, one "### S1: <solution title>" heading per solution; under it, a table of our eval runs with exactly these columns: | Eval | Result | Pass | Date | (Eval cell like "[E-02] Reply speed", Pass is ✓ or ✗, use "not run" for planned evals), then "- " bullets for market signals and claims not tested yet, each with its [IN-..] id. End with a one-line summary. No other headings.
Return JSON only: {"answer":"","tested":["test ids with evidence that you used"],"only_claimed":["IN ids you used that we have not tested"],"gaps":"one sentence on what we don't know yet, or empty"}

SOURCES:
${ctx}

QUESTION: ${q}`,{cache:false});
    const ans=String(out?.answer||"").trim();if(!ans){alertLine("astat","No answer came back. Try again.");return}
    const used=[...new Set([...ans.matchAll(/\[([A-Z]+-?\d+[a-z]?)\]/g)].map(m=>m[1]))],known=used.filter(id=>src[id]),unknown=used.filter(id=>!src[id]);
    ASKED.unshift({q,ans,known,unknown,gaps:out?.gaps||""});$("aq").value="";renderAsk();alertLine("astat","")}
  catch(e){alertLine("astat",`Stopped: ${e.message||e}`)}finally{$("ago").disabled=false}}
function md(text,chip){const inl=t=>esc(t).replace(/\*\*(.+?)\*\*/g,"<b>$1</b>").replace(/\[([A-Z]+-?\d+[a-z]?)\]/g,(m,id)=>chip(id));
  const lines=String(text).split(/\r?\n/),out=[];let i=0;
  while(i<lines.length){const l=lines[i].trim();
    if(!l){i++;continue}
    if(/^\|/.test(l)){const rows=[];while(i<lines.length&&/^\|/.test(lines[i].trim())){const r=lines[i].trim();if(!/^\|[\s:|-]+\|$/.test(r))rows.push(r.replace(/^\||\|$/g,"").split("|").map(c=>c.trim()));i++}
      if(rows.length)out.push(`<div class="scroll"><table class="at"><tr>${rows[0].map(c=>`<th>${inl(c)}</th>`).join("")}</tr>${rows.slice(1).map(r=>`<tr>${r.map(c=>`<td class="${c==="✓"?"ok":c==="✗"?"no":""}">${inl(c)}</td>`).join("")}</tr>`).join("")}</table></div>`);continue}
    if(/^[-*] /.test(l)){const it=[];while(i<lines.length&&/^[-*] /.test(lines[i].trim())){it.push(`<li>${inl(lines[i].trim().slice(2))}</li>`);i++}out.push(`<ul>${it.join("")}</ul>`);continue}
    const h=l.match(/^(#{1,4})\s+(.*)/);if(h){out.push(`<h4>${inl(h[2])}</h4>`);i++;continue}
    out.push(`<p>${inl(l)}</p>`);i++}
  return out.join("")}
function renderAsk(){const src=sources(),chip=id=>{const x=src[id];return x?`<a class="pv ${x.type}" href="${x.href}" title="${esc(x.label)}">${esc(id)}</a>`:`<span class="pv" title="not a known source">${esc(id)}?</span>`};
  const order={ev:0,pl:1,sg:2,tr:3};
  $("alist").innerHTML=ASKED.map(a=>`<div class="ans"><div class="qq">${esc(a.q)}</div>${md(a.ans,chip)}
    ${a.gaps?`<p class="note">Not known yet: ${esc(a.gaps)}</p>`:""}
    <div class="src"><b>Sources</b>${a.known.sort((x,y)=>order[src[x].type]-order[src[y].type]).map(id=>`<div>${chip(id)} <span class="note">${esc(src[id].label)}:</span> ${esc(src[id].text)}${src[id].url?` <a href="${esc(src[id].url)}" target="_blank" rel="noopener">source</a>`:""}</div>`).join("")}
    ${a.unknown.length?`<div class="note">Removed: ${a.unknown.map(esc).join(", ")} cited but not found in the tool.</div>`:""}</div></div>`).join("")}

/* ---------- proof tip ---------- */
let tipFor="";
function showTip(el){const [sol,co]=el.dataset.pf.split("|"),p=proofs(sol).find(x=>x.co===co);if(!p)return;const tip=$("tip");
  tip.innerHTML=`<div class="tq">${esc(co)} · ${esc(sol)}</div><table class="tt"><tr><th>Eval</th><th>Result</th><th></th><th>Date</th></tr>${p.items.map(x=>`<tr><td>${esc(x.id)} ${esc(x.test)}</td><td>${esc(x.result)}</td><td>${x.ok?"pass":"fail"}</td><td>${esc(x.date)}</td></tr>`).join("")}</table>`;
  const r=el.getBoundingClientRect();tip.classList.add("on");const w=tip.offsetWidth,h=tip.offsetHeight;
  tip.style.left=Math.max(8,Math.min(r.left,innerWidth-w-8))+"px";tip.style.top=(r.bottom+h+8>innerHeight?r.top-h-6:r.bottom+6)+"px";tipFor=el.dataset.pf}
const hideTip=()=>{$("tip").classList.remove("on");tipFor=""};
document.addEventListener("mouseover",e=>{const b=e.target.closest(".pf");if(b)showTip(b)});
document.addEventListener("mouseout",e=>{const b=e.target.closest(".pf");if(b&&!b.contains(e.relatedTarget))hideTip()});
document.addEventListener("focusin",e=>{const b=e.target.closest(".pf");if(b)showTip(b)});
document.addEventListener("focusout",e=>{if(e.target.closest(".pf"))hideTip()});
document.addEventListener("click",e=>{const b=e.target.closest(".pf");if(b){if(tipFor===b.dataset.pf&&e.pointerType!=="mouse")hideTip();else showTip(b)}else if(tipFor)hideTip()});
addEventListener("scroll",hideTip,{passive:true});

/* ---------- wiring ---------- */
function setChips(){document.querySelectorAll("#if button").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.f===S.filter)))}
document.addEventListener("click",e=>{const t=e.target.closest("button");if(!t)return;const d=t.dataset;
  if(d.q)decide(d.q,"qualified");else if(d.r)decide(d.r,"rejected");else if(d.s)saveSignal(d.s);else if(d.edit){S.edit=d.edit;renderPrep()}else if(d.ecancel){S.edit="";renderPrep()}else if(d.esave)saveEdit(d.esave);else if(d.del)removeTest(d.del);else if(d.retire)removeTest(d.retire,true);else if(d.ask){$("aq").value=d.ask;ask(d.ask)}else if(d.f){S.filter=d.f;setChips();renderInbox()}
  else if(d.g)genTests(d.g);else if(d.plan)savePlan(d.plan);
  else if(d.csv){navigator.clipboard?.writeText(csvOf(d.csv)).then(()=>alertLine(`ps-${d.csv}`,"CSV copied: run the tests, fill in result and pass, then import it on the Results tab."),()=>alertLine(`ps-${d.csv}`,csvOf(d.csv)))}});
$("igo").onclick=findCandidates;$("isample").onclick=()=>{$("itext").value=SAMPLE_NEWS;$("iorigin").value="newsletter"};
let armed=0;$("reset").onclick=async()=>{if(!armed){armed=1;$("reset").textContent="Click again to reset Inbox, Tests, Results and Market signals";setTimeout(()=>{armed=0;$("reset").textContent="Reset demo data"},5000);return}
  armed=0;$("reset").textContent="Reset demo data";const tabs=[["Inbox","N",SNAP.Inbox,S.inbox,set.inbox],["Tests","K",SNAP.Tests,S.tests,set.tests],["Results","G",SNAP.Results,S.results,set.results],["'Market signals'","K",SNAP.Signals,S.signals,set.signals]];
  try{for(const [t,col,seed,cur,fn] of tabs){const n=Math.max(seed.length,cur.length+1),w=seed[0].length,vals=Array.from({length:n},(_,i)=>seed[i]||Array(w).fill(""));
      if(MCP)await call("Google Sheets","update_values",{spreadsheetId:SHEET,range:`${t}!A1:${col}${n}`,values:vals});fn(seed)}
    renderAll();$("resetst").textContent=`Back to the demo start.${MCP?"":" (Snapshot mode.)"} Test plan Docs stay in Drive.`}catch(e){$("resetst").textContent=`Not reset: ${e.message||e}`}};
$("rgo").onclick=importResults;$("ago").onclick=()=>ask();$("rsample").onclick=()=>{$("rtext").value=SNAP.demo_import};
function route(){const h=(location.hash||"#inbox").slice(1),v=["inbox","prep","results","ask","signals","tree","library"].includes(h)?h:"inbox";
  document.querySelectorAll(".view").forEach(s=>s.classList.toggle("on",s.id==="v-"+v));
  document.querySelectorAll("#tabs a").forEach(x=>{if(x.getAttribute("href")==="#"+v)x.setAttribute("aria-current","page");else x.removeAttribute("aria-current")})}
window.addEventListener("hashchange",route);
set.tree(SNAP.Tree);set.cats(SNAP.Categories);set.inbox(SNAP.Inbox);set.tests(SNAP.Tests);set.results(SNAP.Results);set.signals(SNAP.Signals);renderAll();route();
$("livetx").textContent=`Snapshot from ${SNAP.at}`;
window.DI={S,proofs,mapData,latest,set};
(async()=>{try{MCP=await claude.use("mcp")}catch(e){MCP=null}if(!MCP){$("livetx").textContent=`Snapshot from ${SNAP.at}. Connect Google Sheets and Drive to work live.`;return}
  const got={};const on=(k,fn)=>ev=>{if(ev.type==="data"){const v=findValues(ev.result?.payload);if(v&&v.length>=1){fn(v);got[k]=1;renderAll();if(got.i&&got.t){S.live=true;$("live").classList.add("on");$("livetx").textContent="Live from Google Sheets"}}}
    else if(ev.type==="error"&&!S.live)$("livetx").textContent=`Snapshot from ${SNAP.at}: Google Sheets ${ev.error?.code||"unavailable"}`};
  const W=(k,range,fn,ms)=>MCP.watchTool("Google Sheets","get_values",{spreadsheetId:SHEET,range},on(k,fn),{refetchInterval:ms});
  W("o","'Opportunity tree'!A1:E200",set.tree,600000);W("c","Categories!A1:C50",set.cats,600000);W("i","Inbox!A1:N2000",set.inbox,60000);W("t","Tests!A1:K2000",set.tests,60000);W("r","Results!A1:G5000",set.results,60000);W("g","'Market signals'!A1:K2000",set.signals,60000)})();
/* collapsible cards: one line with the title by default (K, 11 Dec) */
(()=>{const OPEN=new Set(),LISTS=["ilist","plist","eset","slist"];
  const key=c=>c.id||(c.querySelector("h3")?.textContent||"").replace(/\s+/g," ").trim();
  const apply=box=>{box.querySelectorAll(":scope>.card").forEach(c=>{const h=c.querySelector("h3");if(!h)return;const k=key(c),open=OPEN.has(k);
      c.classList.toggle("cl",!open);if(h.getAttribute("tabindex")!=="0"){h.setAttribute("tabindex","0");h.setAttribute("role","button");h.classList.add("tg")}h.setAttribute("aria-expanded",open?"true":"false")});
    const b=box.previousElementSibling?.classList?.contains("xall")?box.previousElementSibling:null;
    if(b){const cs=[...box.querySelectorAll(":scope>.card")];b.hidden=cs.length<2;b.textContent=cs.length&&cs.every(c=>OPEN.has(key(c)))?"Collapse all":"Expand all"}};
  const toggle=(box,c)=>{const k=key(c);OPEN.has(k)?OPEN.delete(k):OPEN.add(k);apply(box)};
  LISTS.forEach(id=>{const box=document.getElementById(id);if(!box)return;
    const b=document.createElement("button");b.type="button";b.className="lnk xall";b.textContent="Expand all";box.before(b);
    b.onclick=()=>{const cs=[...box.querySelectorAll(":scope>.card")],all=cs.every(c=>OPEN.has(key(c)));cs.forEach(c=>all?OPEN.delete(key(c)):OPEN.add(key(c)));apply(box)};
    box.addEventListener("click",e=>{const h=e.target.closest("h3.tg");if(!h||e.target.closest("a,button"))return;const c=h.closest(".card");if(c&&c.parentElement===box)toggle(box,c)});
    box.addEventListener("keydown",e=>{if(e.key!=="Enter"&&e.key!==" ")return;const h=e.target.closest?.("h3.tg");if(!h)return;e.preventDefault();toggle(box,h.closest(".card"))});
    new MutationObserver(()=>apply(box)).observe(box,{childList:true});apply(box)});
  window.DI_OPEN=OPEN})();
