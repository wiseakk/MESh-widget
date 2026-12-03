// WiseDashboard Public v1.0.0 — Scriptable / iOS
// SPDX-License-Identifier: GPL-3.0-only
// Run in app to configure. Add a medium or large Scriptable widget.
const KEY = 'wise.dashboard.public.v1';
const TOKEN = KEY + '.mesh.token';
const CACHE = KEY + '.mesh.cache';
const MARK_CACHE=KEY+'.mesh.marks.v1';
const SUBJECTS=['Русский','Профмат','Информатика'];
const EXAM_DATES=['2027-06-04','2027-06-07','2027-06-18'];
const defaults = { exams:EXAM_DATES, scores:[null,null,null], person:'', role:'student' };
const C = { white:'#F7F1FF', muted:'#ADA3C4', accent:'#C3A6FF', green:'#7BE4A9', red:'#FF909D', yellow:'#F2C879', panel:'#20192F', border:'#493461' };
function read(k, fallback) { try { return JSON.parse(Keychain.get(k)); } catch (_) { return fallback; } }
const old=read(KEY,{});
let cfg = {...defaults,...old};
function validDate(x){return typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x))&&new Date(x).toISOString().slice(0,10)===x;}
cfg.exams=EXAM_DATES.map((d,i)=>validDate(old.exams?.[i])?old.exams[i]:i===0&&validDate(old.exam)?old.exam:d);
cfg.scores=SUBJECTS.map((_,i)=>Number.isInteger(old.scores?.[i])&&old.scores[i]>=0&&old.scores[i]<=100?old.scores[i]:null);
delete cfg.exam;
function save(){ Keychain.set(KEY,JSON.stringify(cfg)); }
function getToken(){ return Keychain.contains(TOKEN)?Keychain.get(TOKEN):''; }
async function fields(title,message,items){
  const a=new Alert(); a.title=title; a.message=message;
  for(const [label,value,secure] of items){ if(secure) a.addSecureTextField(label,String(value??'')); else a.addTextField(label,String(value??'')); }
  a.addAction('Сохранить'); a.addCancelAction('Отмена');
  if(await a.presentAlert()!==0)return null;
  return items.map((_,i)=>a.textFieldValue(i).trim());
}
async function notice(message){const a=new Alert();a.title='WiseDashboard';a.message=message;a.addAction('OK');await a.presentAlert();}
async function menu(){
  while(true){
    const a=new Alert();a.title='WiseDashboard';a.message='Public v1.0.0 · данные хранятся на iPhone';
    ['Предпросмотр','Баллы пробников','Даты ЕГЭ','Войти в МЭШ · Mos ID','Отключить МЭШ','Проверить МЭШ / продолжить вход'].forEach(x=>a.addAction(x));a.addCancelAction('Закрыть');
    const n=await a.presentSheet();if(n===-1)return false;if(n===0)return true;
    if(n===1){const v=await fields('Баллы','Тестовые баллы 0–100. Пустое поле = нет результата.', SUBJECTS.map((x,i)=>[x,cfg.scores[i]]));if(v){if(v.some(x=>x!==''&&(!/^\d{1,3}$/.test(x)||Number(x)>100))){await notice('Введите целые числа от 0 до 100.');continue;}cfg.scores=v.map(x=>x===''?null:Number(x));save();}}
    if(n===2){const v=await fields('Даты ЕГЭ','ГГГГ-ММ-ДД. Информатика по проекту 18 или 19 июня.',SUBJECTS.map((x,i)=>[x,cfg.exams[i]]));if(v){if(v.some(x=>!validDate(x))){await notice('Некорректная дата.');continue;}cfg.exams=v;save();}}
    if(n===3||n===5){meshTrace=[];traceEnabled=true;try{if(n===3)await qrLogin();else {const saved=read(SESSION,null);if(!saved)throw Error('Сначала войди в МЭШ');await finishMeshLogin(saved);}}catch(e){const a=new Alert();a.title='Ошибка МЭШ · Public v1.0.0';a.message='Вход не завершён. '+safeError(e)+'\n\n'+meshTrace.slice(-7).join('\n');a.addAction('Копировать диагностику');a.addCancelAction('Закрыть');if(await a.presentAlert()===0)Pasteboard.copyString('WiseDashboard Public v1.0.0\n'+safeError(e)+'\n'+meshTrace.join('\n'));}finally{traceEnabled=false;}}
    if(n===4){for(const k of [TOKEN,CACHE,MARK_CACHE,SESSION])if(Keychain.contains(k))Keychain.remove(k);cfg.person='';save();await notice('Локальная сессия удалена.');}
  }
}
function moscowDay(date=new Date(),plus=0){return new Date(date.getTime()+3*3600000+plus*86400000).toISOString().slice(0,10);}
function moscowTime(date){return new Date(date.getTime()+3*3600000).toISOString().slice(11,16);}
function parseTime(value){let s=String(value||'').replace(' ','T');if(!s)return NaN;if(!/(Z|[+-]\d{2}:?\d{2})$/i.test(s))s+='+03:00';return Date.parse(s);}
function daysLeft(date,today=moscowDay()){return Math.round((Date.parse(date)-Date.parse(today))/86400000);}
function dateLabel(date){return date.slice(8)+'.'+date.slice(5,7);}
function countdown(date){const d=daysLeft(date);return d<0?'прошёл':d===0?'сегодня':d+' дн.';}
// MOSDiary protocol reference: https://github.com/vra000/MOSDiary (GPL-3.0).
// Independent Scriptable implementation; login is confirmed by the account owner.
const SESSION=KEY+'.mesh.session.v2';
const SCHOOL='https://school.mos.ru', LOGIN='https://login.mos.ru';
let meshTrace=[],traceEnabled=false;
function safeError(e){const msg=String(e?.message||'');if(/^HTTP \d{3}$/.test(msg))return msg;if(['Mos ID не вернул сессию','Не найден профиль ученика','Не найден ID профиля','Не найден person_id','Сначала войди в МЭШ','Нужен аккаунт ученика','Формат расписания изменён','Mos ID вернул не JSON','Время подтверждения истекло','Второй фактор не подтверждён','Слишком много перенаправлений','Неожиданный адрес Mos ID','Mos ID не создал ссылку входа','Не получен параметр второго фактора'].includes(msg))return msg;return 'Ошибка запроса или состояния входа';}
function traceRoute(url){try{const host=meshURL(url),path=pathOf(url);const known=['/v3/auth/sudir/login','/sps/login/methods/headless/qrCode/pull','/sps/login/methods/qrCode/complete','/sps/login/ur/askToTrust','/v3/token/refresh','/api/family/web/v1/profile','/v1/oauth/userinfo','/api/eventcalendar/v1/api/events','/diary/schedules/day','/'];return host+(known.includes(path)||/^\/sps\/login\/methods?2?\/(password|sms|email|flashCall|flashCall\/code)$/.test(path)?path:'/…');}catch(_){return 'другой адрес';}}
function traceStep(method,url,status,jar,loc){if(!traceEnabled)return;const seen=Object.values(jar).map(c=>c.name);meshTrace.push(method+' '+traceRoute(url)+' '+status+' · A:'+Number(seen.includes('aupd_token'))+' R:'+Number(seen.includes('aupd_refresh_token'))+(loc?' → '+traceRoute(resolveURL(url,loc)):''));if(meshTrace.length>40)meshTrace.shift();}
// Preserve response cookies even when the native parser misses Set-Cookie on a redirect.
function collectCookies(jar,res,host,url){
  const parsed=Array.isArray(res.cookies)?res.cookies:[];
  const raw=header(res.headers,'Set-Cookie');
  const parts=(Array.isArray(raw)?raw:raw?[String(raw)]:[]).flatMap(v=>v.split(/,(?=\s*[^=;,\s]+\s*=)/));
  for(const item of parts){const [first,...attrs]=item.split(';');const m=first.trim().match(/^([^=\s]+)=(.*)$/);if(!m)continue;const c={name:m[1],value:m[2],path:pathOf(url).replace(/\/[^/]*$/,'')||'/'};for(const a of attrs){const [key,...vs]=a.trim().split('=');const v=vs.join('=');if(key.toLowerCase()==='domain')c.domain=v;if(key.toLowerCase()==='path')c.path=v;if(key.toLowerCase()==='max-age'&&Number(v)<=0)c.value='';if(key.toLowerCase()==='expires'&&Date.parse(v)<=Date.now())c.value='';}jarSet(jar,c,host);}
  for(const c of parsed)jarSet(jar,c,host);
}

function meshURL(s){const m=/^https:\/\/([a-z0-9.-]+)(?::443)?(?=\/|\?|$)/i.exec(s);if(!m||!(m[1]==='mos.ru'||m[1].endsWith('.mos.ru')))throw Error('Неожиданный адрес Mos ID');return m[1].toLowerCase();}
function pathOf(s){return s.replace(/^https:\/\/[^/]+/,'').split(/[?#]/)[0]||'/';}
function resolveURL(base,to){if(/^https:\/\//i.test(to))return to;if(to.startsWith('//'))return 'https:'+to;if(to.startsWith('/'))return 'https://'+meshURL(base)+to;if(to.startsWith('?'))return base.split('?')[0]+to;return base.split('?')[0].replace(/[^/]*$/,'')+to;}
function form(obj){return Object.entries(obj).map(([k,v])=>encodeURIComponent(k)+'='+encodeURIComponent(v)).join('&');}
function header(h,key){const k=Object.keys(h||{}).find(k=>k.toLowerCase()===key.toLowerCase());return k?h[k]:null;}
function jarSet(jar,c,host){const domain=String(c.domain||host).replace(/^\./,'').toLowerCase();if(host!==domain&&!host.endsWith('.'+domain))return;if(domain!=='mos.ru'&&!domain.endsWith('.mos.ru'))return;const path=c.path||'/';const k=domain+'|'+path+'|'+c.name;if(!c.value||c.value==='deleted'){delete jar[k];return;}jar[k]={name:c.name,value:c.value,domain,path,hostOnly:!String(c.domain||'').startsWith('.')};}
function jarHeader(jar,url){const host=meshURL(url),path=pathOf(url);return Object.values(jar).filter(c=>(host===c.domain||(!c.hostOnly&&host.endsWith('.'+c.domain)))&&(path===c.path||path.startsWith(c.path.endsWith('/')?c.path:c.path+'/'))).sort((a,b)=>b.path.length-a.path.length).map(c=>c.name+'='+c.value).join('; ');}
function jarValue(jar,name){return Object.values(jar).reverse().find(c=>c.name===name&&(c.domain==='school.mos.ru'||c.domain==='mos.ru'))?.value;}
async function mosRequest(url,{method='GET',data=null,headers={},jar={}}={}){
  for(let i=0;i<16;i++){
    const host=meshURL(url),r=new Request(url);r.method=method;r.timeoutInterval=15;r.onRedirect=()=>null;
    const cookie=jarHeader(jar,url);r.headers={...headers,...(cookie?{Cookie:cookie}:{})};if(data!==null){r.headers={...r.headers,'Content-Type':'application/x-www-form-urlencoded'};r.body=form(data);}
    const body=await r.loadString(),res=r.response||{};collectCookies(jar,res,host,url);
    // Scriptable exposes response cookies, including HttpOnly session cookies.
    const status=res.statusCode,loc=header(res.headers,'Location');traceStep(method,url,status,jar,loc);
    if([301,302,303,307,308].includes(status)&&loc){const next=resolveURL(url,loc);meshURL(next);if(meshURL(next)!==host){if((status===307||status===308)&&method==='POST')throw Error('Неожиданный адрес Mos ID');headers={Accept:'text/html,application/json',Referer:'https://'+host+'/'};}if(status===303||((status===301||status===302)&&method==='POST')){method='GET';data=null;}url=next;continue;}
    if(!(status>=200&&status<300))throw Error('HTTP '+status);return {body,url:res.url||url,jar};
  }throw Error('Слишком много перенаправлений');
}
function parseJSON(r){try{return JSON.parse(r.body);}catch(_){throw Error('Mos ID вернул не JSON');}}
async function mosJSON(url,opts){return parseJSON(await mosRequest(url,opts));}
function decodeHTML(s){return s.replace(/&amp;/gi,'&').replace(/&#(\d+);/g,(_,n)=>String.fromCharCode(Number(n))).replace(/&quot;/gi,'"');}
function sleepMs(ms){return new Promise(resolve=>Timer.schedule(ms,false,resolve));}
async function pollQR(jar){return mosJSON(LOGIN+'/sps/login/methods/headless/qrCode/pull',{jar,headers:{Accept:'application/json','X-Requested-With':'XMLHttpRequest'}});}
async function meshAPI(path,token,extra={}){return mosJSON(SCHOOL+path,{headers:{Authorization:'Bearer '+token,Cookie:'aupd_token='+token,Accept:'application/json','X-mes-subsystem':'familyweb',...extra}});}
function extractIdentity(p,u){
  const profile=p?.profile;const id=profile?.id;const uid=u?.person_id??u?.person_uid;
  if(traceEnabled)meshTrace.push('Профиль: id='+Number(id!=null)+'; person_id='+Number(u?.person_id!=null)+'; person_uid='+Number(u?.person_uid!=null));
  const role=profile?.role??profile?.type;
  if(role!=null&&!['student','1'].includes(String(role)))throw Error('Нужен аккаунт ученика');
  if(!id)throw Error('Не найден ID профиля');
  if(typeof uid!=='string'||!uid.trim())throw Error('Не найден person_id');
  return {id:String(id),uid};
}
async function getIdentity(token){const [p,u]=await Promise.all([meshAPI('/api/family/web/v1/profile',token),meshAPI('/v1/oauth/userinfo',token)]);return extractIdentity(p,u);}
async function finishMeshLogin(s){
  let identity;
  try{identity=await getIdentity(s.access);}catch(e){if(!/HTTP 401/.test(String(e)))throw e;s=await refreshMesh(s);identity=await getIdentity(s.access);}
  s={...s,...identity};Keychain.set(SESSION,JSON.stringify(s));cfg.person=identity.uid;save();
  const events=await fetchLessons(s);
  await notice('МЭШ подключена. Уроков на ближайшие 8 дней: '+events.length+'.');
}
async function qrLogin(){
  const jar={};const first=await mosRequest(SCHOOL+'/v3/auth/sudir/login',{jar});const target=first.body.match(/url=([^"'>]+)/i);if(target){await mosRequest(resolveURL(first.url,decodeHTML(target[1].trim())),{jar,headers:{Referer:SCHOOL+'/'}});}
  const qr=await pollQR(jar);if(qr.command!=='showQRCode'||typeof qr.link!=='string')throw Error('Mos ID не создал ссылку входа');
  // Use only Mos ID links, no external QR rendering service.
  if(/^https:\/\//i.test(qr.link))meshURL(qr.link);else if(!/^mosid:\/\//i.test(qr.link))throw Error('Неизвестный формат ссылки Mos ID');
  const a=new Alert();a.title='Вход через Mos ID';a.message='Открой ссылку, подтверди вход в своём аккаунте и вернись в Scriptable. Если открывается приложение Mos ID, подтверди вход там.';a.addAction('Открыть Mos ID');a.addAction('Показать ссылку');a.addCancelAction('Отмена');const choice=await a.presentAlert();if(choice===-1)return;
  if(choice===1){const b=new Alert();b.title='Ссылка Mos ID';b.message='Ссылку можно открыть на другом своём устройстве. Не отправляй её посторонним.';b.addTextField('Ссылка',qr.link);b.addAction('Продолжить');b.addCancelAction('Отмена');if(await b.presentAlert()===-1)return;}else {Safari.open(qr.link);const b=new Alert();b.title='Подтверждение входа';b.message='После подтверждения Mos ID вернись сюда и нажми Продолжить.';b.addAction('Продолжить');b.addCancelAction('Отмена');if(await b.presentAlert()===-1)return;}
  let done=false;const expires=Number(qr.expires)*1000;const limit=Math.min(Number.isFinite(expires)?expires:Date.now()+120000,Date.now()+120000);
  while(Date.now()<limit){const s=await pollQR(jar);if(s.command==='needComplete'){done=true;break;}if(!['showQRCode','askForConfirm'].includes(s.command))throw Error('Сессия входа закончилась. Начни заново.');await sleepMs(1500);}
  if(!done)throw Error('Время подтверждения истекло');
  const origin=jarHeader(jar,LOGIN+'/sps/login/methods/password').split('; ').find(c=>c.startsWith('origin='))?.slice(7);const headers={Origin:LOGIN};if(origin?.includes('|'))headers.Referer=LOGIN+'/sps/login/methods/password?bo='+origin.split('|').slice(1).join('|');
  let r=await mosRequest(LOGIN+'/sps/login/methods/qrCode/complete',{method:'POST',data:{},headers,jar});
  if(pathOf(r.url).startsWith('/sps/login/methods2/')){
    const bo=r.url.match(/[?&]bo=([^&]+)/)?.[1];if(!bo)throw Error('Не получен параметр второго фактора');
    const method=pathOf(r.url).split('/').pop();const a=new Alert();a.title='Подтверждение Mos ID';a.message='Выбери доступный способ второго фактора. Код вводится только для этой сессии.';['SMS','Почта','Звонок'].forEach(x=>a.addAction(x));a.addCancelAction('Отмена');const n=await a.presentSheet();if(n===-1)return;const m=['sms','email','flashCall'][n],query='?bo='+bo;
    if(method!==m)r=await mosRequest(LOGIN+'/sps/login/methods2/'+m+query,{jar,headers:{Referer:r.url}});
    let target=LOGIN+'/sps/login/methods/'+m+query,key=m+'-code',length=6;
    if(m==='flashCall'){r=await mosRequest(LOGIN+'/sps/login/method/flashCall'+query,{method:'POST',data:{},headers:{Origin:LOGIN,Referer:r.url},jar});target=LOGIN+'/sps/login/method/flashCall/code'+query;key='code';length=4;}
    for(let i=0;i<3;i++){const v=await fields('Второй фактор Mos ID',m==='flashCall'?'Последние 4 цифры входящего номера':'Код из '+(m==='sms'?'SMS':'письма'),[['Код','',true]]);if(!v)return;if(!new RegExp('^\\d{'+length+'}$').test(v[0])){await notice('Неверный формат кода');continue;}r=await mosRequest(target,{method:'POST',data:{[key]:v[0]},headers:{Origin:LOGIN,Referer:r.url},jar});if(!pathOf(r.url).startsWith('/sps/login/method'))break;await notice('Код не принят. Проверь сообщение Mos ID.');}
    if(pathOf(r.url).startsWith('/sps/login/method'))throw Error('Второй фактор не подтверждён');
  }
  if(meshURL(r.url)==='login.mos.ru'&&pathOf(r.url)==='/sps/login/ur/askToTrust')r=await mosRequest(r.url,{method:'POST',data:{action:'do_not_trust'},headers:{Origin:LOGIN,Referer:r.url},jar});
  const access=jarValue(jar,'aupd_token'),refresh=jarValue(jar,'aupd_refresh_token');if(!access||!refresh)throw Error('Mos ID не вернул сессию');
  const session={access,refresh};Keychain.set(SESSION,JSON.stringify(session));for(const k of [TOKEN,CACHE,MARK_CACHE])if(Keychain.contains(k))Keychain.remove(k);cfg.person='';save();await finishMeshLogin(session);
}
async function refreshMesh(s){const d=await mosJSON(SCHOOL+'/v3/token/refresh',{method:'POST',data:{},headers:{Cookie:'aupd_refresh_token='+s.refresh,Origin:SCHOOL,Referer:SCHOOL+'/diary/schedules/day',Accept:'application/json'}});if(!d.access_token||!d.refresh_token)throw Error('Сессия не обновлена');const updated={...s,access:d.access_token,refresh:d.refresh_token};Keychain.set(SESSION,JSON.stringify(updated));return updated;}
async function scheduleRequest(s){const q=form({person_ids:s.uid,begin_date:moscowDay(),end_date:moscowDay(new Date(),7),source_types:'PLAN'});return meshAPI('/api/eventcalendar/v1/api/events?'+q,s.access,{'Profile-Id':s.id,'X-Mes-Role':'student'});}
function parseLessons(data){
  const list=data?.response;if(traceEnabled)meshTrace.push('Расписание: массив='+Number(Array.isArray(list))+(Array.isArray(list)?'; событий='+list.length:''));
  if(!Array.isArray(list))throw Error('Формат расписания изменён');
  return list.filter(e=>e&&e.subject_name&&e.start_at&&e.finish_at&&!e.cancelled&&!e.is_cancelled).map(e=>({name:String(e.subject_name),room:String(e.room_number??''),start:parseTime(e.start_at),end:parseTime(e.finish_at),replaced:!!e.replaced})).filter(e=>Number.isFinite(e.start)&&Number.isFinite(e.end)&&e.end>e.start);
}
async function fetchLessons(s){let data;try{data=await scheduleRequest(s);}catch(e){if(!/HTTP 401/.test(String(e)))throw e;s=await refreshMesh(s);data=await scheduleRequest(s);}const events=parseLessons(data);Keychain.set(CACHE,JSON.stringify({at:Date.now(),events}));return events;}
async function mesh(){let s=read(SESSION,null);if(!s)return {events:[],note:'Войти в МЭШ'};if(!s.id||!s.uid)return {events:[],note:'Продолжи вход в меню'};
  try{return {events:await fetchLessons(s),note:''};}
  catch(e){const cache=read(CACHE,null),reason=/HTTP (401|403)/.test(String(e))?'Повтори вход':'МЭШ недоступна';return cache?{...cache,note:reason+' · кэш',cached:true}:{events:[],note:reason};}
}

// MOSDiary: family/web/v1/marks, payload[]; use the existing session and profile ID.
function parseMarks(data,day){
  if(!Array.isArray(data?.payload))throw Error('Формат оценок изменён');
  return data.payload.filter(m=>m&&String(m.date||'').slice(0,10)===day&&!m.is_point&&m.subject_name&&m.value!==null&&m.value!==undefined&&String(m.value).trim()!=='').map(m=>({name:String(m.subject_name),value:String(m.value),weight:Number(m.weight)||1}));
}
async function marksRequest(s,day){return meshAPI('/api/family/web/v1/marks?'+form({student_id:s.id,from:day,to:day}),s.access);}
async function dailyMarks(){
  const day=moscowDay();let s=read(SESSION,null);
  if(!s?.id||!s?.access)return {marks:[],note:'Войти в МЭШ'};
  try{let data;try{data=await marksRequest(s,day);}catch(e){if(!/HTTP 401/.test(String(e)))throw e;s=await refreshMesh(s);data=await marksRequest(s,day);}
    const marks=parseMarks(data,day);Keychain.set(MARK_CACHE,JSON.stringify({day,id:s.id,marks}));return {marks,note:''};
  }catch(e){const cache=read(MARK_CACHE,null);return cache?.day===day&&String(cache.id)===String(s.id)?{marks:cache.marks,note:'кэш'}:{marks:[],note:'нет данных'};}
}
// Native text and low-alpha surfaces; iOS still controls Tinted colors.
let styleMode=String(args.widgetParameter??'').trim().toLowerCase();
function hasMode(name){return styleMode.split(/[\s,;]+/).includes(name);}
function isClassic(){return hasMode('classic');}
function isPlain(){return hasMode('plain');}
function minuteLabel(target,now){return Math.max(0,Math.ceil((target-now)/60000))+' мин';}
function text(parent,value,size=12,color=C.white,style='regular'){
  const t=parent.addText(String(value??''));
  t.font=style==='number'?Font.boldRoundedSystemFont(size):style==='mono'?Font.mediumMonospacedSystemFont(size):style==='bold'?Font.boldSystemFont(size):style==='medium'?Font.mediumSystemFont(size):Font.systemFont(size);t.textColor=new Color(color);t.lineLimit=1;t.minimumScaleFactor=0.78;return t;
}
function row(parent){const r=parent.addStack();r.layoutHorizontally();r.centerAlignContent();r.spacing=0;return r;}
function section(parent,w,h,pad=0){
  const p=parent.addStack();p.layoutVertically();p.size=new Size(w,h);p.spacing=0;
  p.setPadding(pad,pad+1,pad,pad+1);
  if(!isPlain()){
    p.cornerRadius=9;
    p.backgroundColor=isClassic()?new Color('#251B36'):new Color('#9469E8',0.10);
    p.borderWidth=0.65;
    p.borderColor=isClassic()?new Color('#4A3662'):new Color('#BDA0FA',0.27);
  }
  return p;
}
function symbol(parent,name,w,h,color=C.accent,opacity=1){
  try { const image=SFSymbol.named(name).image;
    const v=parent.addImage(image);v.imageSize=new Size(w,h);v.tintColor=new Color(color);v.imageOpacity=opacity;return true;
  } catch (_) { return false; }
}
function glyph(parent,name,size){if(symbol(parent,name,size,size))parent.addSpacer(3);}
// Only the small decorative symbols are images; all ordinary text is native.
function scoreBar(parent,score,wide){
  const r=row(parent);const count=10;
  const filled=score==null?0:Math.round(score/10);
  for(let i=0;i<count;i++){
    if(i)r.addSpacer(1.3);
    if(!symbol(r,i<filled?'capsule.fill':'capsule',wide?6.2:5.7,4.2,C.accent,i<filled?1:0.38))text(r,i<filled?'▪':'▫',5,C.accent);
  }
  r.addSpacer();
}
function gradeSymbol(parent,value,size){
  if(/^[1-5]$/.test(value)&&symbol(parent,value+'.circle.fill',size,size,markColor(value)))return;
  text(parent,value,11,markColor(value),'bold');
}
function label(parent,name,right='',large=false){
  const r=row(parent);const sym=name.startsWith('ЕГЭ')?'calendar':name==='МЭШ'?'book':name.startsWith('Оценки')?'star':null;
  if(sym)glyph(r,sym,large?12:11);
  text(r,name,large?11:10,C.accent,'bold');r.addSpacer();if(right)text(r,right,large?10:8.5,C.muted,'medium');return r;
}
function shortName(s){return s.replace(/Математика \(профильный уровень\)/i,'Профмат').replace(/Информатика и ИКТ/i,'Информатика').replace(/Русский язык/i,'Русский').replace(/Физическая культура/i,'Физкультура').replace(/Основы безопасности и защиты Родины/i,'ОБЗР').replace(/Иностранный язык \(английский\)/i,'Английский').replace(/Иностранный.*англи.*/i,'Английский');}
function upcoming(data,now=Date.now()){return data.events.filter(e=>e.end>now).sort((a,b)=>a.start-b.start);}
// All dates and times use Moscow time, independent of the iPhone's timezone.
function scheduleInfo(data,now=Date.now()){
  const today=moscowDay(new Date(now)),tomorrow=moscowDay(new Date(now),1);
  const list=upcoming(data,now),dayOf=e=>moscowDay(new Date(e.start));
  const allToday=data.events.filter(e=>dayOf(e)===today).sort((a,b)=>a.end-b.end);
  const remaining=list.filter(e=>dayOf(e)===today);
  const current=remaining.find(e=>e.start<=now);
  const next=remaining.find(e=>e.start>now);
  const end=allToday.length?allToday[allToday.length-1].end:null;
  return {today,tomorrow,list,remaining,current,next,end,dayOf};
}
function dayTitle(day,info){return day===info.today?'Сегодня':day===info.tomorrow?'Завтра':dateLabel(day);}
// Never mix today's classes with those of a subsequent day.
function displayDay(info){
  if(info.remaining.length)return {list:info.remaining,day:info.today};
  if(!info.list.length)return {list:[],day:info.today};
  const day=info.dayOf(info.list[0]);
  return {list:info.list.filter(e=>info.dayOf(e)===day),day};
}
// Default: exact Russian minute label at widget refresh. Optional live: native numeric countdown.
function liveBell(parent,info,data,compact){
  const size=compact?9:10, event=info.current||info.next;
  if(!event){
    text(parent,(data.cached?'Кэш / ':'')+(info.end!=null?'Уроки закончились':'Сегодня уроков нет'),size,data.cached?C.yellow:C.muted,'medium');
    return;
  }
  const r=row(parent), target=info.current?event.end:event.start;
  const color=data.cached?C.yellow:info.current?C.green:C.muted;
  text(r,(data.cached?'~ ':'')+(info.current?'До звонка':'До урока'),size,color,'medium');
  r.addSpacer(3);
  if(hasMode('live')){
    const timer=r.addDate(new Date(target));
    timer.applyTimerStyle();
    timer.font=Font.mediumSystemFont(size);
    timer.textColor=new Color(color);timer.lineLimit=1;timer.minimumScaleFactor=0.8;
  }else{
    text(r,minuteLabel(target,Date.now()),size,color,'bold');
  }
  if(info.end!=null){r.addSpacer(4);text(r,'/ '+moscowTime(new Date(info.end)),size,C.muted,'medium');}
  r.addSpacer();
}
function schedule(parent,data,max,compact=false){
  const now=Date.now(),info=scheduleInfo(data,now),unavailable=!!data.note&&!data.cached;
  const {list,day}=displayDay(info);
  const summary=day===info.today?'Осталось '+info.remaining.length+' ур.':dayTitle(day,info)+' · '+list.length+' ур.';
  label(parent,'МЭШ',unavailable?'нет данных':summary,!compact);
  parent.addSpacer(1);
  if(unavailable){text(parent,data.note,10,C.muted);return;}
  liveBell(parent,info,data,compact);parent.addSpacer(compact?1:4);
  if(!list.length){text(parent,'Нет ближайших уроков',10,C.muted);return;}
  let previous=null,used=0,shown=0;
  for(const e of list){
    const day=info.dayOf(e),current=e.start<=now&&e.end>now,separator=!compact&&day!==previous;
    if(shown>=max||used+1+Number(separator)>(compact?4:9))break;
    if(separator){text(parent,dayTitle(day,info),9,C.accent,'bold');parent.addSpacer(1);used++;}
    const r=row(parent);r.size=new Size(0,compact?11:14);
    const marker=r.addStack();marker.size=new Size(8,0);if(current){if(!symbol(marker,'play.fill',7,7,C.green))text(marker,'>',9,C.green,'bold');}else text(marker,' ',9,C.muted);
    const t=r.addStack();t.size=new Size(compact?36:55,0);
    const when=moscowTime(new Date(e.start));
    text(t,when,compact?9:10,current?C.green:C.accent,'mono');
    r.addSpacer(2);text(r,(e.replaced?'* ':'')+shortName(e.name),compact?10:12,C.white,current?'bold':'medium');r.addSpacer();
    if(e.room){r.addSpacer(3);text(r,e.room,compact?9:10,C.muted,'medium');}
    previous=day;used++;shown++;
  }
}
function markColor(value){return value==='5'?C.green:value==='4'?C.accent:value==='3'?C.yellow:['2','1'].includes(value)?C.red:C.white;}
function marksPanel(parent,data,compact=false){
  label(parent,compact?'Оценки':'Оценки сегодня',data.note==='кэш'?'кэш':data.marks.length?String(data.marks.length):'',!compact);
  parent.addSpacer(2);
  if(!data.marks.length){text(parent,data.note||'Пока нет',9,C.muted);return;}
  const groups=[];for(const m of data.marks){let g=groups.find(g=>g.name===m.name);if(!g){g={name:m.name,marks:[]};groups.push(g);}g.marks.push(m);}
  const limit=compact?4:3;
  for(const g of groups.slice(0,limit)){
    const r=row(parent);r.size=new Size(0,12);text(r,shortName(g.name),compact?9:10,C.white,'medium');r.addSpacer();
    for(const m of g.marks.slice(0,3)){r.addSpacer(2);gradeSymbol(r,m.value,compact?12:14);}
    if(g.marks.length>3){r.addSpacer(2);text(r,'+'+(g.marks.length-3),8,C.muted);}
  }

}
function examsPanel(parent,width,large,pad){
  const total=cfg.scores.every(x=>x!==null)?cfg.scores.reduce((a,b)=>a+b,0)+'/300':'—/300';
  label(parent,'ЕГЭ 2027',total,large);parent.addSpacer(large?4:1);
  const r=row(parent),cw=Math.floor((width-2*(pad+1)-12)/3);
  for(let i=0;i<3;i++){
    if(i)r.addSpacer(6);
    const p=r.addStack();p.layoutVertically();p.size=new Size(cw,0);p.spacing=0;
    text(p,SUBJECTS[i],large?11:9,C.muted,'medium');
    const n=row(p),d=daysLeft(cfg.exams[i]);text(n,d>=0?String(d):'—',large?26:19,C.white,'number');n.addSpacer(3);text(n,d<0?'прошёл':'дн.',large?11:9,C.muted,'medium');n.addSpacer();
    text(p,dateLabel(cfg.exams[i])+' / '+(cfg.scores[i]??'—')+'/100',large?10:8,C.accent,'medium');
    if(!isPlain()){p.addSpacer(1);scoreBar(p,cfg.scores[i],large);}
  }
}
async function build(family){
  // Authenticated requests stay sequential, as in v2.5.
  const lessons=await mesh();const marks=await dailyMarks();
  const w=new ListWidget();
  const g=new LinearGradient();g.colors=[new Color('#100D19'),new Color('#21152E'),new Color('#100D19')];g.locations=[0,.55,1];g.startPoint=new Point(0,0);g.endPoint=new Point(1,1);w.backgroundGradient=g;
  w.setPadding(3,9,3,9);w.spacing=0;w.refreshAfterDate=new Date(Date.now()+15*60000);w.url='scriptable:///run?scriptName='+encodeURIComponent(Script.name());
  const screen=Device.screenSize(),sw=Math.min(screen.width,screen.height),total=sw<=375?292:sw<=390?310:322;
  if(family==='small'){
    const p=section(w,0,0,3);label(p,'ЕГЭ 2027');p.addSpacer(4);
    for(let i=0;i<3;i++){const r=row(p);text(r,SUBJECTS[i],10,C.muted,'medium');r.addSpacer();text(r,countdown(cfg.exams[i]),15,C.white,'number');p.addSpacer(3);}
    p.addSpacer();text(p,marks.note?'МЭШ: '+marks.note:'Оценок сегодня: '+marks.marks.length,9,C.accent,'bold');return w;
  }
  const large=family==='large',pad=large?5:3;
  const ex=section(w,total,large?82:68,pad);examsPanel(ex,total,large,pad);w.addSpacer(large?5:4);
  if(large){
    const sc=section(w,total,157,pad);schedule(sc,lessons,8,false);w.addSpacer(5);
    const m=section(w,total,68,pad);marksPanel(m,marks,false);
  }else{
    const r=row(w);r.topAlignContent();const left=Math.floor(total*.59),right=total-left-5;
    const sc=section(r,left,75,pad);schedule(sc,lessons,4,true);r.addSpacer(5);
    const m=section(r,right,75,pad);marksPanel(m,marks,true);
  }
  return w;
}
if(config.runsInWidget){Script.setWidget(await build(config.widgetFamily||'medium'));}else if(await menu()){
  const a=new Alert();a.title='Предпросмотр';['Средний / Cards','Средний / Classic','Большой / Cards','Большой / Classic'].forEach(x=>a.addAction(x));a.addCancelAction('Отмена');const n=await a.presentSheet();
  if(n>=0){styleMode=(n%2===1?'classic':'cards')+(hasMode('live')?' live':'');const w=await build(n<2?'medium':'large');if(n<2)await w.presentMedium();else await w.presentLarge();}
}
Script.complete();
