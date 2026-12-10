(()=> {
 const get = id => document.getElementById(id);
 const esc = value => String(value).replace(/[&<>"']/g, char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
 const link = (label,url) => `<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
 const duration = route => route.days===1?'一日往返':'两天一晚';
 const album = id => photos.filter(photo=>photo.city===id);
 const img = photo=>`<img src="photos/${esc(photo.file)}" alt="${esc(photo.title)}" width="${photo.width}" height="${photo.height}" loading="lazy">`;
 const routeRef = route => `#route-${route.id}`;
 const renderCards = filter => {
   const listed=routes.filter(route=>filter==='all'||filter==='local'&&route.local||filter==='rail'&&!route.local||filter==='overnight'&&route.days===2);
   get('cards').innerHTML=listed.map(route=>`<a class="route-card" href="${routeRef(route)}">
    <div class="card-photo">${img(album(route.id)[0])}<span>${duration(route)}</span></div>
    <div class="card-copy"><div class="card-meta"><span>${esc(route.place)}</span><i></i><span>${esc(route.intensity)}</span></div>
    <h3>${esc(route.name)}</h3><p>${esc(route.theme)}</p></div></a>`).join('');
   get('filter-count').textContent=`显示 ${listed.length} 条路线`;
 };
 document.querySelector('.filters').addEventListener('click',event=>{
   const button=event.target.closest('button'); if(!button)return;
   document.querySelectorAll('[data-filter]').forEach(item=>item.setAttribute('aria-pressed',String(item===button)));
   renderCards(button.dataset.filter);
 });
 get('comparison').innerHTML=routes.map(route=>`<tr><th scope="row"><a href="${routeRef(route)}">${esc(route.name)}</a></th><td>${duration(route)}</td><td>${esc(route.time)}</td><td>${esc(route.from)}</td><td>${esc(route.terrain)}</td></tr>`).join('');
 get('route-picks').innerHTML=routes.map(route=>`<a href="${routeRef(route)}" data-id="${route.id}">${esc(route.name)}</a>`).join('');
 const renderRoute = route => {
   const pictures=album(route.id);
   const dayRows=Array.from(new Set(route.plan.map(row=>row[0]))).map(day=>`<tbody>
   <tr class="day-row"><th scope="rowgroup" colspan="3">${day} <span>${day==='周六'?'DAY 1':'DAY 2'}</span></th></tr>
   ${route.plan.filter(row=>row[0]===day).map(([,time,place,action])=>`<tr><th scope="row" class="clock">${esc(time)}</th><td class="plan-place">${esc(place)}</td><td>${esc(action)}</td></tr>`).join('')}</tbody>`).join('');
   const social=xhsLinks.filter(record=>record.slug===route.id);
   document.querySelectorAll('.route-picks a').forEach(a=>{if(a.dataset.id===route.id)a.setAttribute('aria-current','true');else a.removeAttribute('aria-current')});
   get('route-content').innerHTML=`
   <div class="trip-heading"><div class="card-meta">${esc(route.place)} <i></i> ${duration(route)}</div><h3>${esc(route.name)}</h3><p>${esc(route.intro)}</p></div>
   <div class="gallery">${pictures.map(photo=>`<figure>${img(photo)}<figcaption>${esc(photo.title)}</figcaption></figure>`).join('')}</div>
   <section class="route-map"><div class="route-head"><h4>路线示意</h4><span>${esc(route.walk)}</span></div>
   <ol aria-label="沿途站点顺序">${route.stops.map(stop=>`<li>${esc(stop)}</li>`).join('')}</ol>
   <div class="connections"><p><b>去程</b>${esc(route.outward)}</p><p><b>回程</b>${esc(route.back)}</p></div></section>
   <div class="trip-grid"><section><div class="block-head"><h4>分时行程</h4><span>${duration(route)}</span></div>
   <table class="schedule"><caption class="sr">${esc(route.name)}分时行程</caption><thead><tr><th>建议时间</th><th>在哪儿</th><th>怎么安排</th></tr></thead>${dayRows}</table>
   <p class="fine">时间段为行程估算。${route.local?'市内起止点见表，另计从家出发的时间。':'高铁车次、余票以出发日铁路 12306 为准。'}</p></section>
   <section><div class="block-head"><h4>吃住购玩</h4></div>
   <table class="practical"><caption class="sr">沿途餐饮、购物、游玩与住宿建议</caption><thead><tr><th>类别</th><th>地点与建议</th></tr></thead><tbody>
   ${practical[route.id].map(([key,title,desc,source,url])=>`<tr><th scope="row">${key}</th><td><strong>${esc(title)}</strong><p>${esc(desc)}</p>${link(source,url)}</td></tr>`).join('')}</tbody></table>
   <p class="fine">住宿供选区参考，房价与空房请按入住日查询。</p></section></div>
   <div class="local-note"><b>行前留意</b><p>${esc(route.tip)}</p></div>
   <section class="redbook"><div><h4>小红书搜索</h4><p>按主题打开站内结果，部分内容需登录。</p></div><div class="social-links">${social.map(entry=>link(entry.title==='搜这篇笔记'?`笔记标题 · ${entry.note_context||'按篇名搜索'}`:entry.title,entry.url)).join('')}</div></section>
   <details class="references"><summary>交通、景区与订票来源</summary><div>${route.sources.map(([name,url])=>link(name,url)).join('')}${route.local?'':link('铁路 12306','https://www.12306.cn/')}</div></details>`;
 };
 const first=routes[0];let active;
 const selectRoute = (scroll=false)=>{
   const target=routes.find(route=>routeRef(route)===location.hash);
   if(!active||target&&active!==target){active=target||first;renderRoute(active);}
   if(target&&scroll)get('details').scrollIntoView({block:'start',behavior:'instant'});
 };
 document.addEventListener('click',event=>{
   const anchor=event.target.closest('a[href^="#route-"]');
   if(anchor&&anchor.hash===location.hash)get('details').scrollIntoView({block:'start'});
 });
 window.addEventListener('hashchange',()=>selectRoute(true));
 get('credits').innerHTML=photos.map(photo=>`<li><span>${esc(photo.title)} · ${esc(photo.author)}</span> ${link(photo.license,photo.licenseUrl)} ${link('原图',photo.source)}</li>`).join('');
 renderCards('all');selectRoute(true);
})();
