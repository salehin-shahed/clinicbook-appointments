let doc=0,treat=0,day=0,time='';const $=id=>document.getElementById(id);
function render(){ $('docs').innerHTML=DOCS.map((d,i)=>`<button class="${i===doc?'sel':''}" onclick="doc=${i};render()"><b>${d.n}</b><br>${d.r}</button>`).join('');
$('treats').innerHTML=TREATS.map((t,i)=>`<button class="${i===treat?'sel':''}" onclick="treat=${i};render()"><b>${t.n}</b><br>£${t.p} · ${t.d} min</button>`).join('');
$('days').innerHTML=[...Array(14)].map((_,i)=>{const d=new Date(Date.now()+i*864e5);return `<button class="${i===day?'sel':''}" onclick="day=${i};time='';render()">${d.toLocaleDateString('en-GB',{weekday:'short',day:'numeric',month:'short'})}</button>`}).join('');
$('slots').innerHTML=TIMES.map((t,i)=>{const booked=(day*3+i+doc)%5===0;return `<button ${booked?'disabled':''} class="${t===time?'sel':''}" onclick="time='${t}';render()">${t}${booked?' · full':''}</button>`}).join('');
const mine=JSON.parse(localStorage.getItem('clinicbook')||'[]');
$('mine').innerHTML=mine.length?mine.map((b,i)=>`<p><b>${b.ref}</b> ${b.doc} · ${b.treat} · ${b.date} ${b.time} <button onclick="cancelB(${i})">Cancel</button></p>`).join(''):'<p>No bookings yet.</p>';}
function cancelB(i){const m=JSON.parse(localStorage.getItem('clinicbook')||'[]');m.splice(i,1);localStorage.setItem('clinicbook',JSON.stringify(m));render();}
$('book').onclick=()=>{if(!time||!$('name').value.trim()||!$('phone').value.trim()){$('msg').textContent='Please pick a time and add your name and phone.';return;}
const d=new Date(Date.now()+day*864e5),ref='CB-'+Math.random().toString(36).slice(2,7).toUpperCase();
const m=JSON.parse(localStorage.getItem('clinicbook')||'[]');m.push({ref,doc:DOCS[doc].n,treat:TREATS[treat].n,date:d.toDateString(),time});localStorage.setItem('clinicbook',JSON.stringify(m));
$('msg').textContent='Booked! Reference '+ref+' — '+DOCS[doc].n+', '+d.toDateString()+' '+time;render();};
render();
