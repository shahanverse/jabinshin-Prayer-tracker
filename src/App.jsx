import { useState, useEffect, useRef } from "react";
import { supabase } from "./supabase.js";

// ─── Constants ────────────────────────────────────────────────────────────────
const PRAYERS = ["Fajr", "Dhuhr", "Asr", "Maghrib", "Isha"];
const PEOPLE  = { shin: "Shin", jabin: "Jabin" };

const PRAYER_ICONS = { Fajr:"🌙", Dhuhr:"☀️", Asr:"🌤️", Maghrib:"🌅", Isha:"🌃" };
const PRAYER_DESC  = { Fajr:"Dawn", Dhuhr:"Noon", Asr:"Afternoon", Maghrib:"Sunset", Isha:"Night" };

const COMMON_CITIES = [
  {name:"Mecca",country:"SA"},{name:"Medina",country:"SA"},{name:"Cairo",country:"EG"},
  {name:"Istanbul",country:"TR"},{name:"Jakarta",country:"ID"},{name:"Karachi",country:"PK"},
  {name:"Lahore",country:"PK"},{name:"Islamabad",country:"PK"},{name:"Dhaka",country:"BD"},
  {name:"Kuala Lumpur",country:"MY"},{name:"Dubai",country:"AE"},{name:"Abu Dhabi",country:"AE"},
  {name:"Riyadh",country:"SA"},{name:"Tehran",country:"IR"},{name:"Baghdad",country:"IQ"},
  {name:"Doha",country:"QA"},{name:"Kuwait City",country:"KW"},{name:"Muscat",country:"OM"},
  {name:"Casablanca",country:"MA"},{name:"London",country:"GB"},{name:"Paris",country:"FR"},
  {name:"Toronto",country:"CA"},{name:"New York",country:"US"},{name:"Los Angeles",country:"US"},
  {name:"Sydney",country:"AU"},{name:"Mumbai",country:"IN"},{name:"Delhi",country:"IN"},
  {name:"Coimbatore",country:"IN"},{name:"Chennai",country:"IN"},{name:"Bangalore",country:"IN"},
  {name:"Hyderabad",country:"IN"},{name:"Kolkata",country:"IN"},{name:"Kozhikode",country:"IN"},
  {name:"Colombo",country:"LK"},{name:"Kabul",country:"AF"},{name:"Nairobi",country:"KE"},
  {name:"Lagos",country:"NG"},{name:"Khartoum",country:"SD"},
];

const METHODS = [
  {id:1,label:"University of Islamic Sciences, Karachi"},
  {id:2,label:"ISNA (North America)"},
  {id:3,label:"MWL (Muslim World League)"},
  {id:4,label:"Umm al-Qura (Mecca)"},
  {id:5,label:"Egyptian Authority"},
  {id:8,label:"Gulf Region"},
];

const todayStr = () => new Date().toISOString().split("T")[0];
const monthName = (y,m) => new Date(y,m,1).toLocaleString("default",{month:"long"});
const emptyChecks = () => Object.fromEntries(PRAYERS.map(p=>[p,false]));

// ─── Helpers ──────────────────────────────────────────────────────────────────
function getMonthDays(year,month){
  const days=[]; const d=new Date(year,month,1);
  while(d.getMonth()===month){days.push(d.toISOString().split("T")[0]);d.setDate(d.getDate()+1);}
  return days;
}

// ─── Prayer Times Tab ─────────────────────────────────────────────────────────
function PrayerTimesTab(){
  const stored = ()=>{ try{return JSON.parse(localStorage.getItem("pt_city")||"null")||{name:"Coimbatore",country:"IN"};}catch{return{name:"Coimbatore",country:"IN"};} };
  const [city,setCity]=useState(stored);
  const [search,setSearch]=useState("");
  const [suggestions,setSuggestions]=useState([]);
  const [times,setTimes]=useState(null);
  const [loading,setLoading]=useState(false);
  const [error,setError]=useState("");
  const [locating,setLocating]=useState(false);
  const [method,setMethod]=useState(4);
  const debRef=useRef(null);
  const now=new Date();

  useEffect(()=>{fetchTimes();},[city,method]);

  async function fetchTimes(){
    setLoading(true);setError("");
    try{
      const d=now;
      const ds=`${String(d.getDate()).padStart(2,"0")}-${String(d.getMonth()+1).padStart(2,"0")}-${d.getFullYear()}`;
      const url=city.lat&&city.lng
        ?`https://api.aladhan.com/v1/timings/${ds}?latitude=${city.lat}&longitude=${city.lng}&method=${method}`
        :`https://api.aladhan.com/v1/timingsByCity/${ds}?city=${encodeURIComponent(city.name)}&country=${encodeURIComponent(city.country||"")}&method=${method}`;
      const res=await fetch(url);const data=await res.json();
      if(data.code===200){setTimes(data.data.timings);}
      else{setError("Couldn't fetch prayer times. Try a different city.");}
    }catch{setError("Network error fetching prayer times.");}
    setLoading(false);
  }

  function handleSearch(e){
    const q=e.target.value;setSearch(q);
    clearTimeout(debRef.current);
    debRef.current=setTimeout(()=>{
      if(q.length<2){setSuggestions([]);return;}
      setSuggestions(COMMON_CITIES.filter(c=>c.name.toLowerCase().includes(q.toLowerCase())).slice(0,6));
    },200);
  }

  function selectCity(c){setCity(c);setSearch("");setSuggestions([]);localStorage.setItem("pt_city",JSON.stringify(c));}

  function useGPS(){
    if(!navigator.geolocation){setError("Geolocation not supported.");return;}
    setLocating(true);
    navigator.geolocation.getCurrentPosition(async pos=>{
      try{
        const{latitude:lat,longitude:lng}=pos.coords;
        const d=now;const ds=`${String(d.getDate()).padStart(2,"0")}-${String(d.getMonth()+1).padStart(2,"0")}-${d.getFullYear()}`;
        const res=await fetch(`https://api.aladhan.com/v1/timings/${ds}?latitude=${lat}&longitude=${lng}&method=${method}`);
        const data=await res.json();
        if(data.code===200){
          const tz=data.data.meta.timezone||"";
          const locName=tz.split("/").pop()?.replace(/_/g," ")||"My Location";
          const nc={name:locName,country:"",lat,lng};
          setCity(nc);setTimes(data.data.timings);localStorage.setItem("pt_city",JSON.stringify(nc));
        }
      }catch{setError("Couldn't get location data.");}
      setLocating(false);
    },()=>{setError("Location permission denied.");setLocating(false);});
  }

  const fmt=t=>{if(!t)return"--:--";const[h,m]=t.split(":").map(Number);const ap=h>=12?"PM":"AM";return`${h%12||12}:${String(m).padStart(2,"0")} ${ap}`;};
  const isPassed=t=>{if(!t)return false;const nm=now.getHours()*60+now.getMinutes();const[h,m]=t.split(":").map(Number);return(h*60+m)<nm;};
  const nextPrayer=()=>{
    if(!times)return null;
    const nm=now.getHours()*60+now.getMinutes();
    for(const p of PRAYERS){const[h,m]=times[p].split(":").map(Number);const pm=h*60+m;if(pm>nm)return{name:p,time:times[p],minsLeft:pm-nm};}
    return{name:"Fajr",time:times?.Fajr,minsLeft:null};
  };
  const np=nextPrayer();

  return(
    <div className="times-tab">
      <div className="loc-bar">
        <div className="loc-search-wrap">
          <input className="loc-input" placeholder="Search city…" value={search} onChange={handleSearch} onBlur={()=>setTimeout(()=>setSuggestions([]),200)}/>
          {suggestions.length>0&&<div className="suggestions">{suggestions.map((s,i)=><button key={i} className="suggestion-item" onMouseDown={()=>selectCity(s)}>{s.name}, {s.country}</button>)}</div>}
        </div>
        <button className="gps-btn" onClick={useGPS}>{locating?"⏳":"📍"}</button>
      </div>
      <div className="loc-current">Showing: <strong>{city.name}{city.country?`, ${city.country}`:""}</strong></div>
      <div className="method-wrap">
        <label className="method-label">Calc. method:</label>
        <select className="method-select" value={method} onChange={e=>setMethod(Number(e.target.value))}>
          {METHODS.map(m=><option key={m.id} value={m.id}>{m.label}</option>)}
        </select>
      </div>
      {loading&&<div className="times-loading">⏳ Fetching prayer times…</div>}
      {error&&<div className="times-error">⚠️ {error}</div>}
      {np&&times&&!loading&&(
        <div className="next-banner">
          <div className="next-label">Next Prayer</div>
          <div className="next-name">{PRAYER_ICONS[np.name]} {np.name}</div>
          <div className="next-time">{fmt(np.time)}</div>
          {np.minsLeft&&<div className="next-left">in {Math.floor(np.minsLeft/60)>0?`${Math.floor(np.minsLeft/60)}h `:""}{np.minsLeft%60}m</div>}
        </div>
      )}
      {times&&!loading&&(
        <>
          <div className="times-grid">
            {PRAYERS.map(p=>{
              const passed=isPassed(times[p]);const isNext=np?.name===p;
              return(
                <div key={p} className={`time-card ${passed?"passed":""} ${isNext?"is-next":""}`}>
                  <div className="tc-icon">{PRAYER_ICONS[p]}</div>
                  <div className="tc-info"><div className="tc-name">{p}</div><div className="tc-desc">{PRAYER_DESC[p]}</div></div>
                  <div className="tc-time">{fmt(times[p])}</div>
                  {passed&&!isNext&&<div className="tc-passed-dot"/>}
                  {isNext&&<div className="tc-next-tag">Next</div>}
                </div>
              );
            })}
          </div>
          <div className="extra-times">
            {[["🌄 Sunrise",times.Sunrise],["🌇 Sunset",times.Sunset],["🌙 Midnight",times.Midnight]].map(([label,t])=>(
              <div key={label} className="extra-item"><span className="extra-label">{label}</span><span className="extra-val">{fmt(t)}</span></div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

// ─── Prayer Card ──────────────────────────────────────────────────────────────
function PrayerCard({person,checks,onToggle,color,syncing}){
  const done=Object.values(checks).filter(Boolean).length;
  const pct=Math.round((done/PRAYERS.length)*100);
  const name=PEOPLE[person];
  return(
    <div className={`prayer-card ${color}`}>
      <div className="card-header">
        <div className="person-name">{name}</div>
        <div style={{display:"flex",gap:8,alignItems:"center"}}>
          {syncing&&<div className="sync-dot" title="Syncing…"/>}
          <div className="progress-badge"><span className="prog-num">{done}</span><span className="prog-sep">/</span><span className="prog-total">{PRAYERS.length}</span></div>
        </div>
      </div>
      <div className="arc-wrap">
        <svg viewBox="0 0 120 70" className="arc-svg">
          <path d="M10,70 A60,60 0 0,1 110,70" fill="none" stroke="rgba(255,255,255,0.12)" strokeWidth="8" strokeLinecap="round"/>
          <path d="M10,70 A60,60 0 0,1 110,70" fill="none" stroke="rgba(255,255,255,0.85)" strokeWidth="8" strokeLinecap="round" strokeDasharray={`${(pct/100)*157} 157`} className="arc-fill"/>
        </svg>
        <div className="arc-label">{pct}%</div>
      </div>
      <div className="prayers-list">
        {PRAYERS.map(p=>(
          <button key={p} className={`prayer-btn ${checks[p]?"checked":""}`} onClick={()=>onToggle(p)}>
            <span className="check-icon">{checks[p]?"✓":""}</span>
            <span className="prayer-label">{PRAYER_ICONS[p]} {p}</span>
            <span className="prayer-time">{PRAYER_DESC[p]}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Month Dashboard ──────────────────────────────────────────────────────────
function MonthDashboard({person,history,color}){
  const today=new Date();
  const[viewY,setViewY]=useState(today.getFullYear());
  const[viewM,setViewM]=useState(today.getMonth());
  const days=getMonthDays(viewY,viewM);
  const todayKey=todayStr();
  const prevMonth=()=>{if(viewM===0){setViewY(y=>y-1);setViewM(11);}else setViewM(m=>m-1);};
  const nextMonth=()=>{if(viewM===11){setViewY(y=>y+1);setViewM(0);}else setViewM(m=>m+1);};
  let doneCount=0;
  days.forEach(d=>{const rec=history[d];if(rec)doneCount+=Object.values(rec).filter(Boolean).length;});
  const monthPct=Math.round((doneCount/(days.length*PRAYERS.length))*100)||0;
  return(
    <div className={`month-dash ${color}`}>
      <div className="dash-header">
        <div className="dash-name">{PEOPLE[person]}'s Month</div>
        <div className="month-nav">
          <button className="nav-btn" onClick={prevMonth}>‹</button>
          <span className="month-label">{monthName(viewY,viewM)} {viewY}</span>
          <button className="nav-btn" onClick={nextMonth}>›</button>
        </div>
        <div className="month-score">{monthPct}% complete</div>
      </div>
      <div className="calendar-grid">
        {days.map(d=>{
          const rec=history[d];const isToday=d===todayKey;const isFuture=d>todayKey;
          const done=rec?Object.values(rec).filter(Boolean).length:0;
          return(
            <div key={d} className={`cal-day${isToday?" today":""}${isFuture?" future":""}`} title={`${d}: ${done}/${PRAYERS.length}`}>
              <div className="cal-date">{parseInt(d.split("-")[2])}</div>
              {!isFuture&&<div className="cal-dots">{PRAYERS.map(p=><div key={p} className={`dot ${rec&&rec[p]?"done":"miss"}`}/>)}</div>}
            </div>
          );
        })}
      </div>
      <div className="dash-legend"><span><span className="dot done inline"/> Prayed</span><span><span className="dot miss inline"/> Missed</span></div>
    </div>
  );
}

// ─── Main App ─────────────────────────────────────────────────────────────────
export default function App(){
  // Today's checks for both people
  const[checksA,setChecksA]=useState(emptyChecks());
  const[checksB,setChecksB]=useState(emptyChecks());
  // Full history keyed by date → {Fajr,Dhuhr,...}
  const[histA,setHistA]=useState({});
  const[histB,setHistB]=useState({});
  const[tab,setTab]=useState("tracker");
  const[loading,setLoading]=useState(true);
  const[syncingA,setSyncingA]=useState(false);
  const[syncingB,setSyncingB]=useState(false);
  const[dbOk,setDbOk]=useState(true);

  const today=todayStr();

  // ── Load initial data from Supabase ────────────────────────────────────────
  useEffect(()=>{
    async function init(){
      try{
        const{data,error}=await supabase
          .from("prayers")
          .select("person, date, checks")
          .order("date",{ascending:true});

        if(error) throw error;

        const hA={},hB={};
        data.forEach(row=>{
          if(row.person==="shin") hA[row.date]=row.checks;
          if(row.person==="jabin") hB[row.date]=row.checks;
        });
        setHistA(hA);setHistB(hB);
        if(hA[today]) setChecksA(hA[today]);
        if(hB[today]) setChecksB(hB[today]);
      }catch(e){
        console.error("Supabase load error:",e);
        setDbOk(false);
      }
      setLoading(false);
    }
    init();
  },[]);

  // ── Real-time subscription ──────────────────────────────────────────────────
  useEffect(()=>{
    const channel=supabase
      .channel("prayers-realtime")
      .on("postgres_changes",{event:"*",schema:"public",table:"prayers"},payload=>{
        const row=payload.new;
        if(!row||!row.person||!row.date) return;
        if(row.person==="shin"){
          setHistA(h=>({...h,[row.date]:row.checks}));
          if(row.date===today) setChecksA(row.checks);
        }
        if(row.person==="jabin"){
          setHistB(h=>({...h,[row.date]:row.checks}));
          if(row.date===today) setChecksB(row.checks);
        }
      })
      .subscribe();
    return()=>supabase.removeChannel(channel);
  },[today]);

  // ── Save a toggle to Supabase ───────────────────────────────────────────────
  async function toggle(person,prayer){
    const isA=person==="shin";
    const currentChecks=isA?checksA:checksB;
    const next={...currentChecks,[prayer]:!currentChecks[prayer]};

    // Optimistic UI update
    if(isA){setChecksA(next);setSyncingA(true);}
    else{setChecksB(next);setSyncingB(true);}

    try{
      await supabase.from("prayers").upsert(
        {person,date:today,checks:next},
        {onConflict:"person,date"}
      );
      if(isA) setHistA(h=>({...h,[today]:next}));
      else setHistB(h=>({...h,[today]:next}));
    }catch(e){
      console.error("Save error:",e);
      // Revert on failure
      if(isA) setChecksA(currentChecks);
      else setChecksB(currentChecks);
    }
    if(isA) setSyncingA(false);
    else setSyncingB(false);
  }

  const liveHistA={...histA,[today]:checksA};
  const liveHistB={...histB,[today]:checksB};

  const dateLabel=new Date().toLocaleDateString("en-US",{weekday:"long",year:"numeric",month:"long",day:"numeric"});

  if(loading) return(
    <div style={{minHeight:"100vh",display:"flex",alignItems:"center",justifyContent:"center",background:"#0d1117",color:"#a89060",fontFamily:"sans-serif",fontSize:"1.1rem"}}>
      🌙 Loading…
    </div>
  );

  return(
    <>
      <style>{CSS}</style>
      <div className="app">
        <div className="hero">
          <div className="hero-arabic">بِسْمِ اللهِ الرَّحْمٰنِ الرَّحِيْمِ</div>
          <div className="hero-title">Our Daily Prayers</div>
          <div className="hero-date">{dateLabel}</div>
          {!dbOk&&<div className="db-warn">⚠️ Could not connect to database. Check your Supabase keys in .env.local</div>}
        </div>

        <div className="tab-nav">
          {["tracker","times","dashboard"].map(t=>(
            <button key={t} className={`tab-btn${tab===t?" active":""}`} onClick={()=>setTab(t)}>
              {t==="tracker"?"Today":t==="times"?"Prayer Times":"Monthly"}
            </button>
          ))}
        </div>

        {tab==="tracker"&&(
          <div className="cards-row">
            <PrayerCard person="shin"  checks={checksA} onToggle={p=>toggle("shin",p)}  color="green" syncing={syncingA}/>
            <PrayerCard person="jabin" checks={checksB} onToggle={p=>toggle("jabin",p)} color="rose"  syncing={syncingB}/>
          </div>
        )}

        {tab==="times"&&<PrayerTimesTab/>}

        {tab==="dashboard"&&(
          <div className="dash-section">
            <MonthDashboard person="shin"  history={liveHistA} color="green"/>
            <MonthDashboard person="jabin" history={liveHistB} color="rose"/>
          </div>
        )}
      </div>
    </>
  );
}

// ─── Styles ───────────────────────────────────────────────────────────────────
const CSS=`
@import url('https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=DM+Sans:wght@300;400;500;600&display=swap');
*,*::before,*::after{box-sizing:border-box;margin:0;padding:0;}
body{background:#0d1117;min-height:100vh;font-family:'DM Sans',sans-serif;color:#e8e3d9;}
.app{max-width:900px;margin:0 auto;padding:24px 16px 60px;}

.hero{text-align:center;padding:40px 0 32px;}
.hero-title{font-family:'Amiri',serif;font-size:2.6rem;color:#e8d5a3;letter-spacing:.02em;line-height:1.1;}
.hero-arabic{font-family:'Amiri',serif;font-size:1.4rem;color:#a89060;margin-top:4px;direction:rtl;}
.hero-date{font-size:.85rem;color:#6b6357;margin-top:12px;letter-spacing:.08em;text-transform:uppercase;}
.db-warn{margin-top:14px;background:rgba(197,119,149,.1);border:1px solid rgba(197,119,149,.3);border-radius:10px;padding:10px 16px;font-size:.84rem;color:#e09ac0;}

.tab-nav{display:flex;gap:8px;justify-content:center;margin-bottom:32px;flex-wrap:wrap;}
.tab-btn{background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.1);color:#8a8070;font-family:'DM Sans',sans-serif;font-size:.85rem;font-weight:500;letter-spacing:.07em;text-transform:uppercase;padding:9px 24px;border-radius:100px;cursor:pointer;transition:all .2s;}
.tab-btn:hover{color:#e8d5a3;border-color:rgba(232,213,163,.3);}
.tab-btn.active{background:rgba(232,213,163,.12);border-color:rgba(232,213,163,.4);color:#e8d5a3;}

.cards-row{display:grid;grid-template-columns:1fr 1fr;gap:16px;}
@media(max-width:600px){.cards-row{grid-template-columns:1fr;}.hero-title{font-size:1.9rem;}}

.prayer-card{border-radius:20px;padding:24px 20px 20px;position:relative;overflow:hidden;}
.prayer-card.green{background:linear-gradient(145deg,#1a2e1f 0%,#0f1d13 100%);border:1px solid rgba(134,197,119,.2);}
.prayer-card.rose{background:linear-gradient(145deg,#2d1a22 0%,#1d0f17 100%);border:1px solid rgba(197,119,149,.2);}
.card-header{display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:4px;}
.person-name{font-family:'Amiri',serif;font-size:1.5rem;color:#e8d5a3;}
.progress-badge{background:rgba(255,255,255,.07);border-radius:100px;padding:4px 12px;font-size:.9rem;font-weight:600;}
.prog-num{color:#e8d5a3;}.prog-sep{color:#6b6357;margin:0 2px;}.prog-total{color:#6b6357;}
.sync-dot{width:8px;height:8px;border-radius:50%;background:#86c577;animation:pulse 1s infinite;}
@keyframes pulse{0%,100%{opacity:1;}50%{opacity:.3;}}

.arc-wrap{position:relative;height:60px;margin:8px 0 16px;}
.arc-svg{width:100%;height:100%;}
.arc-fill{transition:stroke-dasharray .5s cubic-bezier(.4,0,.2,1);}
.arc-label{position:absolute;bottom:0;left:50%;transform:translateX(-50%);font-size:.8rem;font-weight:600;color:rgba(255,255,255,.5);letter-spacing:.05em;}

.prayers-list{display:flex;flex-direction:column;gap:7px;}
.prayer-btn{display:flex;align-items:center;gap:10px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:10px 14px;cursor:pointer;transition:all .18s;width:100%;color:#8a8070;font-family:'DM Sans',sans-serif;font-size:.9rem;}
.prayer-btn:hover{background:rgba(255,255,255,.08);color:#e8d5a3;}
.green .prayer-btn.checked{background:rgba(134,197,119,.14);border-color:rgba(134,197,119,.35);color:#a8e09a;}
.rose .prayer-btn.checked{background:rgba(197,119,149,.14);border-color:rgba(197,119,149,.35);color:#e09ac0;}
.check-icon{width:20px;height:20px;border-radius:6px;display:flex;align-items:center;justify-content:center;font-size:.75rem;font-weight:700;border:1.5px solid rgba(255,255,255,.15);flex-shrink:0;transition:all .15s;}
.green .prayer-btn.checked .check-icon{background:#86c577;border-color:#86c577;color:#0f1d13;}
.rose .prayer-btn.checked .check-icon{background:#c57795;border-color:#c57795;color:#1d0f17;}
.prayer-label{flex:1;text-align:left;font-weight:500;}
.prayer-time{font-size:.75rem;color:#4a4540;}
.prayer-btn.checked .prayer-time{color:inherit;opacity:.6;}

.times-tab{display:flex;flex-direction:column;gap:14px;}
.loc-bar{display:flex;gap:10px;align-items:center;}
.loc-search-wrap{position:relative;flex:1;}
.loc-input{width:100%;background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;padding:11px 16px;color:#e8e3d9;font-family:'DM Sans',sans-serif;font-size:.9rem;outline:none;transition:border .15s;}
.loc-input:focus{border-color:rgba(232,213,163,.4);background:rgba(255,255,255,.08);}
.loc-input::placeholder{color:#4a4540;}
.suggestions{position:absolute;top:calc(100% + 6px);left:0;right:0;background:#1a1f2b;border:1px solid rgba(255,255,255,.14);border-radius:12px;overflow:hidden;z-index:100;box-shadow:0 8px 32px rgba(0,0,0,.5);}
.suggestion-item{display:block;width:100%;text-align:left;background:none;border:none;color:#c8b890;font-family:'DM Sans',sans-serif;font-size:.88rem;padding:10px 16px;cursor:pointer;transition:background .12s;}
.suggestion-item:hover{background:rgba(255,255,255,.07);color:#e8d5a3;}
.gps-btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.12);border-radius:12px;width:46px;height:46px;font-size:1.2rem;cursor:pointer;transition:background .15s;flex-shrink:0;display:flex;align-items:center;justify-content:center;}
.gps-btn:hover{background:rgba(255,255,255,.14);}
.loc-current{font-size:.82rem;color:#6b6357;padding-left:2px;}
.loc-current strong{color:#a89060;font-weight:500;}
.method-wrap{display:flex;align-items:center;gap:10px;flex-wrap:wrap;}
.method-label{font-size:.8rem;color:#6b6357;white-space:nowrap;}
.method-select{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);border-radius:10px;color:#c8b890;font-family:'DM Sans',sans-serif;font-size:.82rem;padding:7px 10px;outline:none;cursor:pointer;flex:1;min-width:180px;}
.method-select option{background:#1a1f2b;}
.next-banner{background:linear-gradient(135deg,#1e2a1e 0%,#162016 100%);border:1px solid rgba(134,197,119,.28);border-radius:18px;padding:18px 22px;display:flex;align-items:center;gap:16px;flex-wrap:wrap;}
.next-label{font-size:.72rem;color:#6b6357;letter-spacing:.12em;text-transform:uppercase;width:100%;margin-bottom:-8px;}
.next-name{font-family:'Amiri',serif;font-size:1.6rem;color:#a8e09a;flex:1;}
.next-time{font-size:1.3rem;font-weight:600;color:#e8d5a3;letter-spacing:.02em;}
.next-left{font-size:.82rem;color:#86c577;background:rgba(134,197,119,.12);border-radius:100px;padding:4px 12px;border:1px solid rgba(134,197,119,.2);}
.times-grid{display:flex;flex-direction:column;gap:8px;}
.time-card{display:flex;align-items:center;gap:14px;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.07);border-radius:14px;padding:14px 18px;position:relative;transition:all .18s;}
.time-card.passed{opacity:.4;}
.time-card.is-next{background:rgba(232,213,163,.07);border-color:rgba(232,213,163,.28);opacity:1;}
.tc-icon{font-size:1.4rem;width:32px;text-align:center;flex-shrink:0;}
.tc-info{flex:1;}
.tc-name{font-weight:600;color:#e8d5a3;font-size:.95rem;}
.tc-desc{font-size:.74rem;color:#6b6357;margin-top:2px;}
.tc-time{font-size:1.05rem;font-weight:600;color:#c8b890;}
.tc-passed-dot{width:7px;height:7px;background:#86c577;border-radius:50%;position:absolute;top:10px;right:12px;opacity:.7;}
.tc-next-tag{position:absolute;top:8px;right:12px;font-size:.68rem;font-weight:700;letter-spacing:.1em;text-transform:uppercase;color:#e8d5a3;background:rgba(232,213,163,.14);border-radius:100px;padding:3px 10px;border:1px solid rgba(232,213,163,.2);}
.extra-times{display:flex;gap:8px;flex-wrap:wrap;}
.extra-item{flex:1;min-width:100px;background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.06);border-radius:12px;padding:12px 14px;}
.extra-label{font-size:.73rem;color:#6b6357;text-transform:uppercase;letter-spacing:.07em;display:block;margin-bottom:5px;}
.extra-val{font-size:.95rem;font-weight:600;color:#a89060;}
.times-loading{text-align:center;color:#6b6357;font-size:.9rem;padding:30px;}
.times-error{text-align:center;color:#e09ac0;font-size:.88rem;padding:14px 18px;background:rgba(197,119,149,.07);border-radius:12px;border:1px solid rgba(197,119,149,.18);}

.dash-section{display:flex;flex-direction:column;gap:20px;}
.month-dash{border-radius:20px;padding:24px;}
.month-dash.green{background:linear-gradient(145deg,#1a2e1f 0%,#0f1d13 100%);border:1px solid rgba(134,197,119,.2);}
.month-dash.rose{background:linear-gradient(145deg,#2d1a22 0%,#1d0f17 100%);border:1px solid rgba(197,119,149,.2);}
.dash-header{display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:20px;}
.dash-name{font-family:'Amiri',serif;font-size:1.3rem;color:#e8d5a3;}
.month-nav{display:flex;align-items:center;gap:12px;}
.nav-btn{background:rgba(255,255,255,.06);border:1px solid rgba(255,255,255,.1);color:#e8d5a3;width:30px;height:30px;border-radius:8px;cursor:pointer;font-size:1rem;display:flex;align-items:center;justify-content:center;transition:all .15s;}
.nav-btn:hover{background:rgba(255,255,255,.12);}
.month-label{font-size:.9rem;font-weight:500;color:#c8b890;min-width:130px;text-align:center;}
.month-score{font-size:.8rem;color:#6b6357;font-weight:500;}
.calendar-grid{display:grid;grid-template-columns:repeat(7,1fr);gap:5px;}
.cal-day{background:rgba(255,255,255,.03);border:1px solid rgba(255,255,255,.05);border-radius:8px;padding:5px 4px;min-height:52px;}
.cal-day.today{border-color:rgba(232,213,163,.35);background:rgba(232,213,163,.06);}
.cal-day.future{opacity:.3;}
.cal-date{font-size:.72rem;color:#6b6357;margin-bottom:4px;font-weight:500;}
.today .cal-date{color:#e8d5a3;}
.cal-dots{display:flex;flex-wrap:wrap;gap:2px;}
.dot{width:5px;height:5px;border-radius:50%;}
.green .dot.done{background:#86c577;}
.green .dot.miss{background:rgba(134,197,119,.15);}
.rose .dot.done{background:#c57795;}
.rose .dot.miss{background:rgba(197,119,149,.15);}
.dot.inline{display:inline-block;width:7px;height:7px;margin-right:5px;vertical-align:middle;}
.dash-legend{display:flex;gap:16px;margin-top:14px;font-size:.78rem;color:#6b6357;}
`;
