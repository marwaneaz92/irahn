/* i18n. locales/ar.json = source phrases (id -> Arabic, used as the keys the UI is written with).
   locales/<code>.json = id -> translation (ids starting with "x" match a whole text, "s" match inside text, "n" = patterns with {n}).
   TO ADD A LANGUAGE: 1) copy locales/en.json to locales/<code>.json and translate the values  2) add one line to LANGS below  3) add the file to sw.js cache list. */
const LANGS=[{code:'ar',name:'العربية',rtl:true},{code:'en',name:'English'},{code:'fr',name:'Français'}];
let EXACT=new Map(),SUBS=[],RES=[];
const curLang=()=>(typeof S!=='undefined'&&S.settings&&S.settings.lang)||'ar';
const isRtl=()=>!!(LANGS.find(l=>l.code===curLang())||LANGS[0]).rtl;
const isTr=()=>curLang()!=='ar'&&LANGS.some(l=>l.code===curLang());
async function getJSON(c){if(window.NH_LOCALES&&NH_LOCALES[c])return NH_LOCALES[c];try{return await(await fetch('locales/'+c+'.json')).json()}catch(e){return{}}}
async function loadLang(c){EXACT=new Map();SUBS=[];RES=[];if(c==='ar'||!LANGS.some(l=>l.code===c))return;
 const[src,tl]=await Promise.all([getJSON('ar'),getJSON(c)]);
 for(const id in src){if(!tl[id])continue;if(id[0]==='x')EXACT.set(src[id],tl[id]);else if(id[0]==='n')RES.push([new RegExp(src[id].replace('{n}','(\\d+)'),'g'),tl[id].replace('{n}','$1')]);else SUBS.push([src[id],tl[id]])}
 SUBS.sort((a,b)=>b[0].length-a[0].length)}
const tr=s=>EXACT.get(s)||s;
const _seen=new WeakSet(),AR=/[\u0600-\u06FF]/;
function trText(v){const m=v.match(/^(\s*)([\s\S]*?)(\s*)$/);if(EXACT.has(m[2]))return m[1]+EXACT.get(m[2])+m[3];let o=v;for(const[a,b]of SUBS)if(o.includes(a))o=o.split(a).join(b);for(const[r,b]of RES)o=o.replace(r,b);return o}
function trNode(n){if(!isTr()||!n)return;if(n.nodeType===3){if(!_seen.has(n)&&AR.test(n.nodeValue)&&!(n.parentElement&&n.parentElement.closest('[data-u]'))){_seen.add(n);n.nodeValue=trText(n.nodeValue)}return}
 if(n.nodeType!==1)return;const w=document.createTreeWalker(n,NodeFilter.SHOW_TEXT),l=[];let x;while(x=w.nextNode())l.push(x);l.forEach(trNode);
 n.querySelectorAll('[placeholder]').forEach(e=>{const v=e.getAttribute('placeholder');if(EXACT.has(v))e.setAttribute('placeholder',EXACT.get(v))});
 const f=document.getElementById('fab');if(f)f.setAttribute('aria-label',tr('إضافة مهمة'))}
const trDOM=trNode;
new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(trNode))).observe(document.body,{childList:true,subtree:true});
