(()=>{
  const get=id=>document.getElementById(id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link=(label,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  const duration=r=>r.days===1?'一日往返':'两天一晚';
  const photoByFile=new Map(photos.map(p=>[p.file,p]));
  const album=id=>photos.filter(p=>hasPhoto(p,id));
  const nav=(g,place)=>`https://uri.amap.com/search?keyword=${encodeURIComponent(place)}&city=${encodeURIComponent(g.city)}&src=weekendguide`;
  const routeRef=id=>`#route-${id}`;
  const dayName=day=>day===1?'12 月 12 日 · 周六':'12 月 13 日 · 周日';
  const money=(min,max)=>min===max?`¥${min}`:`¥${min}–${max}`;
  const budgetLines=g=>[['往返铁路',[g.budget.rail,g.budget.rail]],['市内交通',g.budget.local],['门票',g.budget.tickets],['餐饮与补给',g.budget.food],['住宿分摊',g.budget.room]];
  const total=g=>{const sums=budgetLines(g).reduce(([low,high],[,range])=>[low+range[0],high+range[1]],[0,0]);return money(...sums)};
  const img=(p,cls='')=>`<img class="${cls}" src="photos/${esc(p.file)}" alt="${esc(p.title)}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async">`;
  const photoButton=p=>`<button class="thumb" type="button" data-photo="${esc(p.file)}" aria-label="放大照片：${esc(p.title)}">${img(p)}<span>${esc(p.title.split(' · ').slice(-1)[0])}</span></button>`;
  const words={0:'晴',1:'大部晴',2:'局部多云',3:'阴',45:'雾',48:'雾凇',51:'零星细雨',53:'细雨',55:'较密细雨',56:'冻毛毛雨',57:'冻毛毛雨',61:'小雨',63:'中雨',65:'大雨',66:'冻雨',67:'冻雨',71:'小雪',73:'中雪',75:'大雪',77:'雪粒',80:'阵雨',81:'较强阵雨',82:'强阵雨',85:'阵雪',86:'强阵雪',95:'雷雨',96:'雷雨夹冰雹',99:'强雷雨夹冰雹'};
  const weather=g=>forecastSnapshot.sites[g.id];
  const temp=(w,i)=>`${Math.round(w.temperature_2m_min[i])}–${Math.round(w.temperature_2m_max[i])}°C`;
  const summaryWeather=(g,i)=>{const w=weather(g);return w?`${temp(w,i)}<small>${esc(words[w.weather_code[i]]||'多变')} · ${w.precipitation_sum[i]} mm</small>`:'待更新'};
  function travelMinutes(start,end){
    const value=t=>{const [h,m]=t.split(':').map(Number);return 60*h+m;};
    return value(end)-value(start);
  }
  function elapsed(start,end){
    const mins=travelMinutes(start,end);return mins<60?mins+'分':Math.floor(mins/60)+'小时'+(mins%60?mins%60+'分':'');
  }
  function summaryTravel(g){
    if(!g.timing)return esc(g.accessOut);
    const [station,a,b,c,d]=g.timing;return '去 '+elapsed(a,b)+'<small>返 '+elapsed(c,d)+' · '+esc(station)+'</small>';
  }
  function layerFor(temp){
    if(temp<=5)return '保暖打底＋抓绒或薄羽绒，外加挡风层；停留时戴围巾。';
    if(temp<=10)return '长袖打底＋抓绒或轻薄羽绒，候车与水边停留时穿上挡风外套。';
    if(temp<=15)return '长袖＋可脱的薄抓绒或针织层；步行升温时开拉链，停下时加外层。';
    return '长袖配轻外套，步行时可收起中层，傍晚再穿上。';
  }
  const hasPhoto=(p,id)=>p.city===id||(p.alsoCities||[]).includes(id);
  const photoGroups=[
    ['晨间',p=>['清晨','早晨','上午'].includes(p.period)],
    ['午间与下午',p=>['中午','午间','下午'].includes(p.period)],
    ['傍晚与夜间',p=>['傍晚','黄昏','夜间','夜景'].includes(p.period)],
    ['餐饮',p=>p.kind==='餐饮'],['购物',p=>p.kind==='购物']
  ];
  const distance=m=>(m/1000).toFixed(2)+' km';
  const extent=sections=>sections.reduce((a,s)=>a+s.m,0);
  const totalGain=sections=>sections.reduce((a,s)=>a+s.gain,0);
  const hills=new Set(['sheshan','chuzhou','hangzhou']);
  function walkGain(g){
    if(g.field.ascent)return g.field.ascent;
    return hills.has(g.id)?`模型累计约 ${totalGain(g.field.walks)} m`:'以平路为主';
  }
  function photoCollection(g){
    const list=album(g.id);
    return `<section class="chapter" id="photos-section"><div class="block-head"><h4>沿途实景相册</h4><span>${list.length} 张可放大</span></div><p class="fine">按原图的拍摄时段看风景，点开照片可见地点、时段依据和摄影来源。夜景供选景，返程时间见行程表。</p><div class="photo-tabs" aria-label="筛选照片" role="group"><button type="button" data-gallery="精选" aria-pressed="true">精选</button>${photoGroups.map(([t,test])=>`<button type="button" data-gallery="${t}" aria-pressed="false"${list.some(test)?'':' disabled'}>${t} <small>${list.filter(test).length}</small></button>`).join('')}<button type="button" data-gallery="全部" aria-pressed="false">全部 ${list.length}</button></div><div id="field-gallery" class="field-gallery" aria-live="polite"></div></section>`;
  }
  function refreshGallery(g,value='精选'){
    const available=album(g.id);
    const fresh=[...available].sort((a,b)=>Number(!!b.newPhoto)-Number(!!a.newPhoto));
    let selected=[];
    if(value==='精选'){
      for(const [label,test] of photoGroups){
        const choices=fresh.filter(p=>test(p)&&!selected.includes(p));
        const scene=choices.find(p=>p.kind==='景点')||choices.find(p=>['购物','交通','住宿'].includes(p.kind)&&/街|广场|沿岸|店外|江边|建筑|车站/.test(p.title))||choices[0];
        const pic=label==='餐饮'||label==='购物'?choices[0]:scene;
        if(pic)selected.push(pic);
      }
      for(const p of fresh)if(selected.length<6&&!selected.includes(p))selected.push(p);
    }else{
      const match=photoGroups.find(([label])=>label===value);
      selected=match?fresh.filter(match[1]):fresh;
    }
    get('field-gallery').innerHTML=selected.map(p=>`<button type="button" data-photo="${esc(p.file)}" class="field-shot">${img(p)}<span class="field-shot-caption"><small>${esc(p.period==='未确认'?'时段未详':p.period)} · ${esc(p.kind)}</small><b>${esc(p.title)}</b></span></button>`).join('');
    document.querySelectorAll('[data-gallery]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gallery===value)));
  }
  function elevationGraphic(section){
    if(!section.profile?.length)return '';
    const a=section.profile;const low=Math.floor(Math.min(...a)/20)*20;
    const high=Math.max(low+60,Math.ceil(Math.max(...a)/20)*20);
    const xy=a.map((v,i)=>`${(i/(a.length-1)*400).toFixed(1)},${(63-(v-low)/(high-low)*60).toFixed(1)}`).join(' ');
    return `<figure class="elevation"><figcaption><b>沿途地面海拔</b><span>纵轴 ${low}–${high} m · 横轴 ${distance(section.m)}</span></figcaption><svg viewBox="0 0 400 66" preserveAspectRatio="none" role="img" aria-label="${esc(section.names[0])}至${esc(section.names.at(-1))}的海拔变化"><path d="M0 3H400M0 33H400M0 63H400" stroke="#cad9c9" stroke-width="1"/><polygon points="0,63 ${xy} 400,63" fill="#b5cdb6" opacity=".6"/><polyline points="${xy}" stroke="#215d42" stroke-width="2.5" vector-effect="non-scaling-stroke" fill="none"/></svg><div><span>${esc(section.names[0])}</span><span>${esc(section.names.at(-1))}</span></div></figure>`;
  }
  function walkingMinutes(g,section,m,i){
    if(g.id==='suzhou'&&section.names[0]==='山麓牌坊')return i===0?'30–45 分':'25–40 分';
    const mountain=hills.has(g.id);
    const slow=mountain?2.5:3,fast=mountain?4:4.5;
    return Math.max(1,Math.round(m/1000/fast*60))+'–'+Math.ceil(m/1000/slow*60)+' 分';
  }
  function walkingPanel(g){
    const field=g.field; const paths=field.walks;
    const sample=distance(extent(paths));
    return `<section class="chapter" id="walk-section"><div class="block-head"><h4>步行里程与爬升</h4><span>${g.days===2?'两日合计':'一日行程'}</span></div><div class="walk-stats"><div><small>全程步行预算</small><b>${esc(field.range)} <em>km</em></b></div><div><small>地图已量路段</small><b>${sample.split(' ')[0]} <em>km</em></b></div><div><small>${field.ascent?'登山参考':hills.has(g.id)?'所量路段累计爬升':'所量路段地形'}</small><b class="walk-word">${esc(walkGain(g))}</b></div></div><p class="fine">${esc(field.scope)} 全程区间为行程预算，店内和自由逛街的步数因人而异。</p>${field.note?`<p class="walk-note">${esc(field.note)} ${field.walkSources?.map(([t,u])=>link(t,u)).join(' · ')||''}</p>`:''}
    <div class="walk-layout"><div class="table-scroll"><table class="leg-table"><thead><tr><th>步行路段</th><th>约计距离</th><th>纯走参考</th></tr></thead><tbody>${paths.flatMap(s=>s.legs.map((m,i)=>`<tr><td>${esc(s.names[i])} <span>→</span> ${esc(s.names[i+1])}</td><td>${distance(m)}</td><td>${walkingMinutes(g,s,m,i)}</td></tr>`)).join('')}</tbody></table></div><div>${paths.map(elevationGraphic).join('')}</div></div><p class="fine">纯走时间按平地每小时3–4.5公里、山地2.5–4公里估算，灵岩山台阶采用登山记录的建议时间。停拍、等灯和参观另加。海拔沿线每约 30 米取样，以三点中值平滑并过滤小于 5 米的起伏。平原城市的地面模型较难分辨桥面、台阶和楼层。 ${link('开放街图步行路网','https://routing.openstreetmap.de/about.html')} · ${link('高程数据','https://registry.opendata.aws/terrain-tiles/')} · ${link('高程署名','https://github.com/tilezen/joerd/blob/master/docs/attribution.md')} · ${link('地图纠错','https://www.openstreetmap.org/fixthemap')}</p></section>`;
  }
  function hourlyWeather(w,g){
    return `<div class="wx-hours">${w.hours.slice(0,g.days).map((hours,day)=>`<h5 class="day-caption">${dayName(day+1)} <small>日出 ${w.sunrise[day].slice(11)} · 日落 ${w.sunset[day].slice(11)}</small></h5><div class="table-scroll"><table><thead><tr><th>时刻</th><th>气温 / 体感</th><th>雨量 / 概率</th><th>风 / 阵风</th><th>穿衣参考</th></tr></thead><tbody>${hours.map(h=>`<tr><th>${String(h.hour).padStart(2,'0')}:00</th><td>${h.temp.toFixed(1)}° / <b>${h.feels.toFixed(1)}°</b></td><td>${h.rain} mm / ${h.chance}%</td><td>${Math.round(h.wind)} / ${Math.round(h.gust)} km/h</td><td>${esc(h.feels<=5?'抓绒或薄羽绒，外加挡风层':h.feels<=10?'长袖加抓绒，停下时加外套':h.feels<=15?'长袖加可脱薄外套':'轻外套可收进背包')}${h.rain>=0.2?'，带雨具':''}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div>`;
  }
  function dishMenu(g){
    const rows=g.field.meals;
    const pics=album(g.id).filter(p=>p.kind==='餐饮');
    return `<h5 class="day-caption">单道菜多少钱</h5><div class="table-scroll"><table class="dish-table"><thead><tr><th>菜品 / 门店</th><th>单价与份量</th><th>价格出处</th></tr></thead><tbody>${rows.map(([name,dish,price,note,url])=>`<tr><th>${esc(dish)}<small>${esc(name)}</small></th><td><strong>${esc(price)}</strong></td><td>${esc(note)} ${link('查看记录',url)}</td></tr>`).join('')}</tbody></table></div>${g.field.restaurantPhotos?.length?'<p class="fine">'+g.field.restaurantPhotos.map(([t,u])=>link(t,u)).join(' · ')+'</p>':''}${pics.length?`<div class="menu-images">${pics.map(photoButton).join('')}</div>`:''}`;
  }
  function platformShares(g){
    const entries=[...g.field.social];const social=g.social;
    if(!entries.some(x=>x.url===social.douyin)){
      entries.push({platform:'抖音',kind:/\/video\/\d+/.test(social.douyin)?'视频':'关键词搜索',title:social.douyinTitle||'路线实拍',url:social.douyin,status:''});
    }
    return `<section class="chapter social-section" id="social-section"><h4>小红书笔记与抖音视频</h4><div class="table-scroll"><table class="share-table"><thead><tr><th>平台 / 类型</th><th>内容与链接</th></tr></thead><tbody>${entries.map(o=>`<tr><th>${esc(o.platform)}<small>${esc(o.kind)}</small></th><td>${link(o.title,o.url)}<small>${esc(o.status||'')} ${o.source&&o.source!==o.url?link('公开出处',o.source):''}</small></td></tr>`).join('')}</tbody></table></div><p class="fine">看近期现场 ${link('小红书目的地搜索',social.xhs)} · ${link('抖音目的地搜索','https://www.douyin.com/search/'+encodeURIComponent(g.city+' '+g.name+' 周末旅行'))}。${xhsLinks.filter(x=>x.slug===g.id&&['步行路线','沿途美食','逛街购物'].includes(x.title)).map(x=>link('小红书搜'+x.title,x.url)).join(' · ')} 原作者拍摄季节和线路长度可能不同。</p></section>`;
  }

  const groupList=['全部','上海本地','江苏','浙江','安徽'];
  let filter='全部',active,map,lightbox=[],photoIndex=0;
  const cover=g=>photoByFile.get(g.cover)||album(g.id)[0];
  function renderOverview(){
    const list=routes.filter(g=>filter==='全部'||g.province===filter);
    get('filters').innerHTML=groupList.map(value=>`<button type="button" data-filter="${value}" aria-pressed="${value===filter}">${value}</button>`).join('');
    get('filter-count').textContent=`${list.length} 条路线`;
    get('comparison').innerHTML=list.map(g=>`<tr><th scope="row"><small>${esc(g.province)} · ${esc(g.city)}</small><a href="${routeRef(g.id)}">${esc(g.name)}</a></th><td>${duration(g)}<small>${esc(g.intensity)}</small></td><td>${summaryTravel(g)}</td><td><a href="${routeRef(g.id)}/walk">${esc(g.field.range)} km</a><small>${esc(walkGain(g))}</small></td><td>${summaryWeather(g,0)}</td><td>${summaryWeather(g,1)}</td><td class="amount">${total(g)}</td></tr>`).join('');
    get('cards').innerHTML=list.map(g=>`<a class="route-card" href="${routeRef(g.id)}"><div class="card-photo">${img(cover(g))}<span>${duration(g)}</span></div><div class="card-copy"><div class="card-meta">${esc(g.province)} · ${esc(g.city)} <i></i> ${esc(g.intensity)}</div><h3>${esc(g.name)}</h3><p>${esc(g.theme)}</p></div></a>`).join('');
  }
  function weatherPanel(g){
    const w=weather(g);
    if(!w) return '<p>此点位预报暂缺，请出发前核对当地气象台。</p>';
    const rows=w.time.map((date,i)=>`<tr><th>${dayName(i+1)}${g.days===1&&i===1?'<small>改期参考</small>':''}</th><td><strong>${temp(w,i)}</strong><small>${esc(words[w.weather_code[i]]||'多变')}</small></td><td>${w.precipitation_sum[i]} mm<small>最高降水概率 ${w.precipitation_probability_max[i]}%</small></td><td>${Math.round(w.wind_speed_10m_max[i])} km/h</td></tr>`).join('');
    const [lat,lon]=g.coord;
    const forecastURL=`https://open-meteo.com/en/docs?latitude=${lat}&longitude=${lon}&daily=temperature_2m_max,temperature_2m_min,precipitation_sum&timezone=Asia%2FShanghai`;
    return `<section class="chapter" id="weather-section"><div class="block-head"><h4>天气、穿衣与随身物品</h4></div>
    <div class="wx-grid"><div><div class="table-scroll"><table class="wx-table"><thead><tr><th>出行日</th><th>气温</th><th>预计雨量</th><th>最大风速</th></tr></thead><tbody>${rows}</tbody></table></div><p class="fine">目的地附近预报取自 ${link('Open-Meteo',forecastURL)}，查询于 ${esc(forecastSnapshot.displayTime)}（北京时间）。</p></div>
    <div class="outfit"><h5>出门怎么穿</h5><p><strong>07:00 体感 ${w.hours[0][0].feels.toFixed(1)}°C</strong> · ${layerFor(w.hours[0][0].feels)}</p><p>${esc(g.weatherGear)}</p><h5>装进包里</h5><ul class="pack-list">${g.pack.map(x=>`<li><label><input type="checkbox"> <span>${esc(x)}</span></label></li>`).join('')}</ul></div></div>
    ${hourlyWeather(w,g)}<div class="local-note"><b>遇雨怎么改</b><p>${esc(g.rainPlan)}</p></div>${g.special?`<p class="special">${esc(g.special)}</p>`:''}</section>`;
  }
  function schedule(g){
    return Array.from({length:g.days},(_,i)=>`<h5 class="day-caption">${dayName(i+1)}</h5><table class="picture-schedule"><caption class="sr">${esc(g.name)}第${i+1}天分时行程</caption><thead><tr><th>时间</th><th>地点与安排</th><th>沿途实景</th></tr></thead><tbody>${g.plan.filter(row=>row[0]===i+1).map(([,time,place,action,keyword,files])=>`<tr><th class="time" scope="row">${esc(time)}</th><td><strong>${esc(place)}</strong><p>${esc(action)}</p>${keyword?link('高德地图',nav(keyword.startsWith('上海')?{city:'上海'}:g,keyword)):''}</td><td class="pic-cell"><div>${files.map(file=>photoByFile.get(file)).filter(Boolean).map(photoButton).join('')}</div></td></tr>`).join('')}</tbody></table>`).join('');
  }
  function transitTickets(g){
    const stamp=g.timing?`<div class="trip-clock"><span>按逐站表计时</span><b>去 ${g.timing[1]}–${g.timing[2]} · ${elapsed(g.timing[1],g.timing[2])}</b><b>返 ${g.timing[3]}–${g.timing[4]} · ${elapsed(g.timing[3],g.timing[4])}</b></div>`:'';
    const rail=g.rail.length?`<div class="table-scroll"><table class="rail-table"><thead><tr><th>日期 / 车次</th><th>区间</th><th>发车–到站</th><th>车程</th><th>二等座/人</th></tr></thead><tbody>${g.rail.map(([date,train,stations,time,length,fare,url])=>`<tr><th>${esc(date)}<small>${link(train,url)}</small></th><td>${esc(stations)}</td><td class="clock">${esc(time)}</td><td>${esc(length)}</td><td>¥${esc(fare)}</td></tr>`).join('')}</tbody></table></div><p class="fine">以上为指定日期查询示例，余票和最终成交价以 ${link('铁路 12306','https://www.12306.cn/')} 为准。购票请核对站名。</p>`:'<p class="fine">上海市内地铁与公交按程付费，无需提前订高铁票。</p>';
    return `<section class="chapter" id="tickets-section"><h4>交通、订票与预算</h4>${stamp}<div class="connections transport"><p><b>去程 · ${esc(g.accessOut)}</b>${esc(g.outward)}</p><p><b>回程 · ${esc(g.accessBack)}</b>${esc(g.back)}</p></div>${rail}
    <div class="table-scroll"><table class="fare-table"><thead><tr><th>景点 / 交通</th><th>票种和参考价</th><th>怎么订、留多久</th></tr></thead><tbody>${g.tickets.map(([name,price,note,url])=>`<tr><th>${link(name,url)}</th><td>${esc(price)}</td><td>${esc(note)}</td></tr>`).join('')}</tbody></table></div>
    <div class="budget-strip">${budgetLines(g).map(([name,range])=>`<div><small>${name}</small><b>${money(...range)}</b></div>`).join('')}<div class="total"><small>全程人均估算</small><b>${total(g)}</b></div></div>
    <p class="fine">人均预算包含表内交通、当日餐饮和所列门票。住宿按两人一间分摊。加点、购物、自费展览及单住补差另计。</p></section>`;
  }
  function practicalSection(g){
    return `<section id="food-section" class="chapter"><h4>吃饭、逛街与住宿</h4><div class="table-scroll"><table class="meal-table"><thead><tr><th>餐次</th><th>餐厅与点单</th><th>价格参考</th></tr></thead><tbody>${g.meals.map(([when,name,desc,price,url])=>`<tr><th>${esc(when)}</th><td><strong>${esc(name)}</strong><p>${esc(desc)}</p>${link('位置',nav(g,name))}</td><td>${esc(price)}<small>${link('价格来源',url)}</small></td></tr>`).join('')}</tbody></table></div>
    ${dishMenu(g)}<table class="shop-stay"><tbody><tr><th>购物</th><td><strong>${esc(g.shop[0])}</strong><p>${esc(g.shop[1])}</p>${link('地点与资料',g.shop[2])} ${g.shopGallery?link(...g.shopGallery):''}<div class="shopping-photos">${g.shopPhotos.map(file=>photoByFile.get(file)).filter(Boolean).map(photoButton).join('')}</div></td></tr>
    <tr><th>住宿</th><td><strong>${esc(g.stay[0])}</strong><p>${esc(g.stay[1])} ${esc(g.stay[2])}</p>${link('查看住宿',g.stay[3])}</td></tr></tbody></table></section>`;
  }
  function createMap(g){
    const points=g.mapPoints;
    if(!window.L||!points.length){get('interactive-map').hidden=true;return;}
    map=L.map('interactive-map',{scrollWheelZoom:false,attributionControl:true});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'}).addTo(map);
    map.zoomControl.setPosition('topright');
    const latLngs=points.map(p=>[p.lat,p.lon]);
    L.polyline(latLngs,{color:'#114f36',weight:3,dashArray:'5 7',opacity:.85}).addTo(map);
    const paths=g.field.walks.flatMap(s=>s.line?.length?[s.line]:[]);
    paths.forEach(line=>L.polyline(line,{color:"#b65d2b",weight:4,opacity:.94}).addTo(map));
    const markers=points.map((p,i)=>L.marker([p.lat,p.lon],{title:p.label,icon:L.divIcon({className:'geo-pin',html:`<b>${i+1}</b>`,iconSize:[27,27],iconAnchor:[13,13]})}).addTo(map).bindPopup(`<strong>${esc(p.label)}</strong><br>${link('打开高德地图',nav(g,p.label))}`));
    const bounds=L.latLngBounds([...latLngs,...paths.flat()]);map.fitBounds(bounds,{padding:[29,24],maxZoom:15});L.control.scale({imperial:false}).addTo(map);
    get('map-legend').onclick=e=>{const b=e.target.closest('[data-mark]');if(b){const marker=markers[Number(b.dataset.mark)];map.setView(marker.getLatLng(),Math.max(map.getZoom(),15));marker.openPopup();}};
    get('map-reset').onclick=()=>map.fitBounds(bounds,{padding:[29,24],maxZoom:15});
  }
  function renderRoute(g){
    if(map){map.remove();map=null;}
    active=g;get('route-select').value=g.id;
    const pictures=album(g.id);
    get('route-content').innerHTML=`<div class="trip-heading"><div class="card-meta">${esc(g.province)} · ${esc(g.city)} <i></i> ${duration(g)} <i></i> ${esc(g.intensity)}</div><h3>${esc(g.name)}</h3><p>${esc(g.theme.replace(/[。！]$/,''))}。${esc(g.walk.replace(/[。！]$/,''))}。</p></div>
    <nav class="chapter-nav" aria-label="本路线章节"><a href="${routeRef(g.id)}/photos">分时相册</a><a href="${routeRef(g.id)}/walk">里程与爬升</a><a href="${routeRef(g.id)}/weather">天气与清单</a><a href="${routeRef(g.id)}/map">地图</a><a href="${routeRef(g.id)}/plan">逐时图文</a><a href="${routeRef(g.id)}/tickets">订票与预算</a><a href="${routeRef(g.id)}/food">吃住购</a><a href="${routeRef(g.id)}/social">笔记与视频</a></nav>
    ${photoCollection(g)}${walkingPanel(g)}${weatherPanel(g)}
    <section id="map-section" class="chapter"><div class="block-head"><h4>行程地图</h4><button class="text-button" type="button" id="map-reset">查看全图</button></div><div class="map-layout"><div id="interactive-map" aria-label="${esc(g.city)}主要游览点地图"></div><ol id="map-legend" class="map-legend">${g.mapPoints.map((p,i)=>`<li><button type="button" data-mark="${i}"><b>${i+1}</b>${esc(p.label)}</button>${link('导航',nav(g,p.label))}</li>`).join('')}</ol></div><p class="fine">橙色实线是上表已量的步行路段，绿色虚线只标游览顺序。实际步行、换乘和每一站的位置可点「高德地图」查看。</p></section>
    <section id="plan-section" class="chapter"><div class="block-head"><h4>逐站行程与照片</h4><span>${pictures.length} 张地点与菜式实景</span></div>${schedule(g)}</section>
    ${transitTickets(g)}${practicalSection(g)}${platformShares(g)}
    <details class="album-details"><summary>看本路线全部 ${pictures.length} 张图</summary><div class="photo-strip">${pictures.map(photoButton).join('')}</div></details>
    <details class="references"><summary>交通、景区与地图依据</summary><div>${g.sources.map(([n,u])=>link(n,u)).join(' ')}${g.mapPoints.map(p=>link(p.label+'坐标',p.source)).join(' ')}</div></details>`;
    refreshGallery(g);createMap(g);
  }
  function showPhoto(i){
    photoIndex=(i+lightbox.length)%lightbox.length;const p=lightbox[photoIndex];
    get('viewer-image').src=`photos/${p.file}`;get('viewer-image').alt=p.title;
    get('viewer-count').textContent=`${photoIndex+1} / ${lightbox.length}`;
    get('viewer-caption').innerHTML=`<strong>${esc(p.title)}</strong><small>${esc(p.spot)} · ${esc(p.period)} · ${esc(p.timeEvidence)}</small><small>摄影 ${esc(p.author)} · ${link(p.license,p.licenseUrl)} · ${link('原图',p.source)}</small>`;
  }
  function selectHash(scroll){
    const [routeHash,chapter]=location.hash.split('/');
    const g=routes.find(r=>routeRef(r.id)===routeHash);
    if(g){
      if(active!==g)renderRoute(g);
      const target=chapter?get(chapter+'-section'):get('details');
      if(scroll&&target)target.scrollIntoView({block:'start'});
    }
    else if(!active)renderRoute(routes[0]);
  }
  const viewer=get('viewer');document.addEventListener('click',event=>{
    const choice=event.target.closest('[data-gallery]');
    if(choice){refreshGallery(active,choice.dataset.gallery);return;}
    const picture=event.target.closest('[data-photo]');
    if(picture){lightbox=album(active.id);showPhoto(lightbox.findIndex(p=>p.file===picture.dataset.photo));viewer.showModal();return;}
    const anchor=event.target.closest('a[href^="#route-"]');if(anchor&&anchor.hash===location.hash)selectHash(true);
  });
  get('viewer-close').onclick=()=>viewer.close();get('viewer-prev').onclick=()=>showPhoto(photoIndex-1);get('viewer-next').onclick=()=>showPhoto(photoIndex+1);
  viewer.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showPhoto(photoIndex-1);if(e.key==='ArrowRight')showPhoto(photoIndex+1);});
  get('filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(b){filter=b.dataset.filter;renderOverview();get('filters').querySelector('[aria-pressed="true"]').focus({preventScroll:true});}};
  get('route-select').innerHTML=groupList.slice(1).map(p=>`<optgroup label="${p}">${routes.filter(g=>g.province===p).map(g=>`<option value="${g.id}">${esc(g.city+' · '+g.name)}</option>`).join('')}</optgroup>`).join('');
  get('route-select').onchange=e=>{location.hash=routeRef(e.target.value);};
  get('scope').textContent=`${routes.length} 条路线，${photos.length} 张实景照片。上海 3 条本地线，江苏、浙江、安徽各选 3 座城市。点路线名看分时相册、线路地图和行程。步行预算含当天逛街，累计爬升按已标出的山路估算。`;
  get('credits').innerHTML=photos.map(p=>`<li>${esc(p.title)} · ${esc(p.author)} · ${link(p.license,p.licenseUrl)} · ${link('来源',p.source)}</li>`).join('');
  renderOverview();selectHash(true);window.addEventListener('hashchange',()=>selectHash(true));
})();
