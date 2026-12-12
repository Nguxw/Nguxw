/** Regenerate the night skyline from the public profile calendar.
 * Node 20+. Run node tools/city.mjs from the profile checkout.
 * Optional: pass the path of a previously saved public calendar HTML file.
 * No credentials or API keys are used. Updates two SVG assets and their legend if the scale changes.
 */
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
const url='https://github.com/users/Nguxw/contributions';
const html=process.argv[2]?await readFile(process.argv[2],'utf8'):await (async()=>{
  const r=await fetch(url,{headers:{'Accept-Language':'en-US','User-Agent':'Nguxw-profile-art/1.0'},signal:AbortSignal.timeout(18000)});
  if(!r.ok)throw Error('Calendar unavailable ('+r.status+')');
  return r.text();
})();
const tips = new Map([...html.matchAll(/<tool-tip\b[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions? on /g)].map(([,id,n])=>[id,n==='No'?0:Number(n.replaceAll(',',''))]));
const attr=(tag,key)=>tag.match(new RegExp('\\s'+key+'="([^"]+)"'))?.[1];
const dates=[...html.matchAll(/<td\b[^>]*\bdata-date="[\d-]{10}"[^>]*>/g)].map(([tag])=>({date:attr(tag,'data-date'),n:tips.get(attr(tag,'id'))})).sort((a,b)=>a.date.localeCompare(b.date));
if(dates.length<365||dates.some((d,i)=>!Number.isSafeInteger(d.n)||d.n<0|| (i&&Date.parse(d.date)-Date.parse(dates[i-1].date)!==86400000))) throw Error('Unexpected public calendar. Keeping the previous artwork.');
const days=dates.slice(-365);
const active=days.filter(d=>d.n>0);
// Fingerprint the actual dates and counts. A midnight rollover alone is not activity.
const digest=createHash('sha256').update(JSON.stringify(active)).digest('hex');
const sum=active.reduce((s,d)=>s+d.n,0);
const total=html.match(/id="js-contribution-activity-description"[^>]*>\s*([\d,]+)\s+contributions?\b/i)?.[1];
if(!active.length||!total||![sum,dates.reduce((a,d)=>a+d.n,0)].includes(Number(total.replaceAll(',',''))))throw Error('Could not verify the totals. Previous artwork unchanged.');
// Group consecutive active days if there are too many to display at this width.
const chunk=Math.max(1,Math.ceil(active.length/34));
const blocks=[];
for(let i=0;i<active.length;i+=chunk)blocks.push(active.slice(i,i+chunk).reduce((a,d)=>a+d.n,0));
const unit=Math.ceil(Math.max(...blocks)/30);
const fmt=d=>new Date(d+'T00:00:00Z').toLocaleDateString('en-US',{month:'short',year:'numeric',timeZone:'UTC'});
const start=days[0].date,end=days.at(-1).date;
const legend=(chunk===1?'One building per active day':'Up to '+chunk+' active days per building')+', '+(unit===1?'one lit window per contribution.':'up to '+unit+' contributions per lit window.');
let seed=4807;
function rand(n){seed=(seed*16807)%2147483647;return Math.floor(seed*n/2147483647)}
const pick=list=>list[rand(list.length)];
const rect=(x,y,w,h,c,more='')=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+c+'" '+more+'/>';
const path=(d,c)=>'<path d="'+d+'" fill="'+c+'"/>';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const move=(x,y,inside)=>'<g transform="translate('+x+' '+y+')">'+inside+'</g>';
const W=1080,H=238;
let stars='',clouds='',far='',city='',river='',walk='',windows=0;
for(let i=0;i<142;i++){
 let x=rand(W),y=rand(108);
 if(y<43&&(x<475||x>830))continue;
 const k=rand(12)>10?2:1;
 stars+=rect(x,y,k,k,pick(['#83a3ff','#5074e3','#ffd6b6','#5cbaff','#f4efff']));
}
for(const [i,x,y] of [[0,565,35],[1,490,22],[2,965,68],[3,29,64],[4,207,52],[5,669,13]]){
 stars+='<g class="glint" style="animation-delay:-'+i*.84+'s">'+move(x,y,circle(0,0,12,'url(#aura)')+path('M-1-6h2v5h5v2H1v5h-2V1h-5v-2h5Z','#fff6e5'))+'</g>';
}
for(let i=0;i<24;i++){
 const x=rand(W),y=64+rand(62);
 clouds+=move(x,y,path('M-85 0h49v-3h19v-4h26v3h41v2h38v2H22v3h-61V2h-46Z',pick(['#6449cc','#c454be','#fc74a1','#a847bb']))); 
}
for(let i=0;i<3;i++){
 let ridge='M0 170';
 for(let x=0;x<=1090;x+=10)ridge+='V'+Math.round(123+10*i+Math.sin(x*.009+i*2)*18+Math.sin(x*.022+i)*8+rand(6))+'h10';
 far+=path(ridge+'V185H0Z',['#6241a2','#40368a','#241c65'][i]);
}
for(let i=0;i<102;i++){
 const x=rand(W),y=108+rand(45),w=9+rand(26);
 far+=rect(x,y,w,64,'#2d2a73')+rect(x+4,y-6,6,6,'#2d2a73')+rect(x+2,y,w-3,2,'#6e6ceb');
}
const pitch=Math.min(74,Math.floor(1056/blocks.length));
const offset=(W-pitch*blocks.length)/2;
const tones=[['#2e3685','#181d4e','#778bff'],['#44275b','#201544','#e77ee4'],['#1f4586','#121e4c','#4bd6fb'],['#443389','#251953','#a694ff']];
for(let i=0;i<blocks.length;i++){
 const n=Math.ceil(blocks[i]/unit);
 const x=Math.floor(offset+i*pitch)+2, w=pitch-5, cols=n>18?3:2;
 const rows=Math.ceil(n/cols)+rand(2);
 const ht=Math.min(122,29+rows*9+rand(15)),y=166-ht;
 const [side,front,top]=tones[(i+rand(2))%4];
 const rooftop=rand(4);
 let b=rect(0,0,w,ht,front)+rect(0,0,5,ht,side)+rect(0,0,w,2,top)+rect(5,2,w-6,3,side);
 if(rooftop===0||n>9)b+=rect(5,-7,w-11,7,side)+rect(7,-7,w-14,2,top)+rect(w-11,-18,2,11,top)+rect(w-12,-19,4,3,'#ff518c','class="glint"');
 if(rooftop===1)b+=rect(10,-7,10,7,front)+rect(8,-7,14,2,top);
 if(rooftop===2)b+=rect(5,-3,13,3,side)+rect(16,4,2,ht-4,side);
 const gap=Math.floor((w-8)/cols),ww=Math.min(7,gap-3);
 const maxRows=Math.floor((ht-12)/9);
 const slots=Array.from({length:maxRows*cols},(_,z)=>z);
 for(let j=slots.length-1;j>0;j--){const k=rand(j+1);[slots[j],slots[k]]=[slots[k],slots[j]]}
 const lit=new Set(slots.slice(0,n));
 for(let j=0;j<slots.length;j++){
   const px=6+(j%cols)*gap+Math.floor((gap-ww)/2),py=9+9*Math.floor(j/cols);
   if(lit.has(j)){
     windows++;
     b+=rect(px,py,ww,5,pick(['#ffb059','#ffdc84','#ffe7a7','#ff9460']),'class="lit"');
     b+=circle(px+ww/2,py+2,8,'url(#amber)');
   }else b+=rect(px,py,ww,5,side);
 }
 city+='<g transform="translate('+x+' '+y+')"><title>'+blocks[i]+' contributions</title>'+b+'</g>';
 const hue=pick(['#fc70cf','#6a81ff','#40d1ff','#ff9557']);
 for(let j=0;j<13;j++)river+=rect(x+rand(w),168+rand(37),3+rand(15),rand(2)+1,j<Math.min(n,6)?'#ffbc6d':hue,'opacity=".'+(1+rand(7))+'"');
}
if(windows!==blocks.reduce((a,n)=>a+Math.ceil(n/unit),0))throw Error('Building capacity exceeded');
for(let x=0;x<W;x+=48)walk+=rect(x,183,4,33,'#080e27')+rect(x,183,2,30,'#2a346d');
walk+=rect(0,183,W,4,'#0b102c')+rect(0,183,W,1,'#869eff')+rect(0,198,W,2,'#111440');
for(const x of [26,312,823,1050]){
 walk+=move(x,202,rect(-3,-45,6,62,'#080f2a')+rect(-6,-7,12,26,'#080d22')+rect(-8,-54,16,12,'#0b1539')+rect(-5,-54,10,10,'#ffe1a8')+path('M-11-54h22v-3H6v-3H2v-4h-4v4h-4v3h-5Z','#0d1330')+circle(0,-50,29,'url(#amber)'));
}
walk+=rect(0,215,W,23,'#0b112f')+rect(0,215,W,2,'#7990ff')+rect(0,218,W,4,'#28336b')+rect(0,224,W,2,'#171e4f');
for(let x=10;x<W;x+=58)walk+=rect(x,216,3,8,'#101640')+rect(x+18,229,28,2,'#202953');
// Side-view eight-frame gait with diagonal footfalls, planted feet, and a counter-moving tail.
const catHead=path('M-11-14v-9h3l4 3h6l4-4h2v9l2 1v5H8v2H4v1H-8v-2h-3Z','#0b0d25')+
 path('M-10-13v-9h1l4 3h8l3-3h1v9h2v3H7v2H4v1H-7v-2h-3Z','#ffad48')+
 path('M-9-20h1v1h2v2h-3ZM4-18h1v-1h1v2H4Z','#eb6843')+
 path('M-5-19h2v3h-2Zm4 0h2v2h-2ZM-10-14h4v1h-4zm0 3h3v1h-3Z','#da6334')+
 path('M-3-11H9v2H7v1H4v1h-7Z','#ffedc5')+
 path('M-9-16h10v1h2v-1h6v5H8v1H4v-1H3v-2H1v2H0v1h-5v-1h-1v-3h-3Z','#111428')+
 path('M-5-15h5v3h-1v1h-3v-1h-1ZM4-15h4v3H7v1H5v-1H4Z','#60d4e7')+
 path('M-5-15h3v1h-2v1h-1ZM4-15h2v1H4Z','#fbffff')+
 path('M-2-14h2v3h-2zm8 0h1v3H6Z','#181532')+rect(7,-10,2,1,'#8c3e3b');
const body=path('M-16-13H0v8h-4v2h-15v-2h-2v-6h3v-2Z','#11102b')+
path('M-16-12H0v6h-5v2h-13v-2h-2v-4h3v-1h1Z','#f58a32')+
path('M-15-12h2v3h-2zm5 0h2v4h-2zm5 0h2v3h-2Z','#bf5026')+
path('M-14-6H0v1h-5v1h-9Z','#ffd292');
const scarf=path('M-9-9h12v3H-9ZM-10-9h-7v-1h-6v-3h7v1h6Z','#08bdda')+rect(-8,-9,10,1,'#83ffff');
const frame=(phase)=>{
 const stride=Math.PI*2*phase/8, bounce=phase%4===1?-1:0;
 const leg=(x,a,shade)=>{
  const off=Math.round(Math.sin(a)*3),lift=Math.max(0,Math.round(-Math.cos(a)*2));
  return move(x,-lift,path('M-2-6h5v2h'+off+'v4h-5v-3h'+(-off)+'Z',shade)+rect(off-1,-2,5,2,shade==='#ffab44'?'#ffdb92':'#b5592f'));
 };
 const tail=move(-19,-9,path('M2 2h-6V0h-3v-4h-2v-6h4v5h2v3h5Z','#ed742d')+rect(-9,-10,4,3,'#ffdd9c')+rect(-7,-4,4,2,'#ffac4b'));
 return leg(-15,stride+Math.PI,'#ad4929')+leg(-3,stride+.38,'#ad4929')+
  move(0,bounce,'<g transform="rotate('+Math.round(Math.cos(stride)*14)+' -17 -9)">'+tail+'</g>'+body+catHead+scarf)+
  leg(-15,stride,'#ffab44')+leg(-3,stride+Math.PI+.38,'#ffab44');
};
const render=animated=>{
 const sprites=animated?Array.from({length:8},(_,j)=>'<g class="step" style="animation-delay:-'+((8-j)*.08).toFixed(2)+'s">'+frame(j)+'</g>').join(''):frame(1);
 const cat='<g transform="translate(563 215)"><g class="runner"><ellipse cx="-19" cy="1" rx="38" ry="3" fill="#070d25" opacity=".8"/><g transform="scale(2.3)" shape-rendering="crispEdges">'+sprites+'</g></g></g>';
 const style=animated?`<style>
 @keyframes cross{from{transform:translateX(-615px)}to{transform:translateX(605px)}}
 @keyframes step{0%{opacity:1}12.5%,100%{opacity:0}}
 @keyframes glint{0%,100%{opacity:.3}45%{opacity:1}}
 @keyframes water{from{transform:translateX(-3px)}to{transform:translateX(3px)}}
 .runner{animation:cross 20s linear -10s infinite}.step{animation:step .64s steps(1) infinite}.glint{animation:glint 3.4s ease-in-out infinite}.river{animation:water 2.5s steps(5) alternate infinite}
 @media(prefers-reduced-motion:reduce){.runner,.river,.glint,.step{animation:none}.step{opacity:0}.step:first-child{opacity:1}}
 </style>`:'';
 return `<svg xmlns="http://www.w3.org/2000/svg" width="1080" height="238" viewBox="0 0 1080 238" role="img" aria-labelledby="title desc">
<!-- Calendar fingerprint: ${digest} -->
<title id="title">Whyne Guo · ${sum} contributions on ${active.length} active days</title>
<desc id="desc">An orange cat walks along a riverside skyline. ${legend} GitHub public calendar from ${start} to ${end}.</desc>
${style}
<defs>
 <clipPath id="frame"><rect width="1080" height="238" rx="15"/></clipPath>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#070f39"/><stop offset=".27" stop-color="#253a92"/><stop offset=".56" stop-color="#ab60dd"/><stop offset=".8" stop-color="#ff8192"/><stop offset="1" stop-color="#ffcb7d"/></linearGradient>
 <linearGradient id="water" x2="0" y2="1"><stop stop-color="#262376"/><stop offset="1" stop-color="#11173f"/></linearGradient>
 <radialGradient id="aura"><stop stop-color="#c5f7ff" stop-opacity=".8"/><stop offset="1" stop-color="#6d84ff" stop-opacity="0"/></radialGradient>
 <radialGradient id="amber"><stop stop-color="#ffe4a5" stop-opacity=".8"/><stop offset="1" stop-color="#ff7b26" stop-opacity="0"/></radialGradient>
</defs>
<g clip-path="url(#frame)">
${rect(0,0,W,168,'url(#sky)')}${stars}
${circle(622,76,84,'url(#amber)')}${circle(622,76,32,'#ffe9b7')}
<g opacity=".64">${clouds}</g>${far}${city}
${rect(0,166,W,56,'url(#water)')}<g class="river">${river}</g>${walk}${cat}
<g font-family="ui-monospace,Menlo,Consolas,monospace" font-size="19" font-weight="600">
<rect x="23" y="18" rx="1" width="9" height="12" fill="#ffc572"/>
<text x="44" y="31" fill="#fff3df">${sum} contributions<tspan fill="#b5caff"> · ${active.length} active days</tspan></text>
<text x="1056" y="31" text-anchor="end" fill="#d6e6ff" font-size="17">${fmt(start)} – ${fmt(end)}</text>
</g></g></svg>`;
};
for(const [file,animated] of [['../assets/city.svg',true],['../assets/still/city.svg',false]]){
 const dest=new URL(file,import.meta.url);
 const previous=await readFile(dest,'utf8').catch(err=>{if(err.code==='ENOENT')return '';throw err});
 const next=render(animated);
 const withoutRange=svg=>svg
   .replace(/GitHub public calendar from [0-9-]+ to [0-9-]+/, 'GitHub public calendar')
   .replace(/>[A-Z][a-z]{2} [0-9]{4} – [A-Z][a-z]{2} [0-9]{4}<\/text>/, '></text>');
 if(withoutRange(previous)!==withoutRange(next))await writeFile(dest,next);
}
console.log({start,end,contributions:sum,activeDays:active.length,windows,legend});
for(const file of ['../README.md','../variants/folded.md']){
 const dest=new URL(file,import.meta.url);
 const source=await readFile(dest,'utf8').catch(err=>{if(err.code==='ENOENT')return null;throw err});
 if(source&&source.includes('assets/city.svg')){
   const updated=source.replace(/(<img src="assets\/city\.svg"[^>]*><\/picture>\s*<br>\s*<sub>)[^<]*(<\/sub>)/,(_,a,z)=>a+legend+z);
   if(source!==updated)await writeFile(dest,updated);
 }
}
