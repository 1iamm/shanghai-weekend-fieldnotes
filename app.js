(()=>{
  const get=id=>document.getElementById(id);
  const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const link=(label,url)=>`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(label)}</a>`;
  const duration=r=>r.days===1?'一日往返':'两天一晚';
  const photoByFile=new Map(photos.map(p=>[p.file,p]));
  const album=id=>photos.filter(p=>p.city===id||(p.alsoCities||[]).includes(id));
  const nav=(g,place)=>`https://uri.amap.com/search?keyword=${encodeURIComponent(place)}&city=${encodeURIComponent(g.city)}&src=weekendguide`;
  const routeRef=id=>`#route-${id}`;
  const dayName=day=>day===1?'12 月 12 日 · 周六':'12 月 13 日 · 周日';
  const money=(min,max)=>min===max?`¥${min}`:`¥${min}–${max}`;
  const budgetLines=g=>[['往返铁路',[g.budget.rail,g.budget.rail]],...(g.rail.length?[['上海往返接驳',g.home.shCost],['目的地交通',g.budget.local]]:[['上海交通全程',g.home.shCost]]),['门票',g.budget.tickets],['餐饮与补给',g.budget.food],['住宿分摊',g.budget.room]];
  const total=g=>{const sums=budgetLines(g).reduce(([low,high],[,range])=>[low+range[0],high+range[1]],[0,0]);return money(...sums)};
  const img=(p,cls='')=>`<img class="${cls}" src="photos/${esc(p.file)}" alt="${esc(p.title)}" width="${p.width}" height="${p.height}" loading="lazy" decoding="async">`;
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
  const markerLabel=p=>p.role==='origin'?'沪':p.role==='station'?'站':p.node+1;
  function rainWindow(g){
    const rule=g.wxEdit;if(!rule)return '';
    const days=weather(g).hours;
    const cells=days.map((hs,i)=>`<tr><th>${i===0?'周六 12 日':'周日 13 日'}</th>${hs.filter(h=>h.hour>=9&&h.hour<=18).map(h=>`<td class="${h.rain>=1?'wet':h.rain>0?'drops':'dry'}"><b>${h.rain.toFixed(1)}</b><small>${h.chance}%</small></td>`).join('')}</tr>`).join('');
    const sunday=days[1].filter(h=>h.hour>=9&&h.hour<12);
    const mm=sunday.reduce((sum,h)=>sum+h.rain,0);
    const needRest=mm>=1;
    const sunAdvice=needRest?(hills.has(g.id)||g.id==='suzhou'?'若改周日，上午山路取消，待雨停且石阶干燥才走山脚短段。':'若改周日，上午先选室内。午饭后按实时雷达与现场路况决定是否走短段。'):'若改周日，出发前再核当地当天的逐时雨量。';
    return `<section class="chapter rain-window" id="rain-section"><div class="block-head"><h4>哪段时间适合走</h4><span>12 月 12–13 日 · 目的地逐小时预报</span></div><p><b>周六计划　</b>${esc(rule.walk)}</p><p>${esc(rule.why)}</p><div class="table-scroll"><table class="rain-strip"><thead><tr><th>北京时间</th>${Array.from({length:10},(_,i)=>`<th>${i+9}–${i+10}时</th>`).join('')}</tr></thead><tbody>${cells}</tbody></table></div><p class="fine">上排为该小时降水量（毫米），小字为降水概率。0.0 毫米时仍可能有降雨概率。${esc(forecastSnapshot.displayTime)} 查询。${link('预报数据与小时口径','https://open-meteo.com/en/docs')}</p><h5>到场雨比预报早，按下面的时间走</h5><table class="rain-backup"><tbody>${rule.wet.map(([t,a])=>`<tr><th>${esc(t)}</th><td>${esc(a)}</td></tr>`).join('')}</tbody></table><p class="walk-note">${esc(rule.light)}</p><p class="fine"><b>周日改期参考</b>　09:00–12:00 预报累计 ${mm.toFixed(1)} 毫米。${sunAdvice} 跨城行程需重查周日车次。</p></section>`;
  }

  function rangeTime(pair){
    const fmt=m=>m<60?m+'分':Math.floor(m/60)+'小时'+(m%60?m%60+'分':'');
    return pair[0]===pair[1]?fmt(pair[0]):fmt(pair[0])+'–'+fmt(pair[1]);
  }
  const statusName=['去返均在3小时内','部分接驳接近3小时','至少一程超过3小时'];
  function summaryTravel(g){
    const h=g.home;
    return `<a href="${routeRef(g.id)}/access">去 ${rangeTime(h.out)}</a><small>返 ${rangeTime(h.back)}</small><small class="clock-grade grade-${h.grade}">${statusName[h.grade]}</small>`;
  }
  function homeLead(g){
    const h=g.home;
    return `<div class="home-head"><div><small>爱国路站出发</small><b>${esc(h.leave)}</b></div><div><small>抵首站 · ${esc(h.site)}</small><b>${esc(h.firstAt)}</b></div><div><small>${g.days===2?'周日':'当天'}预计回到爱国路站</small><b>${esc(h.eta.join('–'))}</b></div><div><small>上海端公共交通 / 人</small><b>${money(...h.shCost)}</b></div></div>`;
  }
  function accessPanel(g){
    const h=g.home;
    const fares=h.legs.map(([when,start,path,fare,whenNote])=>`<tr><th scope="row">${esc(when)}<small>${esc(start)}</small></th><td>${esc(path)}<small>${esc(whenNote)}</small></td><td>${esc(fare)}</td></tr>`).join('');
    const sources=(h.sources||[]).map(([n,u])=>link(n,u)).join(' · ');
    const tax=h.taxi,alt=h.alt;
    const alternative=alt?`<details class="taxi-note"><summary>想晚出门，可改从上海站坐 ${esc(alt.train)}</summary><p>按地铁到上海站、提前30分钟进国铁安检口测算，约 ${esc(alt.depart)} 从爱国路站出发。${esc(alt.train)} 的铁路时段为 ${esc(alt.time)}，同一目的地车站到达。去程地铁＋二等座约 ¥${5+alt.price}/人，主行程为 ¥${h.metroFare+alt.oldFare}/人。</p><p class="fine">沿用同样的目的地接驳，首站预计 ${esc(alt.arrive)} 到达，比主行程晚 ${alt.shift} 分钟。选这一班应相应缩短午前游览，其余逐站表仍列主行程。${link('所选日期的车次与票价',alt.url)}</p></details>`:'';

    return `<section id="access-section" class="chapter access-panel"><div class="block-head"><h4>从爱国路站出发</h4><span class="clock-grade grade-${h.grade}">${statusName[h.grade]}</span></div>${homeLead(g)}
    <div class="table-scroll"><table class="home-segments"><thead><tr><th>行程</th><th>接驳怎么走</th><th>单程 / 人</th></tr></thead><tbody>${fares}</tbody></table></div><p class="home-bound"><b>爱国路站到首个游玩点</b> ${rangeTime(h.out)}　<b>末个游玩点到爱国路站</b> ${rangeTime(h.back)}。</p><p class="fine">${esc(h.note)}</p>${h.firstTip?`<p class="walk-note">${esc(h.firstTip)}</p>`:''}
    ${tax?`<details class="taxi-note"><summary>早班车也可打车到${esc(h.hub)} · 约 ¥${tax.base}–${tax.high}/车</summary><p>以爱国路站附近上车估算，路网约 ${tax.km} 公里。从爱国路站附近叫车到铁路安检入口按 ${tax.padded[0]}–${tax.padded[1]} 分钟预留，另留该车次的安检与候车时间。按此方案可在 ${tax.leave} 左右从站旁叫车。两人同乘，接驳约 ¥${Math.floor(tax.base/2)}–${Math.ceil(tax.high/2)}/人。</p><p class="fine">价格按白天普通巡游车和较高起步价车型、0–8分钟低速等候测算。网约车看下单时报价，实时堵车、绕行和路桥费另计。${link('上海市交通委运价','https://jtw.sh.gov.cn/czqcyj/20180605/0010-10460.html')} · ${link('开放街图公路路由','https://routing.openstreetmap.de/about.html')}</p></details>`:''}
    ${alternative}<p class="fine">${sources}</p></section>`;
  }
  function stopCommute(s){
    if(!s.access)return '';
    return `<div class="station-sequence"><b>${esc(s.accessTitle)}</b><ol>${s.access.map(([t,n])=>`<li><time>${esc(t)}</time><span>${esc(n)}</span></li>`).join('')}</ol></div>`;
  }

  function layerFor(temp){
    if(temp<=5)return '保暖打底＋抓绒或薄羽绒，外加挡风层；停留时戴围巾。';
    if(temp<=10)return '长袖打底＋抓绒或轻薄羽绒，候车与水边停留时穿上挡风外套。';
    if(temp<=15)return '长袖＋可脱的薄抓绒或针织层；步行升温时开拉链，停下时加外层。';
    return '长袖配轻外套，步行时可收起中层，傍晚再穿上。';
  }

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
    return `<section class="chapter" id="walk-section"><div class="block-head"><h4>步行里程与爬升</h4><span>${g.days===2?'两日合计':'一日行程'}</span></div><div class="walk-stats"><div><small>目的地活动步行</small><b>${esc(field.range)} <em>km</em></b></div><div><small>地图已量路段</small><b>${sample.split(' ')[0]} <em>km</em></b></div><div><small>${field.ascent?'登山参考':hills.has(g.id)?'所量路段累计爬升':'所量路段地形'}</small><b class="walk-word">${esc(walkGain(g))}</b></div></div><p class="fine">${esc(field.scope)} 全程区间为行程预算，店内和自由逛街的步数因人而异。</p>${field.note?`<p class="walk-note">${esc(field.note)} ${field.walkSources?.map(([t,u])=>link(t,u)).join(' · ')||''}</p>`:''}
    <div class="walk-layout"><div class="table-scroll"><table class="leg-table"><thead><tr><th>步行路段</th><th>约计距离</th><th>纯走参考</th></tr></thead><tbody>${paths.flatMap(s=>s.legs.map((m,i)=>`<tr><td>${esc(s.names[i])} <span>→</span> ${esc(s.names[i+1])}</td><td>${distance(m)}</td><td>${walkingMinutes(g,s,m,i)}</td></tr>`)).join('')}</tbody></table></div><div>${paths.map(elevationGraphic).join('')}</div></div><p class="fine">纯走时间按平地每小时3–4.5公里、山地2.5–4公里估算，灵岩山台阶采用登山记录的建议时间。停拍、等灯和参观另加。海拔沿线每约 30 米取样，以三点中值平滑并过滤小于 5 米的起伏。平原城市的地面模型较难分辨桥面、台阶和楼层。 ${link('开放街图步行路网','https://routing.openstreetmap.de/about.html')} · ${link('高程数据','https://registry.opendata.aws/terrain-tiles/')} · ${link('高程署名','https://github.com/tilezen/joerd/blob/master/docs/attribution.md')} · ${link('地图纠错','https://www.openstreetmap.org/fixthemap')}</p></section>`;
  }
  function hourlyWeather(w,g){
    return `<div class="wx-hours">${w.hours.slice(0,g.days).map((hours,day)=>`<h5 class="day-caption">${dayName(day+1)} <small>日出 ${w.sunrise[day].slice(11)} · 日落 ${w.sunset[day].slice(11)}</small></h5><div class="table-scroll"><table><thead><tr><th>时刻</th><th>气温 / 体感</th><th>随后1小时雨量 / 概率</th><th>风 / 阵风</th><th>穿衣参考</th></tr></thead><tbody>${hours.map(h=>`<tr><th>${String(h.hour).padStart(2,'0')}:00</th><td>${h.temp.toFixed(1)}° / <b>${h.feels.toFixed(1)}°</b></td><td>${h.rain} mm / ${h.chance}%</td><td>${Math.round(h.wind)} / ${Math.round(h.gust)} km/h</td><td>${esc(h.feels<=5?'抓绒或薄羽绒，外加挡风层':h.feels<=10?'长袖加抓绒，停下时加外套':h.feels<=15?'长袖加可脱薄外套':'轻外套可收进背包')}${h.rain>=0.2?'，带雨具':''}</td></tr>`).join('')}</tbody></table></div>`).join('')}</div>`;
  }
  function dishMenu(g){
    const rows=g.field.meals;
    return `<h5 class="day-caption">单道菜多少钱</h5><div class="table-scroll"><table class="dish-table"><thead><tr><th>菜品 / 门店</th><th>单价与份量</th><th>价格出处</th></tr></thead><tbody>${rows.map(([name,dish,price,note,url])=>`<tr><th>${esc(dish)}<small>${esc(name)}</small></th><td><strong>${esc(price)}</strong></td><td>${esc(note)} ${link('查看记录',url)}</td></tr>`).join('')}</tbody></table></div>${g.field.restaurantPhotos?.length?'<p class="fine">'+g.field.restaurantPhotos.map(([t,u])=>link(t,u)).join(' · ')+'</p>':''}`;
  }
  const groupList=['全部','上海本地','江苏','浙江','安徽'];
  let filter='全部',active,map,lightbox=[],lightboxStages=[],photoIndex=0;
  const cover=g=>photoByFile.get(g.cover)||album(g.id)[0];
  function renderOverview(){
    const mode=get('time-filter').value;const list=routes.filter(g=>(filter==='全部'||g.province===filter)&&(mode==='all'||(mode==='out'?g.home.out[1]<=180:g.home.grade===0))).sort((a,b)=>a.home.grade-b.home.grade||a.home.out[1]-b.home.out[1]);
    get('filters').innerHTML=groupList.map(value=>`<button type="button" data-filter="${value}" aria-pressed="${value===filter}">${value}</button>`).join('');
    get('filter-count').textContent=`${list.length} 条路线`;
    get('comparison').innerHTML=list.map(g=>`<tr><th scope="row"><small>${esc(g.province)} · ${esc(g.city)}</small><a href="${routeRef(g.id)}">${esc(g.name)}</a></th><td>${duration(g)}<small>${esc(g.intensity)}</small></td><td>${summaryTravel(g)}</td><td><a href="${routeRef(g.id)}/walk">${esc(g.field.range)} km</a><small>${esc(walkGain(g))}</small></td><td>${summaryWeather(g,0)}</td><td>${summaryWeather(g,1)}</td><td class="amount">${total(g)}</td></tr>`).join('');
    if(!list.length&&filter==='安徽')get('filter-count').textContent='本周未安排安徽，见下方名胜交通核算';
    if(!list.length)get('comparison').innerHTML='<tr><td colspan="7">当前省市没有符合这项站到景点用时的路线。可切换到「查看全部资料」对照交通用时。</td></tr>';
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
    <div class="outfit"><h5>出门怎么穿</h5><p><strong>07:00 体感 ${w.hours[0].find(h=>h.hour===7).feels.toFixed(1)}°C</strong> · ${layerFor(w.hours[0].find(h=>h.hour===7).feels)}</p><p>${esc(g.weatherGear)}</p><h5>装进包里</h5><ul class="pack-list">${g.pack.map(x=>`<li><label><input type="checkbox"> <span>${esc(x)}</span></label></li>`).join('')}</ul></div></div>
    ${hourlyWeather(w,g)}<div class="local-note"><b>遇雨怎么改</b><p>${esc(g.rainPlan)}</p></div>${g.special?`<p class="special">${esc(g.special)}</p>`:''}</section>`;
  }
  function transitTickets(g){
    const stamp=`<div class="trip-clock"><b>含上海端换乘 · 去 ${rangeTime(g.home.out)}</b><b>返 ${rangeTime(g.home.back)}</b></div>`;
    const rail=g.rail.length?`<div class="table-scroll"><table class="rail-table"><thead><tr><th>日期 / 车次</th><th>区间</th><th>发车–到站</th><th>车程</th><th>二等座/人</th></tr></thead><tbody>${g.rail.map(([date,train,stations,time,length,fare,url])=>`<tr><th>${esc(date)}<small>${link(train,url)}</small></th><td>${esc(stations)}</td><td class="clock">${esc(time)}</td><td>${esc(length)}</td><td>¥${esc(fare)}</td></tr>`).join('')}</tbody></table></div><p class="fine">以上为指定日期查询示例，余票和最终成交价以 ${link('铁路 12306','https://www.12306.cn/')} 为准。购票请核对站名。</p>`:'<p class="fine">上海市内地铁与公交按程付费，无需提前订高铁票。</p>';
    return `<section class="chapter" id="tickets-section"><h4>交通、订票与预算</h4>${stamp}<div class="connections transport"><p><b>去程 · ${esc(g.home.site)} · 去程</b>${esc(g.home.outText)}</p><p><b>回程 · 爱国路站</b>${esc(g.home.backText)}</p></div>${rail}
    <div class="table-scroll"><table class="fare-table"><thead><tr><th>景点 / 交通</th><th>票种和参考价</th><th>怎么订、留多久</th></tr></thead><tbody>${g.tickets.map(([name,price,note,url])=>`<tr><th>${link(name,url)}</th><td>${esc(price)}</td><td>${esc(note)}</td></tr>`).join('')}</tbody></table></div>
    <div class="budget-strip">${budgetLines(g).map(([name,range])=>`<div><small>${name}</small><b>${money(...range)}</b></div>`).join('')}<div class="total"><small>全程人均估算</small><b>${total(g)}</b></div></div>
    <p class="fine">人均预算包含表内交通、当日餐饮和所列门票。住宿按两人一间分摊。加点、购物、自费展览及单住补差另计。</p></section>`;
  }
  function practicalSection(g){
    return `<section id="food-section" class="chapter"><h4>吃饭、逛街与住宿</h4><div class="table-scroll"><table class="meal-table"><thead><tr><th>餐次</th><th>餐厅与点单</th><th>价格参考</th></tr></thead><tbody>${g.meals.map(([when,name,desc,price,url])=>`<tr><th>${esc(when)}</th><td><strong>${esc(name)}</strong><p>${esc(desc)}</p>${link('位置',nav(g,name))}</td><td>${esc(price)}<small>${link('价格来源',url)}</small></td></tr>`).join('')}</tbody></table></div>
    ${dishMenu(g)}<table class="shop-stay"><tbody><tr><th>购物</th><td><strong>${esc(g.shop[0])}</strong><p>${esc(g.shop[1])}</p>${link('地点与资料',g.shop[2])} ${g.shopGallery?link(...g.shopGallery):''}</td></tr>
    <tr><th>住宿</th><td><strong>${esc(g.stay[0])}</strong><p>${esc(g.stay[1])} ${esc(g.stay[2])}</p>${link('查看住宿',g.stay[3])}</td></tr></tbody></table></section>`;
  }
  const stopHash=(g,i)=>`${routeRef(g.id)}/stop-${i+1}`;
  function orderedAlbum(g){
    return [...new Set(g.plan.flatMap(row=>row[5]))].map(name=>photoByFile.get(name)).filter(Boolean);
  }
  function routeIntro(g){
    const first=g.plan[0],last=g.plan.at(-1);
    const daylink=(node,label)=>`<a href="${stopHash(g,node)}"><small>第 ${node+1} 站 · ${g.days===2?(g.plan[node][0]===1?'周六 ':'周日 '):''}${esc(g.plan[node][1].split('–')[0])}</small><b>${esc(label)}</b></a>`;
    const outbound=g.home.outText,back=g.home.backText;
    return `<section class="route-intro" id="overview-section">${g.home.grade>0?'<p class="walk-note"><b>本周未安排</b>　这条旧路线的以爱国路站计的单程上限超过3小时，以下为原行程资料。</p>':''}<div class="card-meta">${esc(g.province)} · ${esc(g.city)} <i></i> ${duration(g)} <i></i> ${esc(g.intensity)}</div><h3>${esc(g.name)}</h3><p>${esc(g.theme)} · <a href="${routeRef(g.id)}/access">从爱国路站出发，查看时间与费用</a></p><dl class="intro-stats"><div><dt>${g.days===2?'周六出发 · 周日返抵爱国路站':'爱国路站出发 · 返抵'}</dt><dd>${esc(first[1].split('–')[0])} — ${esc(last[1].split('–').at(-1))}</dd></div><div><dt>目的地活动步行</dt><dd>${esc(g.field.range)} km</dd></div><div><dt>成人全程人均</dt><dd>${total(g)}</dd></div><div><dt>周六气温</dt><dd>${temp(weather(g),0)}</dd></div></dl>
      <div class="overview-way"><div><b>去程</b><span>${esc(outbound)}</span><small>爱国路站到首站 ${rangeTime(g.home.out)}</small></div><div><b>${g.rail.length||g.id==='westbund'||g.id==='zhujiajiao'?'返程':'收尾'}</b><span>${esc(back)}</span><small>末站到爱国路站 ${rangeTime(g.home.back)}</small></div></div>
      <h4>沿途关键站</h4><nav class="key-route" aria-label="按顺序跳到关键站">${g.overview.highlights.map(h=>daylink(h.node,h.label)).join('')}</nav></section>`;
  }
  function mapBlock(g){
    const pins=g.overview.geo;
    return `<section id="map-section" class="chapter first-map"><div class="block-head"><h4>整条路线地图</h4><div class="map-toggles"><button type="button" id="map-reset" aria-pressed="true">全程</button><button type="button" id="map-walk" aria-pressed="false">放大步行段</button></div></div><div class="map-layout"><div id="interactive-map" aria-label="${esc(g.name)}往返交通和游览点地图"></div><ol id="map-legend" class="map-legend">${pins.map((p,i)=>`<li><button type="button" data-mark="${i}"><b>${esc(markerLabel(p))}</b><span>${esc(p.label)}<small>${esc(p.stage)} · ${esc(g.plan[p.node][1])}</small></span></button><a href="${stopHash(g,p.node)}">看此站</a></li>`).join('')}</ol></div><p class="fine">绿色虚线表示交通和游览顺序，橙色实线表示已量的步行路段。点击图钉可查导航，点击「看此站」可到对应时间、照片和攻略。</p></section>`;
  }
  function createMap(g){
    if(!window.L){get('interactive-map').hidden=true;return;}
    const pins=g.overview.geo;
    map=L.map('interactive-map',{scrollWheelZoom:false,attributionControl:true});
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'}).addTo(map);
    map.zoomControl.setPosition('topright');
    if(typeof regionalMapData!=='undefined'){
      map.createPane('regional-base').style.zIndex=180;
      for(const [key,style] of Object.entries({land:{fillColor:'#f4f0df',fillOpacity:1,weight:0},lakes:{fillColor:'#bad8da',color:'#9fc3c9',weight:.8,fillOpacity:.9},rivers:{color:'#a0c6cb',weight:1.5},boundaries:{color:'#a4a28f',weight:1,dashArray:'3 5'}})){
        L.geoJSON(regionalMapData[key],{pane:'regional-base',interactive:false,style}).addTo(map);
      }
      map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/">Natural Earth</a>');
    }
    const positions=pins.map(p=>[p.lat,p.lon]);
    const paths=g.field.walks.map(s=>s.line).filter(Boolean);
    L.polyline(positions,{color:'#356d56',weight:2,dashArray:'5 7',opacity:.85}).addTo(map);
    paths.forEach(line=>L.polyline(line,{color:'#ad5326',weight:4,opacity:.95}).addTo(map));
    const shared=new Map();
    const markers=pins.map(p=>{
      const key=p.lat+','+p.lon;if(shared.has(key))return shared.get(key);
      const visits=pins.filter(v=>v.lat===p.lat&&v.lon===p.lon);
      const marker=L.marker([p.lat,p.lon],{title:p.label,icon:L.divIcon({className:'geo-pin',html:`<b>${markerLabel(p)}</b>`,iconSize:[27,27],iconAnchor:[13,13]})}).addTo(map).bindPopup(`<strong>${esc(p.label)}</strong><br>${visits.map(v=>`<a href="${stopHash(g,v.node)}">第 ${v.node+1} 站 · ${esc(v.stage)} · ${esc(g.plan[v.node][1])}</a>`).join('<br>')}<br>${link('打开高德导航',nav(p.role==='origin'||p.label.includes('爱国路')?{city:'上海'}:g,p.label))}`);
      shared.set(key,marker);return marker;
    });
    const full=L.latLngBounds([...positions,...paths.flat()]);
    const onFoot=paths.length?L.latLngBounds(paths.flat()):full;
    function fit(whole){
      map.fitBounds(whole?full:onFoot,{padding:[27,25],maxZoom:16,animate:false});
      get('map-reset').setAttribute('aria-pressed',String(whole));get('map-walk').setAttribute('aria-pressed',String(!whole));
    }
    function revealPins(){
      const regional=!!g.rail.length&&map.getZoom()<10;
      for(const [key,m] of shared){
        const p=pins.find(x=>(x.lat+','+x.lon)===key);
        if(regional&&p.role==='visit'){if(map.hasLayer(m))map.removeLayer(m);continue;}
        if(!map.hasLayer(m))m.addTo(map);
        if(regional&&!m.getTooltip())m.bindTooltip(esc(p.label),{permanent:true,direction:'right',offset:[10,0],className:'hub-label'});
        if(!regional&&m.getTooltip())m.unbindTooltip();
      }
    }
    fit(true);revealPins();map.on('zoomend',revealPins);L.control.scale({imperial:false}).addTo(map);
    get('map-legend').onclick=e=>{const b=e.target.closest('[data-mark]');if(!b)return;const m=markers[+b.dataset.mark];map.setView(m.getLatLng(),15,{animate:false});if(!map.hasLayer(m))m.addTo(map);m.openPopup();};
    get('map-reset').onclick=()=>fit(true);get('map-walk').onclick=()=>fit(false);
  }
  function shot(p){
    return `<figure class="stop-shot" data-shot="${esc(p.file)}"><button type="button" data-photo="${esc(p.file)}">${img(p)}<span>${esc(p.title)}</span></button><figcaption>${esc(p.period==='未确认'?'拍摄时段未详':p.period+'实拍')} · ${link('照片原页',p.source)}</figcaption>${p.routeCaption?`<small>${esc(p.routeCaption)}</small>`:''}</figure>`;
  }
  function stopPanel(g,row,i){
    const [day,time,name,action,keyword,files]=row;const s=g.stops[i];
    const city=keyword?.startsWith('上海')?'上海':g.city;
    const search=keyword||name;
    const links=[...(keyword?[['高德导航',nav({city},keyword)]]:[]),['小红书 · 地点搜索','https://www.xiaohongshu.com/search_result/?keyword='+encodeURIComponent(search)],['抖音 · 地点搜索','https://www.douyin.com/search/'+encodeURIComponent(search)]];
    const galleryLinks=(s.galleryLinks||[]).map(([t,u])=>link(t,u)).join(' ');
    const related=s.links.map(([t,u])=>link(t,u)).join(' ');
    const sources=s.links.length>3?`<details class="node-sources"><summary>本站资料与价格出处（${s.links.length}）</summary><div class="stop-links">${related}</div></details>`:`<div class="stop-links">${related}</div>`;
    const [a,b]=time.split('–');const stamp=elapsed(a,b);
    const substops=s.parts||[];
    const stepFiles=new Set(substops.map(q=>q.file));
    const rest=files.filter(file=>!stepFiles.has(file));
    const inside=substops.length?`<div class="inner-walk"><h6>站内建议顺序</h6><ol>${substops.map(q=>`<li><time>${esc(q.time)}</time><strong>${esc(q.title)}</strong><p>${esc(q.description)}</p>${q.file?shot(photoByFile.get(q.file)):''}${link('导航到这里',nav(g,q.place))}</li>`).join('')}</ol></div>`:'';
    const facts=s.facts.length?`<table class="stop-facts"><tbody>${s.facts.map(([k,v])=>`<tr><th>${esc(k)}</th><td>${esc(v)}</td></tr>`).join('')}</tbody></table>`:'';
    const shares=s.shares.map(x=>`<div class="stop-share"><small>${esc(x.platform)} · ${esc(x.kind)}</small>${link(x.title,x.url)}${x.status?`<span>${esc(x.status)}${x.source&&x.source!==x.url?' '+link('公开出处',x.source):''}</span>`:''}</div>`).join('');
    return `<article id="stop-${i+1}-section" class="trip-stop" data-stop="${i+1}"><header class="stop-heading"><div><small>第 ${i+1} 站</small><time>${esc(time)}</time></div><h6>${esc(name)}</h6><span>${stamp}</span></header><div class="stop-body"><p>${esc(action)}</p>${stopCommute(s)}${g.wxEdit?.node===i?`<p class="walk-note"><b>按天气走　</b>${esc(g.wxEdit.why)} <a href="${routeRef(g.id)}/rain">查看提前下雨时的时刻表</a></p>`:''}${inside}${facts}${rest.length?`<div class="stop-photos">${rest.map(f=>shot(photoByFile.get(f))).join('')}</div>`:''}${galleryLinks?`<div class="stop-links actual-album">${galleryLinks}</div>`:''}<div class="stop-links">${links.map(([t,u])=>link(t,u)).join('')}</div>${sources}${shares?`<div class="stop-shares">${shares}</div>`:''}</div></article>`;
  }
  function schedule(g){
    const all=orderedAlbum(g);
    return `<section id="plan-section" class="chapter"><div class="block-head"><h4>按时间走这条路线</h4><span>${g.plan.length} 个节点 · ${all.length} 张实景</span></div>${modeBar(g)}<label class="jump-stop">跳到时间节点 <select id="jump-stop"><option value="">选择一站</option>${g.plan.map(([d,t,n],i)=>`<option value="${i}">第${d}天 · ${esc(t)} · ${esc(n)}</option>`).join('')}</select></label><div id="photos-section"><div class="photo-tabs" role="group" aria-label="筛选各站照片"><button data-gallery="全部" aria-pressed="true">全部照片 ${all.length}</button>${photoGroups.map(([t,test])=>`<button data-gallery="${t}" aria-pressed="false"${all.some(test)?'':' disabled'}>${t}</button>`).join('')}</div></div>${Array.from({length:g.days},(_,d)=>`<div class="timeline-day"><h5>${dayName(d+1)}</h5>${g.plan.map((r,i)=>r[0]===d+1?stopPanel(g,r,i):'').join('')}</div>`).join('')}</section>`;
  }
  function refreshGallery(g,value){
    const group=photoGroups.find(([name])=>name===value);
    document.querySelectorAll('[data-shot]').forEach(el=>{el.hidden=!!group&&!group[1](photoByFile.get(el.dataset.shot));});
    document.querySelectorAll('[data-gallery]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.gallery===value)));
  }
  const rainPreview=new Set();
  function forRain(base){
    if(!base.rainSchedule||!rainPreview.has(base.id))return base;
    const g=structuredClone(base);
    const {order,updates}=g.rainSchedule;
    const newIndex=node=>order.indexOf(node);
    g.plan=order.map(node=>{
      const row=g.plan[node],change=updates[node];
      return change?[row[0],...change,row[4],row[5]]:row;
    });
    g.stops=order.map(node=>{
      const stop=g.stops[node];
      if(updates[node])delete stop.parts;
      return stop;
    });
    g.overview.highlights=g.overview.highlights.map(h=>({...h,node:newIndex(h.node)})).sort((a,b)=>a.node-b.node);
    g.overview.geo=g.overview.geo.map(p=>({...p,node:newIndex(p.node)})).sort((a,b)=>a.node-b.node);
    if(base.id==='jiashan'){
      const walkNode=newIndex(3);
      const reverse=g.overview.geo.filter(p=>p.node===walkNode).reverse();
      g.overview.geo=g.overview.geo.flatMap(p=>p.node===walkNode?[reverse.shift()]:[p]);
      g.overview.geo=g.overview.geo.filter(p=>!(p.node===newIndex(2)&&p.label.includes('城墙')));
    }
    g.wxEdit.node=newIndex(g.wxEdit.node);
    g.wxEdit.why='现场遇雨时采用这组时段。雨不停就取消对应的露天段，按原定时刻返程。';
    g.wxEdit.walk=g.id==='kunshan'?'11:40雨停再走东草坪':g.id==='jiashan'?'13:10–14:05 雨停再走魏塘河岸':'12:50–13:10 雨停再走渔人码头江岸';
    g.previewingRain=true;
    return g;
  }
  function modeBar(g){
    if(!g.rainSchedule)return '';
    return `<div class="route-mode"><span>查看逐站时刻</span><button type="button" data-rain="off" aria-pressed="${!g.previewingRain}">周六预报方案</button><button type="button" data-rain="on" aria-pressed="${!!g.previewingRain}">现场遇雨方案</button></div>`;
  }

  function renderRoute(base){
    const g=forRain(base);
    if(map){map.remove();map=null;}
    active=g;get('route-select').value=g.id;
    get('route-content').innerHTML=`${routeIntro(g)}${mapBlock(g)}${accessPanel(g)}<nav class="chapter-nav" aria-label="行程与资料">${g.wxEdit?`<a href="${routeRef(g.id)}/rain">降雨与徒步时段</a>`:''}<a href="${routeRef(g.id)}/plan">逐站行程</a><a href="${routeRef(g.id)}/weather">天气与穿衣</a><a href="${routeRef(g.id)}/walk">分段里程与爬升</a><a href="${routeRef(g.id)}/tickets">票价与总预算</a><a href="${routeRef(g.id)}/food">吃住购价格表</a></nav>${rainWindow(g)}${schedule(g)}${weatherPanel(g)}${walkingPanel(g)}${transitTickets(g)}${practicalSection(g)}<details class="references"><summary>地图点位来源</summary><div>${g.overview.geo.map(p=>link(p.label,p.source)).join(' · ')}</div></details>`;
    get('jump-stop').onchange=e=>{if(e.target.value!=='')location.hash=stopHash(g,Number(e.target.value));};createMap(g);
  }

  function showPhoto(i){
    photoIndex=(i+lightbox.length)%lightbox.length;const p=lightbox[photoIndex];
    get('viewer-image').src=`photos/${p.file}`;get('viewer-image').alt=p.title;
    get('viewer-count').textContent=`${photoIndex+1} / ${lightbox.length}`;
    const row=active.plan[lightboxStages[photoIndex]];
    get('viewer-caption').innerHTML=`<small>第 ${lightboxStages[photoIndex]+1} 站 · ${esc(row[1])} · ${esc(row[2])}</small><strong>${esc(p.title)}</strong><small>${esc(p.spot)} · ${esc(p.period)} · ${esc(p.timeEvidence)}</small><small>摄影 ${esc(p.author)} · ${link(p.license,p.licenseUrl)} · ${link('原图',p.source)}</small>`;
  }
  function selectHash(scroll){
    const [routeHash,chapter]=location.hash.split('/');
    const g=routes.find(r=>routeRef(r.id)===routeHash);
    if(g){
      if(active?.id!==g.id)renderRoute(g);
      const firstShare=g.stops.findIndex(s=>s.shares.length);
      const target=chapter==='social'?get('stop-'+(firstShare+1)+'-section'):chapter?get(chapter+'-section'):get('overview-section');
      if(scroll&&target)target.scrollIntoView({block:'start'});
    }
    else if(!active)renderRoute(routes.find(g=>g.id==='yangpubinjiang')||routes.find(g=>g.home.grade===0));
  }
  const viewer=get('viewer');document.addEventListener('click',event=>{
    const mode=event.target.closest('[data-rain]');
    if(mode){
      if(mode.dataset.rain==='on')rainPreview.add(active.id);else rainPreview.delete(active.id);
      renderRoute(routes.find(r=>r.id===active.id));get('plan-section').scrollIntoView({block:'start'});return;
    }
    const choice=event.target.closest('[data-gallery]');
    if(choice){refreshGallery(active,choice.dataset.gallery);return;}
    const picture=event.target.closest('[data-photo]');
    if(picture){
      const buttons=[...get('plan-section').querySelectorAll('figure:not([hidden]) button[data-photo]')];
      lightbox=buttons.map(b=>photoByFile.get(b.dataset.photo));
      lightboxStages=buttons.map(b=>Number(b.closest('[data-stop]').dataset.stop)-1);
      showPhoto(buttons.indexOf(picture));viewer.showModal();return;
    }
    const anchor=event.target.closest('a[href^="#route-"]');if(anchor&&anchor.hash===location.hash)selectHash(true);
  });
  get('viewer-close').onclick=()=>viewer.close();get('viewer-prev').onclick=()=>showPhoto(photoIndex-1);get('viewer-next').onclick=()=>showPhoto(photoIndex+1);
  viewer.addEventListener('keydown',e=>{if(e.key==='ArrowLeft')showPhoto(photoIndex-1);if(e.key==='ArrowRight')showPhoto(photoIndex+1);});
  get('time-filter').onchange=()=>renderOverview();
  get('filters').onclick=e=>{const b=e.target.closest('[data-filter]');if(b){filter=b.dataset.filter;renderOverview();get('filters').querySelector('[aria-pressed="true"]').focus({preventScroll:true});}};
  get('route-select').innerHTML=[['本周可安排',routes.filter(g=>g.home.grade===0)],['本周未排 · 原有资料',routes.filter(g=>g.home.grade>0)]].map(([heading,items])=>`<optgroup label="${heading}">${items.map(g=>`<option value="${g.id}">${esc(g.city+' · '+g.name)}</option>`).join('')}</optgroup>`).join('');
  get('route-select').onchange=e=>{location.hash=routeRef(e.target.value);};
  get('guide-origin').textContent='上海地铁12号线 · 爱国路站出发';
  get('scope').textContent=`从上海地铁12号线爱国路站出发，地铁或高铁到目的地，再回到爱国路站。每程上限均在3小时内的有 ${routes.filter(g=>g.home.grade===0).length} 条。点目的地看雨前徒步时段、坐下休息的位置和返程。`;
  get('credits').innerHTML=photos.map(p=>`<li>${esc(p.title)} · ${esc(p.author)} · ${link(p.license,p.licenseUrl)} · ${link('来源',p.source)}</li>`).join('');
    const hubs=['上海站','上海虹桥站','上海南站'].map(hub=>routes.find(g=>g.home.hub===hub));
    get('hub-comparison').innerHTML=hubs.map(g=>{
      const h=g.home,t=h.taxi;
      return `<tr><th>${esc(h.hub)}<small>${routes.filter(r=>r.home.hub===h.hub).map(r=>esc(r.city)).join('、')}</small></th><td>${esc(h.legs[0][2])}<small>地铁参考 ${h.metroMinutes} 分</small></td><td>${h.hubRange.join('–')} 分</td><td>¥${h.metroFare} / ¥${2*h.metroFare}</td><td>¥${t.base}–${t.high}/车<small>约 ${t.km} 公里</small></td></tr>`;
    }).join('');

  renderOverview();selectHash(true);window.addEventListener('hashchange',()=>selectHash(true));
})();
