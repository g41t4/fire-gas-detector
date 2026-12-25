/* =========================================================
   SafePanel — dashboard application (app.js)
   Uses: config.js (window.SP_CONFIG), data/prediction.js
   (window.SPPredict), mock/demo.js (window.SPMock).
   ========================================================= */
'use strict';

/* ================= i18n ================= */
const I18N={
en:{
 sub:"IoT early fire-detection — electrical panel",settings:"Settings",help:"Help",
 connLive:"Live · Blynk cloud",connOff:"Offline — retrying…",connNoTok:"No token — open Settings",connMock:"Demo data (mock)",upd:"Updated",never:"waiting for data…",
 stN:"NORMAL",stA:"ALERT",stD:"DANGER",dsN:"All values within normal range.",dsA:"Abnormal drift detected — check the electrical panel.",dsD:"Fire conditions detected at the electrical panel!",dsW:"Waiting for the first readings…",
 ledG:"Green",ledO:"Orange",ledR:"Red",buzzer:"Buzzer",off:"OFF",on:"ON",
 ev1:"Leave the house immediately — do not stop to collect belongings.",
 ev2:"Do NOT touch the electrical panel or try to unplug anything.",
 ev3:"From outside, call the fire brigade (Protection Civile 15 / 112).",
 ev4:"Warn the neighbours and meet at the agreed safe point.",
 sTemp:"Temperature (DHT22)",sHum:"Humidity (DHT22)",sSmoke:"Smoke / gas (MQ-2)",sFlame:"Flame / light (KY-026 + LDR)",
 bOk:"Normal",bHigh:"Elevated",bCrit:"Critical",bFlame:"Flame detected",bDry:"Dry air",bLight:"Bright light",bWait:"Waiting",
 aiTitle:"AI fire-risk prediction",aiScore:"FIRE RISK SCORE",
 catLow:"LOW RISK",catElev:"ELEVATED",catHigh:"HIGH RISK",catCrit:"CRITICAL — FIRE LIKELY",
 fTemp:"High temperature",fRise:"Fast temperature rise",fSmoke:"Smoke level",fFlame:"Flame detected",fHum:"Dry air",pts:"pts",
 aiMsgWait:"Waiting for sensor data before computing the risk.",
 aiMsgLow:"No anomaly detected. Panel operating normally — the AI keeps watching for slow drift patterns.",
 aiMsgElev:"Slight drift detected around the panel. Keep an eye on it; nothing urgent yet.",
 aiMsgHigh:"Significant risk estimated: probable overheating or early smoke. Check the panel now and be ready to act.",
 aiMsgCrit:"PROBABLE FIRE BREAKAGE PREDICTED at the electrical panel. EVACUATE THE HOUSE IMMEDIATELY.",
 aiSrcEst:"On-device estimate — baseline logistic model (data/prediction.js), used when the trained model does not provide V5.",
 aiSrcModel:"Risk score received from the trained AI model (datastream V5).",
 smsLab:"SMS notification",smsIdle:"Idle — no risk",smsArmed:"Trigger armed (risk ≥ 80 %)",smsSent:"SENT — fire_alert",
 histTitle:"History — last 5 minutes",lTemp:"Temperature °C",lSmoke:"Smoke %",lRisk:"AI risk %",
 logTitle:"Events & alerts log",logEmpty:"No events yet.",
 statsTitle:"Statistics — last 24 h",statsMin:"min",statsAvg:"avg",statsMax:"max",statsEvents:"Events",
 statsEventsVal:"Alerts: {a} · Danger: {d} · Fire alerts: {f} · SMS sent: {s} · Availability: {av} %",
 statsDemo:"Demo data — mock/stats.json",
 foot:"SafePanel — educational IoT prototype (ENSIAS, Filière 2IA). Predictions are estimates, not guarantees; not a certified fire-safety system. Threshold alarm runs locally on the ESP32, independently of the AI and the cloud.",
 setTitle:"Live connection settings (Blynk IoT)",setToken:"Blynk device auth token",setRegion:"Server region",setPoll:"Poll interval (seconds, 2–60)",
 setSave:"Save & connect",setTest:"Test connection",setNoTok:"Enter the token first",
 setNote:"The dashboard reads virtual pins V0–V5 with the Blynk external API: /external/api/get/<pin>?token=… . V5 is optional — if the AI module (Person 2) pushes its risk score there, the dashboard shows it; otherwise the risk is estimated in the browser from V0–V4.",
 helpTitle:"SafePanel dashboard — how it works",
 hp1:"A single page fed by the Blynk cloud (live mode) or by the mock demo files in mock/ when no token is configured: it shows the current sensor states, the local alarm level from the ESP32 logic, and the AI fire-risk prediction with the emergency evacuation alert.",
 hPin:"Pin",hMean:"Meaning",hUnit:"Unit / values",hV0:"Temperature (DHT22)",hV1:"Smoke / gas (MQ-2)",hV2:"Alarm level (ESP32)",hV3:"Light / flame (LDR + KY-026)",hV4:"Humidity (DHT22)",hV5:"AI risk score (optional, Person 2)",
 hTh:"Local thresholds (mirror the ESP32 sketch):",
 hTh2:"ALERT — temp ≥ 45 °C, smoke ≥ 35 % or rise ≥ 5 °C/min · DANGER — temp ≥ 65 °C, smoke ≥ 70 % or flame detected. LED + buzzer follow the level; the red emergency banner appears on DANGER or AI risk ≥ 80 %.",
 hAi:"AI prediction:",hAi2:"baseline logistic model in data/prediction.js on temperature, rise rate, smoke, flame and dry air. It is an additional estimate — per the team design principle it never replaces the ESP32's local threshold alarm, which keeps working even without internet.",
 hMock:"Demo data (mock/):",hMock2:"with no Blynk token the page runs on mock/demo.js, which reads etat.json (current state, re-read at each poll — edit it to test ALERT/DANGER), historique.json (history seed) and stats.json (24 h statistics). The values are simulated.",
 hCors:"If the page shows “Offline”:",hCors2:"check the token and region first. If the browser blocks the call (CORS), test the same URL in a separate tab and report the result.",
 emgSms:"SMS sent to registered numbers: “SafePanel ALERT: probable fire at the electrical panel. Leave the house now.”",
 emgSmsLive:"SMS relayed via Blynk event fire_alert → SMS gateway: “SafePanel ALERT: probable fire at the electrical panel. Leave the house now.”",
 eStart:"System started — dashboard initializing",eMock:"Mock data source active — mock/etat.json, historique.json, stats.json",
 eState:"State → {s} ({r})",rTemp:"temp ≥ 45 °C",rSmoke:"smoke ≥ 35 %",rFlame:"flame detected",rRise:"fast rise ≥ 5 °C/min",rCrit:"temp/smoke critical",rV2:"ESP32 alarm level",
 eRisk:"AI risk entered {b} band ({v} %)",bHigh:"high",bCrit:"critical",
 eFire:"AI fire alert raised — probable fire breakage",eSmsLive:"SMS triggered via Blynk event fire_alert",
 eRec:"Situation back to normal — alarm cleared",eLiveOk:"Connected to Blynk — live datastream",eLiveFail:"Blynk connection failed — check token/region (CORS?)",eSaved:"Settings saved"
}};
const t=k=>I18N.en[k]||k;
const tf=(k,p)=>t(k).replace(/\{(\w+)\}/g,(_,m)=>p[m]??'');

/* ================= config & state ================= */
const CFG=window.SP_CONFIG||{};
const TH=Object.assign({tempA:45,tempD:65,smokeA:35,smokeD:70,riseA:5,flameL:60,riskCrit:80,dryHum:30,lightWarn:40},CFG.thresholds||{});
const PINS=Object.assign({temp:'V0',smoke:'V1',level:'V2',light:'V3',hum:'V4',ai:'V5'},CFG.pins||{});
const MAXP=CFG.maxPoints||320, SPARKN=CFG.sparkPoints||60, LOGMAX=CFG.logMax||60, WINMS=CFG.historyWindowMs||300000;

const S={connected:false,lastUp:null,dataSource:null,
 temp:null,hum:null,smoke:null,light:null,flame:0,level:null,state:0,dT:0,
 aiV5:null,aiRisk:0,band:'low',aiSrc:'est',factors:[],
 tempHist:[],hist:{t:[],temp:[],smoke:[],risk:[]},
 spark:{temp:[],hum:[],smoke:[],light:[]},
 prev:{state:0,band:'low'},emg:false,logs:[],
 token:localStorage.getItem('sp_token')||'',region:localStorage.getItem('sp_region')||((CFG.blynk||{}).region||'blynk.cloud'),
 poll:parseInt(localStorage.getItem('sp_poll'))||((CFG.blynk||{}).pollSec||3),
 pollT:null,liveOk:false,mockOk:false};
const $=id=>document.getElementById(id);
const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
const pushArr=(a,v,n)=>{a.push(v);if(a.length>n)a.shift();};

/* ================= log ================= */
function log(cls,key,params){
  const now=new Date();
  S.logs.unshift({time:now.toTimeString().slice(0,8),cls,txt:tf(key,params||{})});
  if(S.logs.length>LOGMAX)S.logs.pop();
  $('log').innerHTML=S.logs.map(l=>`<li><time>${l.time}</time><span class="li-ic ${l.cls}"></span><span>${l.txt}</span></li>`).join('');
}

/* ================= data processing ================= */
function reasonOf(st){
  if(S.level!=null&&S.level>=0&&S.level<=2)return 'rV2';
  if(st===2)return (S.flame?'rFlame':(S.temp>=TH.tempD?'rCrit':'rSmoke'));
  if(st===1)return S.temp>=TH.tempA?'rTemp':(S.smoke>=TH.smokeA?'rSmoke':'rRise');
  return '';
}
function processValues(){
  const now=Date.now();
  // temperature rise (°C/min, over the last ~20–45 s of samples)
  if(S.temp!=null){
    S.tempHist.push({t:now,v:S.temp});
    while(S.tempHist.length&&now-S.tempHist[0].t>45000)S.tempHist.shift();
    const old=S.tempHist.find(h=>now-h.t>=15000)||S.tempHist[0];
    S.dT=(old&&now-old.t>5000)?clamp((S.temp-old.v)/((now-old.t)/60000),0,20):0;
  }
  // AI risk
  if(S.temp!=null){
    const r=SPPredict.estimate(S.temp,S.hum??40,S.smoke??0,S.flame,S.dT);
    if(S.aiV5!=null){S.aiRisk=Math.round(S.aiV5);S.aiSrc='model';S.factors=[];}
    else{S.aiRisk=r.score;S.factors=r.factors;S.aiSrc='est';}
  }else{S.aiRisk=0;S.band='low';S.factors=[];S.aiSrc='est';}
  S.band=SPPredict.bandOf(S.aiRisk);
  // local state (V2 from ESP32 if provided, else derived thresholds)
  if(S.level!=null&&S.level>=0&&S.level<=2)S.state=S.level;
  else if(S.temp!=null)S.state=(S.flame||S.temp>=TH.tempD||(S.smoke??0)>=TH.smokeD)?2:(S.temp>=TH.tempA||(S.smoke??0)>=TH.smokeA||S.dT>=TH.riseA)?1:0;
  else S.state=0;
  // history & sparklines
  S.hist.t.push(now);S.hist.temp.push(S.temp??0);S.hist.smoke.push(S.smoke??0);S.hist.risk.push(S.aiRisk);
  if(S.hist.t.length>MAXP){for(const k of ['t','temp','smoke','risk'])S.hist[k].shift();}
  pushArr(S.spark.temp,S.temp??0,SPARKN);pushArr(S.spark.hum,S.hum??0,SPARKN);
  pushArr(S.spark.smoke,S.smoke??0,SPARKN);pushArr(S.spark.light,S.light??0,SPARKN);
  // transitions → log
  const stName=[t('stN'),t('stA'),t('stD')];
  if(S.state!==S.prev.state&&S.state!==0)log(['','c-w','c-b'][S.state],'eState',{s:stName[S.state],r:t(reasonOf(S.state))});
  if(S.state===0&&S.prev.state!==0)log('c-ok','eRec');
  S.prev.state=S.state;
  if(S.band!==S.prev.band&&(S.band==='high'||S.band==='crit'))
    log(S.band==='crit'?'c-b':'c-w','eRisk',{b:t(S.band==='crit'?'bCrit':'bHigh'),v:S.aiRisk});
  S.prev.band=S.band;
  if((S.band==='crit'||S.state===2)&&!S.emg){S.emg=true;log('c-b','eFire');log('c-w','eSmsLive');}
  if(S.emg&&S.band!=='crit'&&S.state<2){S.emg=false;log('c-ok','eRec');}
  renderAll();
}

/* ================= history seed from mock/historique.json ================= */
function seedHistory(h){
  const now=Date.now();
  const s=[...h.series].sort((a,b)=>b.ageSec-a.ageSec);   // oldest first
  for(const p of s){
    S.hist.t.push(now-p.ageSec*1000);
    S.hist.temp.push(p.temp??0);S.hist.smoke.push(p.smoke??0);S.hist.risk.push(p.risk??0);
  }
  const last=s.slice(-SPARKN);
  S.spark.temp=last.map(p=>p.temp??0);S.spark.hum=last.map(p=>p.hum??0);
  S.spark.smoke=last.map(p=>p.smoke??0);S.spark.light=last.map(p=>p.light??0);
  S.tempHist=last.filter(p=>p.temp!=null).map(p=>({t:now-p.ageSec*1000,v:p.temp}));
}

/* ================= statistics card (mock/stats.json) ================= */
function renderStats(){
  const st=(window.SPMock&&SPMock.ready)?SPMock.statsData():null;
  if(!st||!st.sensors)return;
  const r=x=>x==null?'–':x;
  const row=(label,o)=>`<tr><th>${label}</th><td>${r(o.min)}</td><td>${r(o.avg)}</td><td>${r(o.max)}</td></tr>`;
  const ev=st.events||{};
  $('statsTbl').innerHTML=
   `<thead><tr><th></th><th>${t('statsMin')}</th><th>${t('statsAvg')}</th><th>${t('statsMax')}</th></tr></thead><tbody>`+
   row(t('sTemp'),st.sensors.temperatureC||{})+row(t('sHum'),st.sensors.humidityPct||{})+
   row(t('sSmoke'),st.sensors.smokePct||{})+row(t('sFlame'),st.sensors.lightPct||{})+
   `<tr><th>${t('statsEvents')}</th><td colspan="3">${tf('statsEventsVal',{a:ev.alerts??0,d:ev.dangers??0,f:ev.fireAlerts??0,s:ev.smsSent??0,av:st.availabilityPct??'–'})}</td></tr></tbody>`;
  $('statsCard').classList.remove('hidden');
}

/* ================= data source: live (Blynk HTTP API) ================= */
async function getPin(pin,token,region){
  const tk=token??S.token,rg=region??S.region;
  const r=await fetch(`https://${rg}/external/api/get/${pin}?token=${encodeURIComponent(tk)}`,{cache:'no-store'});
  if(!r.ok)throw new Error('HTTP '+r.status);
  const v=parseFloat(await r.text());
  if(isNaN(v))throw new Error('bad value');
  return v;
}
async function pollLive(){
  if(!S.token){S.connected=false;renderConn();return;}
  const jobs=[['temp',PINS.temp],['smoke',PINS.smoke],['level',PINS.level],['light',PINS.light],['hum',PINS.hum],['aiV5',PINS.ai]]
    .map(async([k,p])=>{try{return [k,await getPin(p)];}catch(e){return [k,null];}});
  const res=Object.fromEntries(await Promise.all(jobs));
  const anyOk=Object.values(res).some(v=>v!=null);
  if(!anyOk){
    if(S.liveOk){log('c-b','eLiveFail');S.liveOk=false;}
    S.connected=false;renderConn();return;
  }
  applyValues({
    temp:res.temp,hum:res.hum,
    smoke:res.smoke!=null?clamp(res.smoke>100?res.smoke/40.95:res.smoke,0,100):null,
    light:res.light!=null?clamp(res.light>100?res.light/40.95:res.light,0,100):null,
    level:res.level,aiV5:SPPredict.fromV5(res.aiV5)
  });
  S.connected=true;S.lastUp=new Date();
  if(!S.liveOk){log('c-ok','eLiveOk');S.liveOk=true;}
  processValues();
}

/* ================= data source: mock (mock/demo.js) ================= */
async function pollMock(){
  if(!window.SPMock)return;
  const m=await SPMock.snapshot();
  if(!m)return;
  applyValues(m);
  S.connected=true;S.lastUp=new Date();
  if(!S.mockOk){log('c-i','eMock');S.mockOk=true;}
  processValues();
}

/* shared mapping from a source snapshot into the app state */
function applyValues(m){
  if(m.temp!=null)S.temp=clamp(m.temp,-20,150);
  if(m.hum!=null)S.hum=clamp(m.hum,0,100);
  if(m.smoke!=null)S.smoke=clamp(m.smoke,0,100);
  if(m.light!=null)S.light=clamp(m.light,0,100);
  S.flame=(S.light!=null&&S.light>=TH.flameL)?1:0;
  S.level=(m.level!=null&&m.level>=0&&m.level<=2)?Math.round(m.level):null;
  S.aiV5=(m.aiV5!=null&&m.aiV5>=0&&m.aiV5<=100)?m.aiV5:null;
}

/* ================= source selection ================= */
function startSource(){
  if(S.pollT)clearInterval(S.pollT);
  S.pollT=null;S.liveOk=false;S.mockOk=false;
  const mode=(CFG.dataMode||'auto');
  const useMock=(mode==='mock')||(mode==='auto'&&!S.token);
  const iv=()=>clamp(S.poll,2,60)*1000;
  if(useMock&&window.SPMock){
    S.dataSource='mock';
    SPMock.init().then(({hist})=>{if(hist)seedHistory(hist);renderStats();});
    pollMock();S.pollT=setInterval(pollMock,iv());
  }else if(S.token){
    S.dataSource='live';
    pollLive();S.pollT=setInterval(pollLive,iv());
  }else{
    S.dataSource=null;
    $('mSet').classList.add('open');
  }
  renderConn();
}
function fmtUpd(){return S.lastUp?S.lastUp.toTimeString().slice(0,8):t('never');}

/* ================= rendering ================= */
function fmt(v,d=0){return v==null?'–':(Math.round(v*10**d)/10**d).toFixed(d);}
function renderConn(){
  const off=!S.connected;
  $('connDot').className='dot'+(off?' off':'');
  $('connTxt').textContent=S.dataSource==='mock'?t('connMock'):S.token?(S.connected?t('connLive'):t('connOff')):t('connNoTok');
  $('updTxt').textContent=S.lastUp?t('upd')+' '+fmtUpd():t('never');
}
function renderStatus(){
  $('stateband').className='stateband'+(S.state===1?' s1':S.state===2?' s2':'');
  $('stName').textContent=[t('stN'),t('stA'),t('stD')][S.state];
  $('stDesc').textContent=S.temp==null?t('dsW'):[t('dsN'),t('dsA'),t('dsD')][S.state];
  $('ledG').className=S.state===0?'on':'';$('ledO').className=S.state===1?'on':'';$('ledR').className=S.state===2?'on':'';
  $('buzzTxt').textContent=S.state>=1?t('on'):t('off');
}
function renderSensors(){
  const has=S.temp!=null;
  $('vTemp').textContent=has?fmt(S.temp,1):'–';$('vHum').textContent=S.hum!=null?fmt(S.hum,0):'–';
  $('vSmoke').textContent=S.smoke!=null?fmt(S.smoke,0):'–';$('vLight').textContent=S.light!=null?fmt(S.light,0):'–';
  drawSpark($('kTemp'),S.spark.temp,'#f97316');drawSpark($('kHum'),S.spark.hum,'#94a3b8');
  drawSpark($('kSmoke'),S.spark.smoke,'#64748b');drawSpark($('kLight'),S.spark.light,'#f59e0b');
  const bad=(id,cls,txt)=>{const e=$(id);e.className='badge '+cls;e.textContent=txt;};
  if(!has){for(const id of ['bTemp','bHum','bSmoke','bLight'])bad(id,'',t('bWait'));}
  else{
    bad('bTemp',S.temp>=TH.tempD?'c':S.temp>=TH.tempA?'w':'ok',S.temp>=TH.tempD?t('bCrit'):S.temp>=TH.tempA?t('bHigh'):t('bOk'));
    bad('bHum',S.hum!=null&&S.hum<TH.dryHum?'w':'ok',S.hum!=null&&S.hum<TH.dryHum?t('bDry'):t('bOk'));
    bad('bSmoke',S.smoke>=TH.smokeD?'c':S.smoke>=TH.smokeA?'w':'ok',S.smoke>=TH.smokeD?t('bCrit'):S.smoke>=TH.smokeA?t('bHigh'):t('bOk'));
    bad('bLight',S.light>=TH.flameL?'c':S.light>=TH.lightWarn?'w':'ok',S.light>=TH.flameL?t('bFlame'):S.light>=TH.lightWarn?t('bLight'):t('bOk'));
  }
}
const CAT={low:{c:'#16a34a',cls:'low'},elev:{c:'#eab308',cls:'elev'},high:{c:'#ea580c',cls:'high'},crit:{c:'#dc2626',cls:'crit'}};
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
function renderAI(){
  $('emg').classList.toggle('hidden',!S.emg);
  const cat=CAT[S.band];
  drawGauge($('gauge'),S.aiRisk,cat.c);
  $('aiScore').textContent=S.aiRisk+'%';
  const ch=$('aiChip');ch.className='chip '+cat.cls;ch.textContent=t('cat'+cap(S.band));
  $('aiFactors').innerHTML=S.factors.length?S.factors.map(f=>
    `<li><span>${t(f.k)}</span><span class="fb"><i style="width:${clamp(f.v/8*100,8,100)}%"></i></span><span class="fv">+${f.v} ${t('pts')}</span></li>`).join('')
    :`<li><span style="color:var(--mut)">—</span></li>`;
  const m=$('aiMsg');m.className='aimsg'+(S.band==='crit'?' crit':'');
  m.textContent=S.temp==null?t('aiMsgWait'):t('aiMsg'+cap(S.band));
  $('aiSrc').textContent=S.aiSrc==='model'?t('aiSrcModel'):t('aiSrcEst');
  const sc=$('smsChip');
  if(S.emg){sc.className='smschip sent';sc.textContent=t('smsSent');$('smsNote').textContent=t('emgSmsLive');}
  else{sc.className='smschip'+(S.band==='high'?' armed':'');sc.textContent=S.band==='high'?t('smsArmed'):t('smsIdle');}
}
function renderAll(){renderConn();renderStatus();renderSensors();renderAI();renderStats();drawChart($('chart'));}

/* ================= canvases ================= */
function fit(c){const r=c.getBoundingClientRect(),d=window.devicePixelRatio||1;
  const w=Math.round(r.width*d),h=Math.round(r.height*d);
  if(c.width!==w||c.height!==h){c.width=w;c.height=h;}return d;}
function drawSpark(c,arr,col){
  const d=fit(c),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  if(!arr||arr.length<2)return;
  let lo=Math.min(...arr),hi=Math.max(...arr);if(hi-lo<6){lo-=3;hi+=3;}
  const W=c.width,H=c.height,pad=3*d;
  x.beginPath();
  arr.forEach((v,i)=>{const px=i/(arr.length-1)*(W-2*pad)+pad,py=H-pad-((v-lo)/(hi-lo))*(H-2*pad);
    i?x.lineTo(px,py):x.moveTo(px,py);});
  x.strokeStyle=col;x.lineWidth=2*d;x.lineJoin='round';x.stroke();
  x.lineTo(W-pad,H-pad);x.lineTo(pad,H-pad);x.closePath();
  x.globalAlpha=.12;x.fillStyle=col;x.fill();x.globalAlpha=1;
}
function drawGauge(c,score,col){
  const d=fit(c),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  const W=c.width,H=c.height,cx=W/2,cy=H*0.86,R=Math.min(W*0.42,H*0.78);
  const a0=Math.PI*1.05,a1=Math.PI*1.95,val=a0+(a1-a0)*clamp(score,0,100)/100;
  x.lineCap='round';
  x.beginPath();x.arc(cx,cy,R,a0,a1);x.strokeStyle='#e8eaee';x.lineWidth=15*d;x.stroke();
  if(score>0){x.beginPath();x.arc(cx,cy,R,a0,val);x.strokeStyle=col;x.lineWidth=15*d;x.stroke();}
}
function drawChart(c){
  const d=fit(c),x=c.getContext('2d');x.clearRect(0,0,c.width,c.height);
  const W=c.width,H=c.height,padL=30*d,padR=8*d,padT=10*d,padB=20*d;
  const now=Date.now();
  x.strokeStyle='#eef0f3';x.fillStyle='#9aa1ac';x.lineWidth=1;x.font=`${10*d}px system-ui`;
  for(let v=0;v<=100;v+=25){const y=padT+(1-v/100)*(H-padT-padB);
    x.beginPath();x.moveTo(padL,y);x.lineTo(W-padR,y);x.stroke();
    x.textAlign='right';x.fillText(v,padL-4*d,y+3*d);}
  const series=[['temp','#f97316'],['smoke','#64748b'],['risk','#dc2626']];
  for(const [k,col] of series){
    const ts=S.hist.t,vs=S.hist[k];
    x.beginPath();let started=false;
    for(let i=0;i<ts.length;i++){
      if(now-ts[i]>WINMS)continue;
      const px=padL+(1-(now-ts[i])/WINMS)*(W-padL-padR),py=padT+(1-clamp(vs[i],0,100)/100)*(H-padT-padB);
      started?x.lineTo(px,py):(x.moveTo(px,py),started=true);
    }
    if(started){x.strokeStyle=col;x.lineWidth=2*d;x.lineJoin='round';x.stroke();}
  }
  const d1=new Date(now-WINMS),d2=new Date(now);
  x.fillStyle='#9aa1ac';x.textAlign='center';
  x.fillText(d1.toTimeString().slice(0,5),padL,H-6*d);x.fillText(d2.toTimeString().slice(0,5),W-padR,H-6*d);
}

/* ================= UI wiring ================= */
function applyLang(){
  document.documentElement.lang='en';
  document.querySelectorAll('[data-i18n]').forEach(el=>{el.textContent=t(el.getAttribute('data-i18n'));});
  renderAll();
}
$('bSet').onclick=()=>{$('fToken').value=S.token;$('fRegion').value=S.region;$('fPoll').value=S.poll;$('mSet').classList.add('open');};
$('bHelp').onclick=()=>$('mHelp').classList.add('open');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>$(b.dataset.close).classList.remove('open'));
document.querySelectorAll('.mask').forEach(m=>m.addEventListener('click',e=>{if(e.target===m)m.classList.remove('open');}));
$('bSave').onclick=()=>{
  S.token=$('fToken').value.trim();S.region=$('fRegion').value;
  S.poll=clamp(parseInt($('fPoll').value)||3,2,60);
  localStorage.setItem('sp_token',S.token);localStorage.setItem('sp_region',S.region);localStorage.setItem('sp_poll',S.poll);
  $('mSet').classList.remove('open');
  log('c-i','eSaved');
  startSource();
};
$('bTest').onclick=async()=>{
  const out=$('testOut');out.textContent='…';
  const tok=$('fToken').value.trim(),reg=$('fRegion').value;
  if(!tok){out.textContent=t('setNoTok');return;}
  try{const v=await getPin(PINS.temp,tok,reg);out.textContent='OK — '+PINS.temp+' = '+v+' °C';}
  catch(e){out.textContent='Error: '+e.message;}
};

/* ================= init ================= */
log('c-i','eStart');
applyLang();
startSource();
window.addEventListener('resize',()=>renderAll());
