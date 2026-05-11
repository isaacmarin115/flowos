import { useState, useEffect } from "react";

/* ─── Data ─────────────────────────────────────────────────────── */
const CATEGORIES = ["Work", "Personal", "Learning", "Health", "Finance"];
const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const P_COLOR  = { Critical:"#c0392b", High:"#e67e22", Medium:"#d4ac0d", Low:"#27ae60" };
const P_BG     = { Critical:"#fdecea", High:"#fef3e2", Medium:"#fefbd8", Low:"#eafaf1" };
const CAT_ICON = { Work:"✦", Personal:"✧", Learning:"◆", Health:"◇", Finance:"▲" };
const CAT_HUE  = { Work:"#c0392b", Personal:"#8e44ad", Learning:"#2980b9", Health:"#27ae60", Finance:"#e67e22" };

function uid() { return Math.random().toString(36).slice(2,9); }
function fmtDate(s){ if(!s) return null; const d=new Date(s+"T00:00:00"); return d.toLocaleDateString("en-US",{month:"short",day:"numeric"}); }
function isOverdue(s){ if(!s) return false; return new Date(s+"T00:00:00")<new Date(new Date().setHours(0,0,0,0)); }
function daysLeft(s){ if(!s) return null; return Math.ceil((new Date(s+"T00:00:00")-new Date(new Date().setHours(0,0,0,0)))/(864e5)); }

const SEED = [
  {id:uid(),title:"Review Q2 analytics report",category:"Work",priority:"Critical",due:"2026-04-28",done:false,tags:["analytics","urgent"],created:Date.now()-864e5*2},
  {id:uid(),title:"Complete data pipeline docs",category:"Work",priority:"High",due:"2026-05-08",done:false,tags:["docs","avos"],created:Date.now()-864e5},
  {id:uid(),title:"Morning run — 5 km",category:"Health",priority:"Medium",due:"2026-04-29",done:true,tags:["fitness"],created:Date.now()-864e5*3},
  {id:uid(),title:"Study SQL window functions",category:"Learning",priority:"High",due:"2026-05-10",done:false,tags:["sql","career"],created:Date.now()-864e5},
  {id:uid(),title:"AVOS onboarding materials",category:"Work",priority:"Critical",due:"2026-04-30",done:false,tags:["avos","onboarding"],created:Date.now()},
  {id:uid(),title:"Update monthly budget",category:"Finance",priority:"Low",due:"2026-05-01",done:false,tags:["money"],created:Date.now()-864e5*5},
];

const AI_TIPS = [
  "3 Critical tasks are past due — clear those first, before 10 AM when focus peaks.",
  "Your Learning category hasn't been touched in 4 days. Block 30 min today.",
  "Monday mornings show your highest completion rate — protect that time.",
  "Large Finance tasks tend to stall. Break them into micro-steps of under 15 min.",
];

const BASE = {
  bg:"#faf6ef", paper:"#fdf9f4", border:"#ede5d8",
  ink:"#2c2010", inkMid:"#6b5a48", inkLight:"#a0916e",
  accent:"#c0392b", warm:"#e67e22",
  fontBody:"'DM Sans', sans-serif",
  fontDisplay:"'Playfair Display', Georgia, serif",
};

export default function FlowOS() {
  const [tasks,  setTasks]  = useState(SEED);
  const [view,   setView]   = useState("dashboard");
  const [fCat,   setFCat]   = useState("All");
  const [fPri,   setFPri]   = useState("All");
  const [fStat,  setFStat]  = useState("All");
  const [q,      setQ]      = useState("");
  const [modal,  setModal]  = useState(false);
  const [edit,   setEdit]   = useState(null);
  const [form,   setForm]   = useState({title:"",category:"Work",priority:"Medium",due:"",tags:""});
  const [tipIdx, setTipIdx] = useState(0);
  const [aiLoad, setAiLoad] = useState(false);
  const [aiRes,  setAiRes]  = useState(null);
  const [toast,  setToast]  = useState(null);
  const [calMon, setCalMon] = useState(new Date(2026,3));

  useEffect(()=>{ if(toast){ const t=setTimeout(()=>setToast(null),2800); return()=>clearTimeout(t); }},[toast]);

  const msg = (m,e=false) => setToast({m,e});

  const filtered = tasks.filter(t=>{
    if(fCat!=="All"&&t.category!==fCat) return false;
    if(fPri!=="All"&&t.priority!==fPri) return false;
    if(fStat==="Done"&&!t.done) return false;
    if(fStat==="Active"&&t.done) return false;
    if(fStat==="Overdue"&&(!isOverdue(t.due)||t.done)) return false;
    if(q&&!t.title.toLowerCase().includes(q.toLowerCase())) return false;
    return true;
  }).sort((a,b)=>["Critical","High","Medium","Low"].indexOf(a.priority)-["Critical","High","Medium","Low"].indexOf(b.priority));

  const stats = {
    total:tasks.length,
    done:tasks.filter(t=>t.done).length,
    over:tasks.filter(t=>isOverdue(t.due)&&!t.done).length,
    crit:tasks.filter(t=>t.priority==="Critical"&&!t.done).length,
    pct:Math.round(tasks.filter(t=>t.done).length/tasks.length*100),
  };

  const openNew=()=>{ setEdit(null); setForm({title:"",category:"Work",priority:"Medium",due:"",tags:""}); setModal(true); };
  const openEdit=t=>{ setEdit(t); setForm({title:t.title,category:t.category,priority:t.priority,due:t.due||"",tags:t.tags.join(", ")}); setModal(true); };
  const save=()=>{
    if(!form.title.trim()) return;
    const tags=form.tags.split(",").map(s=>s.trim()).filter(Boolean);
    if(edit){ setTasks(tasks.map(t=>t.id===edit.id?{...t,...form,tags}:t)); msg("Task updated"); }
    else{ setTasks([{id:uid(),...form,tags,done:false,created:Date.now()},...tasks]); msg("Task created"); }
    setModal(false);
  };
  const del=id=>{ setTasks(tasks.filter(t=>t.id!==id)); msg("Deleted",true); };
  const tog=id=>setTasks(tasks.map(t=>t.id===id?{...t,done:!t.done}:t));

  const callAI=async()=>{
    setAiLoad(true); setAiRes(null);
    const pending=tasks.filter(t=>!t.done);
    try{
      const r=await fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({
          model:"claude-sonnet-4-20250514",max_tokens:1000,
          messages:[{role:"user",content:`You are a productivity AI. Analyze these tasks and provide sharp, direct advice in plain text with numbered sections.\n\nTasks: ${JSON.stringify(pending.map(t=>({title:t.title,priority:t.priority,category:t.category,due:t.due})))}\n\nProvide:\n1. TOP 3 tasks to tackle TODAY with brief reasoning\n2. One productivity pattern insight\n3. One risk alert\nMax 180 words. Be direct.`}],
        }),
      });
      const d=await r.json();
      setAiRes(d.content?.map(b=>b.text||"").join("")||"No response.");
    }catch{ setAiRes("Could not reach AI. Check your connection."); }
    setAiLoad(false);
  };

  const calInfo=(()=>{
    const y=calMon.getFullYear(),m=calMon.getMonth();
    return{first:new Date(y,m,1).getDay(),days:new Date(y,m+1,0).getDate(),y,m};
  })();
  const tasksOn=d=>{
    const s=`${calInfo.y}-${String(calInfo.m+1).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
    return tasks.filter(t=>t.due===s);
  };

  const S = styles(BASE);

  return (
    <div style={S.root}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,600;0,700;1,400&family=DM+Sans:wght@300;400;500;600&display=swap');
        *{box-sizing:border-box;margin:0;padding:0;}
        ::-webkit-scrollbar{width:4px;}
        ::-webkit-scrollbar-track{background:#f0ebe3;}
        ::-webkit-scrollbar-thumb{background:#c9b99a;border-radius:2px;}
        @keyframes fadeUp{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
        @keyframes shimmer{0%{background-position:-200% 0}100%{background-position:200% 0}}
        .fu{animation:fadeUp .3s ease both;}
      `}</style>

      {toast&&<div style={{...S.toast,background:toast.e?"#c0392b":"#27ae60"}}>{toast.m}</div>}

      {modal&&(
        <div style={S.overlay} onClick={()=>setModal(false)}>
          <div style={S.modal} onClick={e=>e.stopPropagation()} className="fu">
            <div style={S.mHead}>
              <span style={S.mTitle}>{edit?"Edit task":"New task"}</span>
              <button style={S.xBtn} onClick={()=>setModal(false)}>×</button>
            </div>
            <input style={S.inp} placeholder="What needs to be done?" value={form.title} onChange={e=>setForm({...form,title:e.target.value})} autoFocus/>
            <div style={{display:"flex",gap:10}}>
              <select style={S.sel} value={form.category} onChange={e=>setForm({...form,category:e.target.value})}>
                {CATEGORIES.map(c=><option key={c}>{c}</option>)}
              </select>
              <select style={S.sel} value={form.priority} onChange={e=>setForm({...form,priority:e.target.value})}>
                {PRIORITIES.map(p=><option key={p}>{p}</option>)}
              </select>
            </div>
            <input style={S.inp} type="date" value={form.due} onChange={e=>setForm({...form,due:e.target.value})}/>
            <input style={S.inp} placeholder="Tags, comma separated" value={form.tags} onChange={e=>setForm({...form,tags:e.target.value})}/>
            <button style={S.saveBtn} onClick={save}>{edit?"Save changes":"Create task"}</button>
          </div>
        </div>
      )}

      {/* Sidebar */}
      <aside style={S.sidebar}>
        <div style={S.brand}>
          <div style={S.brandMark}>F</div>
          <div>
            <div style={S.brandName}>FlowOS</div>
            <div style={S.brandSub}>Productivity Suite</div>
          </div>
        </div>
        <nav style={S.nav}>
          {[{id:"dashboard",label:"Overview",icon:"◈"},{id:"tasks",label:"My Tasks",icon:"≡"},{id:"calendar",label:"Calendar",icon:"▦"},{id:"ai",label:"AI Advisor",icon:"✦"}].map(item=>(
            <button key={item.id} style={{...S.navBtn,...(view===item.id?S.navOn:{})}} onClick={()=>setView(item.id)}>
              <span style={{...S.navIco,...(view===item.id?{color:BASE.accent}:{})}}>{item.icon}</span>
              <span style={S.navLbl}>{item.label}</span>
              {item.id==="ai"&&<span style={S.aiBadge}>AI</span>}
            </button>
          ))}
        </nav>
        <div style={S.spBox}>
          <div style={S.spTop}>
            <span style={S.spTitle}>Progress</span>
            <span style={S.spPct}>{stats.pct}%</span>
          </div>
          <div style={S.spTrack}><div style={{...S.spFill,width:`${stats.pct}%`}}/></div>
          <div style={S.spBottom}>
            <span>{stats.done} done</span>
            <span style={{color:BASE.accent}}>{stats.over} overdue</span>
          </div>
        </div>
        <button style={S.addBtn} onClick={openNew}>+ New Task</button>
      </aside>

      {/* Main */}
      <main style={S.main}>
        <div style={S.topbar}>
          <div>
            <div style={S.pageTitle}>
              {view==="dashboard"&&"Good morning."}
              {view==="tasks"&&"Task Board"}
              {view==="calendar"&&"Calendar"}
              {view==="ai"&&"AI Advisor"}
            </div>
            <div style={S.pageSub}>{new Date().toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric",year:"numeric"})}</div>
          </div>
          {view==="tasks"&&(
            <div style={S.filters}>
              <input style={S.search} placeholder="Search…" value={q} onChange={e=>setQ(e.target.value)}/>
              <select style={S.fsel} value={fCat} onChange={e=>setFCat(e.target.value)}><option>All</option>{CATEGORIES.map(c=><option key={c}>{c}</option>)}</select>
              <select style={S.fsel} value={fPri} onChange={e=>setFPri(e.target.value)}><option>All</option>{PRIORITIES.map(p=><option key={p}>{p}</option>)}</select>
              <select style={S.fsel} value={fStat} onChange={e=>setFStat(e.target.value)}><option>All</option><option>Active</option><option>Done</option><option>Overdue</option></select>
            </div>
          )}
        </div>

        <div style={S.body}>

          {/* DASHBOARD */}
          {view==="dashboard"&&(
            <div style={S.dashGrid}>
              {[{l:"Total",v:stats.total,c:"#2c3e50"},{l:"Completed",v:stats.done,c:"#27ae60"},{l:"Overdue",v:stats.over,c:"#c0392b"},{l:"Critical",v:stats.crit,c:"#e67e22"}].map((s,i)=>(
                <div key={s.l} style={{...S.numCard,animationDelay:`${i*.06}s`}} className="fu">
                  <div style={{...S.numStripe,background:s.c}}/>
                  <div style={{...S.numVal,color:s.c}}>{s.v}</div>
                  <div style={S.numLabel}>{s.l}</div>
                </div>
              ))}

              <div style={{...S.card,gridColumn:"1/3",animationDelay:".1s"}} className="fu">
                <div style={S.cardHead}>
                  <span style={S.cardIcon}>✦</span>
                  <span style={S.cardTitle}>AI Insight</span>
                  <button style={S.rotBtn} onClick={()=>setTipIdx((tipIdx+1)%AI_TIPS.length)}>↻ Next</button>
                </div>
                <blockquote style={S.quote}>"{AI_TIPS[tipIdx]}"</blockquote>
                <button style={S.linkBtn} onClick={()=>setView("ai")}>Run full analysis →</button>
              </div>

              <div style={{...S.card,gridColumn:"3/5",animationDelay:".15s"}} className="fu">
                <div style={S.cardHead}><span style={S.cardIcon}>◈</span><span style={S.cardTitle}>By Category</span></div>
                {CATEGORIES.map(c=>{
                  const total=tasks.filter(t=>t.category===c).length;
                  const done=tasks.filter(t=>t.category===c&&t.done).length;
                  const pct=total?Math.round(done/total*100):0;
                  return(
                    <div key={c} style={S.catRow}>
                      <span style={{...S.catDot,background:CAT_HUE[c]}}/>
                      <span style={S.catName}>{c}</span>
                      <div style={S.catTrack}><div style={{...S.catFill,width:`${pct}%`,background:CAT_HUE[c]+"88"}}/></div>
                      <span style={S.catPct}>{pct}%</span>
                    </div>
                  );
                })}
              </div>

              <div style={{...S.card,gridColumn:"1/-1",animationDelay:".2s"}} className="fu">
                <div style={S.cardHead}><span style={S.cardIcon}>≡</span><span style={S.cardTitle}>Recent Tasks</span><button style={S.linkBtn} onClick={()=>setView("tasks")}>View all →</button></div>
                {tasks.slice(0,5).map(t=>(
                  <div key={t.id} style={{...S.recentRow,opacity:t.done?.55:1}}>
                    <button style={S.chk} onClick={()=>tog(t.id)}><span style={{color:t.done?"#27ae60":"#c9b99a",fontSize:18}}>{t.done?"●":"○"}</span></button>
                    <span style={{...S.recentTitle,textDecoration:t.done?"line-through":"none"}}>{t.title}</span>
                    <span style={{...S.chip,background:P_BG[t.priority],color:P_COLOR[t.priority]}}>{t.priority}</span>
                    <span style={S.recentCat}>{CAT_ICON[t.category]} {t.category}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TASKS */}
          {view==="tasks"&&(
            <div>
              <div style={S.taskCount}>{filtered.length} task{filtered.length!==1?"s":""}</div>
              <div style={{display:"flex",flexDirection:"column",gap:8}}>
                {filtered.length===0&&<div style={S.empty}>No tasks match your filters.</div>}
                {filtered.map((t,i)=>{
                  const dl=daysLeft(t.due); const od=isOverdue(t.due)&&!t.done;
                  return(
                    <div key={t.id} style={{...S.tCard,opacity:t.done?.6:1,animationDelay:`${i*.04}s`}} className="fu">
                      <div style={{...S.tStripe,background:P_COLOR[t.priority]}}/>
                      <button style={S.chk} onClick={()=>tog(t.id)}><span style={{color:t.done?"#27ae60":"#c9b99a",fontSize:20}}>{t.done?"●":"○"}</span></button>
                      <div style={S.tBody}>
                        <div style={{...S.tTitle,textDecoration:t.done?"line-through":"none"}}>{t.title}</div>
                        <div style={S.tMeta}>
                          <span style={S.tCat}>{CAT_ICON[t.category]} {t.category}</span>
                          {t.due&&<span style={{...S.tDue,color:od?"#c0392b":dl<=2?"#e67e22":"#a0916e"}}>{od?"⚠ Overdue":dl===0?"Due today":fmtDate(t.due)}</span>}
                          {t.tags.map(tag=><span key={tag} style={S.tag}>#{tag}</span>)}
                        </div>
                      </div>
                      <div style={S.tActs}>
                        <span style={{...S.chip,background:P_BG[t.priority],color:P_COLOR[t.priority]}}>{t.priority}</span>
                        <button style={S.actBtn} onClick={()=>openEdit(t)}>Edit</button>
                        <button style={{...S.actBtn,color:"#c0392b",borderColor:"#e8b4ae"}} onClick={()=>del(t.id)}>✕</button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* CALENDAR */}
          {view==="calendar"&&(
            <div>
              <div style={S.calHead}>
                <button style={S.calNav} onClick={()=>setCalMon(new Date(calMon.getFullYear(),calMon.getMonth()-1))}>‹</button>
                <span style={S.calTitle}>{calMon.toLocaleDateString("en-US",{month:"long",year:"numeric"})}</span>
                <button style={S.calNav} onClick={()=>setCalMon(new Date(calMon.getFullYear(),calMon.getMonth()+1))}>›</button>
              </div>
              <div style={S.calGrid}>
                {["Sun","Mon","Tue","Wed","Thu","Fri","Sat"].map(d=><div key={d} style={S.calDH}>{d}</div>)}
                {(()=>{
                  const today=new Date(); const cells=[];
                  for(let i=0;i<calInfo.first;i++) cells.push(<div key={`x${i}`}/>);
                  for(let d=1;d<=calInfo.days;d++){
                    const dt=tasksOn(d);
                    const isT=today.getDate()===d&&today.getMonth()===calInfo.m&&today.getFullYear()===calInfo.y;
                    cells.push(
                      <div key={d} style={{...S.calCell,background:isT?"#fef5ec":"#fdf8f2",border:isT?`1.5px solid ${BASE.warm}`:`1px solid ${BASE.border}`}}>
                        <span style={{...S.calNum,color:isT?BASE.warm:BASE.inkMid,fontWeight:isT?700:400}}>{d}</span>
                        {dt.slice(0,2).map(t=><div key={t.id} style={{...S.calTask,background:P_BG[t.priority],color:P_COLOR[t.priority],borderLeft:`2px solid ${P_COLOR[t.priority]}`}}>{t.title.length>13?t.title.slice(0,13)+"…":t.title}</div>)}
                        {dt.length>2&&<div style={S.calMore}>+{dt.length-2}</div>}
                      </div>
                    );
                  }
                  return cells;
                })()}
              </div>
            </div>
          )}

          {/* AI */}
          {view==="ai"&&(
            <div style={S.aiWrap}>
              <div style={{...S.card,animationDelay:"0s"}} className="fu">
                <div style={S.aiTop}>
                  <div style={S.aiOrb}>✦</div>
                  <div>
                    <div style={S.aiTitle}>AI Productivity Advisor</div>
                    <div style={S.aiSub}>Powered by Claude · Real-time task intelligence</div>
                  </div>
                </div>
                <div style={S.aiMetaGrid}>
                  {[{l:"Pending",v:tasks.filter(t=>!t.done).length,c:"#2c3e50"},{l:"Overdue",v:stats.over,c:"#c0392b"},{l:"Critical",v:stats.crit,c:"#e67e22"},{l:"Done rate",v:`${stats.pct}%`,c:"#27ae60"}].map(s=>(
                    <div key={s.l} style={S.aiMeta}>
                      <span style={{...S.aiMetaV,color:s.c}}>{s.v}</span>
                      <span style={S.aiMetaL}>{s.l}</span>
                    </div>
                  ))}
                </div>
                <button style={S.analyzeBtn} onClick={callAI} disabled={aiLoad}>{aiLoad?"Analyzing…":"✦ Analyze my tasks"}</button>
                {aiLoad&&<div style={S.loadBar}><div style={S.loadFill}/></div>}
                {aiRes&&!aiLoad&&(
                  <div style={S.aiResult} className="fu">
                    <div style={S.aiResLabel}>Analysis Complete</div>
                    <div style={S.aiResText}>{aiRes}</div>
                  </div>
                )}
              </div>
              <div style={{...S.card,animationDelay:".1s"}} className="fu">
                <div style={S.cardHead}><span style={S.cardIcon}>◎</span><span style={S.cardTitle}>Quick Insights</span></div>
                {AI_TIPS.map((tip,i)=>(
                  <div key={i} style={S.insightRow}>
                    <span style={S.insightNum}>{String(i+1).padStart(2,"0")}</span>
                    <span style={S.insightText}>{tip}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>
      </main>
    </div>
  );
}

function styles(B){
  return {
    root:{display:"flex",minHeight:"100vh",background:B.bg,fontFamily:B.fontBody,color:B.ink},
    toast:{position:"fixed",top:20,right:20,padding:"10px 20px",borderRadius:6,color:"#fff",fontSize:13,fontWeight:500,zIndex:1000,boxShadow:"0 4px 20px #0002"},
    overlay:{position:"fixed",inset:0,background:"#2c201088",backdropFilter:"blur(6px)",display:"flex",alignItems:"center",justifyContent:"center",zIndex:100},
    modal:{background:B.paper,border:`1px solid ${B.border}`,borderRadius:16,padding:28,width:440,display:"flex",flexDirection:"column",gap:12,boxShadow:"0 24px 80px #2c201022"},
    mHead:{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:4},
    mTitle:{fontFamily:B.fontDisplay,fontSize:20,color:B.ink},
    xBtn:{background:"none",border:"none",fontSize:22,color:B.inkLight,cursor:"pointer"},
    inp:{background:"#f5ede0",border:`1px solid ${B.border}`,borderRadius:8,padding:"10px 14px",color:B.ink,fontFamily:B.fontBody,fontSize:13,outline:"none",width:"100%"},
    sel:{flex:1,background:"#f5ede0",border:`1px solid ${B.border}`,borderRadius:8,padding:"10px 12px",color:B.inkMid,fontFamily:B.fontBody,fontSize:13,cursor:"pointer",outline:"none"},
    saveBtn:{background:B.accent,border:"none",borderRadius:8,padding:"12px",color:"#fff",fontFamily:B.fontBody,fontSize:13,fontWeight:600,cursor:"pointer",marginTop:4},
    sidebar:{width:230,background:B.paper,borderRight:`1px solid ${B.border}`,display:"flex",flexDirection:"column",padding:"28px 0",flexShrink:0},
    brand:{display:"flex",alignItems:"center",gap:12,padding:"0 22px 24px",borderBottom:`1px solid ${B.border}`,marginBottom:16},
    brandMark:{width:38,height:38,borderRadius:10,background:B.accent,color:"#fff",fontFamily:B.fontDisplay,fontSize:22,fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"},
    brandName:{fontFamily:B.fontDisplay,fontSize:17,color:B.ink,fontWeight:700},
    brandSub:{fontSize:10,color:B.inkLight,letterSpacing:"0.06em",marginTop:1},
    nav:{display:"flex",flexDirection:"column",gap:2,padding:"0 12px"},
    navBtn:{display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderRadius:8,border:"none",background:"transparent",color:B.inkMid,cursor:"pointer",fontSize:13,fontFamily:B.fontBody,letterSpacing:"0.02em",textAlign:"left"},
    navOn:{background:"#f9ebe7",color:B.accent},
    navIco:{fontSize:14,width:18,textAlign:"center",color:B.inkLight},
    navLbl:{flex:1},
    aiBadge:{background:"#fef3e2",color:B.warm,fontSize:9,fontWeight:700,padding:"2px 6px",borderRadius:4,letterSpacing:"0.08em"},
    spBox:{margin:"auto 22px 20px",padding:16,background:"#f5ede0",borderRadius:10,border:`1px solid ${B.border}`},
    spTop:{display:"flex",justifyContent:"space-between",alignItems:"baseline",marginBottom:8},
    spTitle:{fontSize:11,fontWeight:600,color:B.inkMid,letterSpacing:"0.06em"},
    spPct:{fontFamily:B.fontDisplay,fontSize:18,color:B.accent,fontWeight:700},
    spTrack:{height:5,background:B.border,borderRadius:3,overflow:"hidden",marginBottom:8},
    spFill:{height:"100%",background:`linear-gradient(90deg,${B.accent},${B.warm})`,borderRadius:3,transition:"width .5s"},
    spBottom:{display:"flex",justifyContent:"space-between",fontSize:10,color:B.inkLight},
    addBtn:{margin:"0 22px",background:B.accent,border:"none",borderRadius:8,padding:"11px",color:"#fff",fontFamily:B.fontBody,fontSize:13,fontWeight:600,cursor:"pointer"},
    main:{flex:1,display:"flex",flexDirection:"column",minWidth:0,overflow:"hidden"},
    topbar:{display:"flex",alignItems:"flex-start",justifyContent:"space-between",padding:"28px 32px 20px",borderBottom:`1px solid ${B.border}`,background:B.paper,flexWrap:"wrap",gap:12},
    pageTitle:{fontFamily:B.fontDisplay,fontSize:28,color:B.ink,fontWeight:700,lineHeight:1},
    pageSub:{fontSize:12,color:B.inkLight,marginTop:5,letterSpacing:"0.04em"},
    filters:{display:"flex",gap:8,flexWrap:"wrap"},
    search:{background:"#f5ede0",border:`1px solid ${B.border}`,borderRadius:8,padding:"8px 12px",color:B.ink,fontFamily:B.fontBody,fontSize:12,outline:"none",minWidth:160},
    fsel:{background:"#f5ede0",border:`1px solid ${B.border}`,borderRadius:8,padding:"8px 10px",color:B.inkMid,fontFamily:B.fontBody,fontSize:12,cursor:"pointer",outline:"none"},
    body:{flex:1,overflowY:"auto",padding:"24px 32px"},
    dashGrid:{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:16},
    numCard:{background:B.paper,border:`1px solid ${B.border}`,borderRadius:14,padding:"22px 20px",position:"relative",overflow:"hidden",boxShadow:"0 2px 12px #2c201008"},
    numStripe:{position:"absolute",top:0,left:0,right:0,height:3,borderRadius:"14px 14px 0 0"},
    numVal:{fontFamily:B.fontDisplay,fontSize:48,fontWeight:700,lineHeight:1,marginTop:12},
    numLabel:{fontSize:11,color:B.inkMid,fontWeight:500,marginTop:6,letterSpacing:"0.06em"},
    card:{background:B.paper,border:`1px solid ${B.border}`,borderRadius:14,padding:"20px 22px",boxShadow:"0 2px 12px #2c201008"},
    cardHead:{display:"flex",alignItems:"center",gap:8,marginBottom:16},
    cardIcon:{fontSize:14,color:B.accent},
    cardTitle:{fontFamily:B.fontDisplay,fontSize:15,fontWeight:600,flex:1,color:B.ink},
    quote:{fontFamily:B.fontDisplay,fontSize:15,color:B.inkMid,lineHeight:1.7,fontStyle:"italic",padding:"12px 16px",background:"#f5ede0",borderRadius:8,borderLeft:`3px solid ${B.accent}`,marginBottom:14},
    linkBtn:{background:"none",border:"none",color:B.accent,cursor:"pointer",fontFamily:B.fontBody,fontSize:12,fontWeight:600,padding:0},
    rotBtn:{background:"#f5ede0",border:`1px solid ${B.border}`,borderRadius:6,padding:"4px 10px",color:B.inkMid,cursor:"pointer",fontFamily:B.fontBody,fontSize:11},
    catRow:{display:"flex",alignItems:"center",gap:8,marginBottom:10},
    catDot:{width:8,height:8,borderRadius:"50%",flexShrink:0},
    catName:{fontSize:12,color:B.inkMid,width:72},
    catTrack:{flex:1,height:5,background:B.border,borderRadius:3,overflow:"hidden"},
    catFill:{height:"100%",borderRadius:3,transition:"width .5s"},
    catPct:{fontSize:11,color:B.inkLight,width:32,textAlign:"right"},
    recentRow:{display:"flex",alignItems:"center",gap:12,padding:"10px 0",borderBottom:`1px solid ${B.border}`},
    recentTitle:{flex:1,fontSize:13,color:B.ink},
    recentCat:{fontSize:11,color:B.inkLight},
    chk:{background:"none",border:"none",cursor:"pointer",padding:0,lineHeight:1,flexShrink:0},
    chip:{fontSize:10,fontWeight:600,padding:"3px 8px",borderRadius:4,letterSpacing:"0.05em"},
    taskCount:{fontSize:11,color:B.inkLight,marginBottom:12,letterSpacing:"0.06em",fontWeight:600},
    empty:{textAlign:"center",color:B.inkLight,padding:48,fontSize:13},
    tCard:{background:B.paper,border:`1px solid ${B.border}`,borderRadius:12,padding:"14px 16px",display:"flex",alignItems:"center",gap:12,boxShadow:"0 1px 6px #2c201006",position:"relative",overflow:"hidden"},
    tStripe:{position:"absolute",left:0,top:0,bottom:0,width:3,borderRadius:"12px 0 0 12px"},
    tBody:{flex:1,minWidth:0,paddingLeft:4},
    tTitle:{fontSize:13,color:B.ink,marginBottom:4},
    tMeta:{display:"flex",gap:10,flexWrap:"wrap",alignItems:"center"},
    tCat:{fontSize:11,color:B.inkLight},
    tDue:{fontSize:11},
    tag:{fontSize:10,color:"#8e44ad",background:"#f5eeff",padding:"2px 6px",borderRadius:4},
    tActs:{display:"flex",alignItems:"center",gap:8,flexShrink:0},
    actBtn:{background:"none",border:`1px solid ${B.border}`,borderRadius:6,color:B.inkMid,cursor:"pointer",padding:"5px 10px",fontSize:11,fontFamily:B.fontBody,fontWeight:500},
    calHead:{display:"flex",alignItems:"center",justifyContent:"center",gap:20,marginBottom:20},
    calNav:{background:"none",border:`1px solid ${B.border}`,borderRadius:8,color:B.ink,fontSize:18,padding:"4px 16px",cursor:"pointer",fontFamily:B.fontBody},
    calTitle:{fontFamily:B.fontDisplay,fontSize:20,fontWeight:700,minWidth:220,textAlign:"center"},
    calGrid:{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:6},
    calDH:{textAlign:"center",fontSize:11,fontWeight:600,color:B.inkLight,padding:"8px 0",letterSpacing:"0.06em"},
    calCell:{minHeight:88,borderRadius:10,padding:"8px 8px 6px",display:"flex",flexDirection:"column",gap:3,transition:"background .15s"},
    calNum:{fontSize:12,marginBottom:2},
    calTask:{fontSize:9,padding:"2px 5px",borderRadius:3,letterSpacing:"0.02em",whiteSpace:"nowrap",overflow:"hidden"},
    calMore:{fontSize:9,color:B.inkLight,marginTop:1},
    aiWrap:{display:"grid",gridTemplateColumns:"1fr 320px",gap:20,alignItems:"start"},
    aiTop:{display:"flex",alignItems:"center",gap:16,marginBottom:22},
    aiOrb:{width:52,height:52,borderRadius:12,background:"#fef3e2",border:`1.5px solid ${B.warm}`,color:B.warm,fontSize:22,display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0},
    aiTitle:{fontFamily:B.fontDisplay,fontSize:20,fontWeight:700,color:B.ink},
    aiSub:{fontSize:12,color:B.inkLight,marginTop:4},
    aiMetaGrid:{display:"grid",gridTemplateColumns:"repeat(4,1fr)",gap:12,marginBottom:22,padding:16,background:"#f5ede0",borderRadius:10,border:`1px solid ${B.border}`},
    aiMeta:{display:"flex",flexDirection:"column",alignItems:"center",gap:4},
    aiMetaV:{fontFamily:B.fontDisplay,fontSize:26,fontWeight:700},
    aiMetaL:{fontSize:10,color:B.inkLight,letterSpacing:"0.06em"},
    analyzeBtn:{width:"100%",padding:"13px",background:B.accent,border:"none",borderRadius:10,color:"#fff",fontFamily:B.fontBody,fontSize:13,fontWeight:600,cursor:"pointer",letterSpacing:"0.04em",marginBottom:16},
    loadBar:{height:3,background:B.border,borderRadius:2,overflow:"hidden",marginBottom:16},
    loadFill:{height:"100%",width:"40%",background:`linear-gradient(90deg,${B.accent},${B.warm})`,borderRadius:2},
    aiResult:{background:"#f0f9f4",border:"1px solid #a8d5b5",borderRadius:10,padding:18},
    aiResLabel:{fontSize:10,fontWeight:700,color:"#27ae60",letterSpacing:"0.1em",marginBottom:10},
    aiResText:{fontSize:13,lineHeight:1.8,color:B.ink,whiteSpace:"pre-wrap"},
    insightRow:{display:"flex",gap:12,padding:"12px 0",borderBottom:`1px solid ${B.border}`,alignItems:"flex-start"},
    insightNum:{fontFamily:B.fontDisplay,fontSize:13,color:B.accent,fontWeight:700,flexShrink:0,marginTop:1},
    insightText:{fontSize:12,color:B.inkMid,lineHeight:1.65},
  };
}
