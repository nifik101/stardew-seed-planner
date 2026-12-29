const raw=[
["Parsnip","S",4,0,20,35,"Normal","🥕"],
["Green Bean","S",10,3,60,40,"Trellis","🫛"],
["Cauliflower","S",12,0,80,175,"Giant","🥦"],
["Potato","S",6,0,50,80,"Normal","🥔"],
["Garlic","S",4,0,40,60,"Normal","🧄"],
["Kale","S",6,0,70,110,"Normal","🥬"],
["Rhubarb","S",13,0,100,220,"Normal","🌿"],
["Strawberry","S",8,4,100,120,"Normal","🍓"],
["Blue Jazz","S",7,0,30,50,"Normal","🪻"],
["Tulip","S",6,0,20,30,"Normal","🌷"],
["Unmilled Rice","S",8,0,40,30,"Normal","🌾"],
["Blueberry","U",13,4,80,50,"Normal","🫐",3],
["Corn","UF",14,4,150,50,"Normal","🌽"],
["Hot Pepper","U",5,3,40,40,"Normal","🌶️"],
["Radish","U",6,0,40,90,"Normal","🥬"],
["Red Cabbage","U",9,0,100,260,"Normal","🥬"],
["Starfruit","U",13,0,400,750,"Normal","⭐"],
["Melon","U",12,0,80,250,"Giant","🍈"],
["Poppy","U",7,0,100,140,"Normal","🌺"],
["Hops","U",11,1,60,25,"Trellis","🌿"],
["Sunflower","UF",8,0,200,80,"Normal","🌻"],
["Wheat","UF",4,0,10,25,"Normal","🌾"],
["Tomato","U",11,4,50,60,"Normal","🍅"],
["Summer Spangle","U",8,0,50,90,"Normal","🌸"],
["Amaranth","F",7,0,70,150,"Normal","🌾"],
["Artichoke","F",8,0,30,160,"Normal","🌱"],
["Beet","F",6,0,20,100,"Normal","🫜"],
["Bok Choy","F",4,0,50,80,"Normal","🥬"],
["Cranberry","F",7,5,240,75,"Normal","🔴",2],
["Eggplant","F",5,5,20,60,"Normal","🍆"],
["Fairy Rose","F",12,0,200,290,"Normal","🌹"],
["Grape","F",10,3,60,80,"Trellis","🍇"],
["Pumpkin","F",13,0,100,320,"Giant","🎃"],
["Yam","F",10,0,60,160,"Normal","🍠"],
["Ancient Fruit","SUF",28,7,0,550,"Normal","🫐"],
["Cactus Fruit","SUFW",12,3,150,75,"Normal","🌵"],
["Pineapple","U",14,7,0,300,"Normal","🍍"],
["Taro Root","U",10,0,0,100,"Normal","🥔"],
["Fiber","SUF",7,0,0,1,"Normal","🌿",4],
["Coffee Bean","SU",10,2,2500,15,"Normal","🫘",4],
["Mixed Seeds","SUF",0,0,0,0,"Normal","🌱"],
["Spring Seeds","S",7,0,0,35,"Normal","🌱"],
["Summer Seeds","U",7,0,0,35,"Normal","🌱"],
["Fall Seeds","F",7,0,0,35,"Normal","🌱"],
["Winter Seeds","W",7,0,0,35,"Normal","🌱"],
["Carrot","S",3,0,0,35,"Normal","🥕"],
["Summer Squash","U",6,3,0,45,"Normal","🥒"],
["Broccoli","F",8,4,0,70,"Normal","🥦"],
["Powdermelon","W",7,0,0,60,"Giant","🍈"],
["Qi Fruit","SUFW",4,0,0,1,"Giant","🔵"],
["Sweet Gem Berry","F",24,0,1000,3000,"Normal","🍓"],
["Tea Leaves","SUF",20,1,0,50,"Normal","🍃"]
];

// Main and notable alternative seed-acquisition routes; codes reference named sources.
const sourceDefs={
 pierre:{label:"Pierre's General Store",short:"General Store"},
 joja:{label:"JojaMart",short:"JojaMart"},
 oasis:{label:"Oasis (Sandy)",short:"Oasis"},
 cart:{label:"Traveling Cart (slumpmässigt lager)",short:"Traveling Cart"},
 night:{label:"Night Market · Magic Shop Boat",short:"Night Market"},
 egg:{label:"Egg Festival",short:"Egg Festival"},
 desertFest:{label:"Desert Festival",short:"Desert Festival"},
 island:{label:"Island Trader",short:"Island Trader"},
 desert:{label:"Desert Trader",short:"Desert Trader"},
 raccoon:{label:"Raccoon Wife's Shop",short:"Raccoon Shop"},
 drops:{label:"Monster drops",short:"Drops"},
 dig:{label:"Seed Spots / Artifact Spots",short:"Grävning"},
 loot:{label:"Kistor, lådor, Mystery Boxes / geoder",short:"Loot / boxes"},
 fish:{label:"Fishing / Fishing Treasure Chests",short:"Fishing"},
 pond:{label:"Fish Pond",short:"Fish Pond"},
 weed:{label:"Weeds / insamling",short:"Insamling"},
 maker:{label:"Seed Maker",short:"Seed Maker"},
 craft:{label:"Crafting",short:"Crafting"},
 reward:{label:"Quest / Bundle / Museum / gåva",short:"Belöning"},
 mixed:{label:"Mixed Seeds (slumpmässig gröda)",short:"Mixed Seeds"},
 replant:{label:"Återplantera skördade frön",short:"Återplantering"}
};
const sourceMap={};
function sourceGroup(names,codes){for(const name of names.split('|'))sourceMap[name]=codes.split(' ')}
sourceGroup("Parsnip|Green Bean|Cauliflower|Potato|Kale|Blue Jazz|Tulip|Corn|Hot Pepper|Radish|Melon|Poppy|Hops|Sunflower|Wheat|Tomato|Summer Spangle|Amaranth|Bok Choy|Cranberry|Eggplant|Fairy Rose|Grape|Pumpkin|Yam","pierre joja night cart maker loot");
sourceGroup("Garlic|Blueberry|Red Cabbage|Artichoke","pierre night cart maker loot");
sourceGroup("Rhubarb|Starfruit|Beet","oasis cart maker loot");
sourceGroup("Strawberry","egg desertFest maker");
sourceGroup("Unmilled Rice","pierre cart drops fish dig maker");
sourceGroup("Ancient Fruit","reward craft maker");
sourceGroup("Cactus Fruit","oasis pond loot");
sourceGroup("Coffee Bean","cart drops replant");
sourceGroup("Fiber","craft");
sourceGroup("Pineapple","island drops loot maker mixed");
sourceGroup("Taro Root","island drops loot weed pond dig maker");
sourceGroup("Mixed Seeds","weed dig drops maker raccoon desertFest loot reward");
sourceGroup("Spring Seeds|Summer Seeds|Fall Seeds|Winter Seeds","craft maker desert cart reward loot");
sourceGroup("Carrot|Summer Squash|Broccoli|Powdermelon","dig raccoon drops fish loot reward maker");
sourceGroup("Qi Fruit","drops weed dig loot fish maker");
sourceGroup("Sweet Gem Berry","cart maker");
sourceGroup("Tea Leaves","craft cart desertFest");
for(const name of "Parsnip|Cauliflower|Potato|Corn|Hot Pepper|Radish|Wheat|Artichoke|Eggplant|Pumpkin|Blueberry|Melon|Rhubarb".split('|'))sourceMap[name].push("mixed");
sourceMap["Parsnip"].push("reward");
sourceMap["Starfruit"].push("reward");
const sourceNotes={
 "Garlic":"General Store och Night Market från år 2.",
 "Red Cabbage":"General Store och Night Market från år 2; kan finnas hos Traveling Cart redan år 1.",
 "Artichoke":"General Store och Night Market från år 2; Mixed Seeds kan ge Artichoke redan år 1.",
 "Unmilled Rice":"Pierre säljer Rice Shoot från år 2. Kan fås från bland annat Grubs och fiskeskatter under våren.",
 "Parsnip":"Startgåva på de flesta farmtyper. Mixed Seeds kan ge Parsnip på våren.",
 "Strawberry":"Egg Festival dag 13 på våren; Desert Festival eller Seed Maker. Köpdatum begränsar när du faktiskt kan plantera.",
 "Coffee Bean":"Traveling Cart eller Dust Sprite-drops. Själva bönan kan planteras direkt.",
 "Ancient Fruit":"Donera Ancient Seed-artefakten till Museum för fröpaket och recept. Seed Maker kan också ge Ancient Seeds.",
 "Cactus Fruit":"Oasis. Fish Pond med Sandfish/Scorpion Carp kan ge frön; kräver skyddad odling.",
 "Fiber":"Fiber Seeds craftas med Mixed Seeds, Sap och Clay efter upplåst recept.",
 "Pineapple":"Island Trader: 1 Magma Cap. Hot Heads/Tiger Slimes, Golden Coconut, Seed Maker eller Mixed Seeds på Ginger Island.",
 "Taro Root":"Island Trader: 2 Bone Fragments. Även Tiger Slimes/Magma Duggies, Golden Coconut, Seed Maker, Lionfish-damm m.m.",
 "Sweet Gem Berry":"Rare Seed säljs hos Traveling Cart, framför allt vår och sommar.",
 "Tea Leaves":"Tea Sapling: crafting efter Carolines 2-heart event eller Traveling Cart; även Desert Festival.",
 "Qi Fruit":"Qi Beans finns endast när Qi's Crop-uppdraget är aktivt, via bland annat monster, grävning, fiskeskatter och Seed Maker.",
 "Mixed Seeds":"Slumpmässig gröda. Vanliga vägar är ogräs, grävning, Seed Maker och byten.",
 "Sunflower":"Pierre 200g enligt originalet; JojaMart kan sälja billigare (125g).",
 "Carrot":"Seed Spots ungefär Winter 21–Spring 23. Även Raccoon, Seed Maker och säsongsbundet loot.",
 "Summer Squash":"Seed Spots ungefär Spring 24–Summer 20. Även Raccoon, Seed Maker och säsongsbundet loot.",
 "Broccoli":"Seed Spots ungefär Summer 21–Fall 20. Även Raccoon, Seed Maker och säsongsbundet loot.",
 "Powdermelon":"Seed Spots ungefär Fall 21–Winter 20. Även Raccoon, Seed Maker och säsongsbundet loot."
};
const seedWiki={"Green Bean":"Bean_Starter","Blue Jazz":"Jazz_Seeds","Tulip":"Tulip_Bulb","Unmilled Rice":"Rice_Shoot","Hot Pepper":"Pepper_Seeds","Hops":"Hops_Starter","Summer Spangle":"Spangle_Seeds","Cranberry":"Cranberry_Seeds","Grape":"Grape_Starter","Fairy Rose":"Fairy_Seeds","Ancient Fruit":"Ancient_Seeds","Cactus Fruit":"Cactus_Seeds","Taro Root":"Taro_Tuber","Fiber":"Fiber_Seeds","Coffee Bean":"Coffee_Bean","Mixed Seeds":"Mixed_Seeds","Spring Seeds":"Spring_Seeds","Summer Seeds":"Summer_Seeds","Fall Seeds":"Fall_Seeds","Winter Seeds":"Winter_Seeds","Qi Fruit":"Qi_Bean","Sweet Gem Berry":"Rare_Seed","Tea Leaves":"Tea_Sapling"};
const crops=raw.map(([name,seasons,growth,regrow,seed,normal,feature,icon,yieldCount=1])=>({name,seasons,growth,regrow,seed,normal,gold:normal===1?1:normal*2,goldGame:['Fiber','Tea Leaves','Qi Fruit','Mixed Seeds'].includes(name)||/^(Spring|Summer|Fall|Winter) Seeds$/.test(name)?null:Math.floor(normal*1.5),feature,icon,yieldCount,sources:sourceMap[name]||[],sourceNote:sourceNotes[name]||'',seedWiki:seedWiki[name]||name.replaceAll(' ','_')+'_Seeds'}));

const groups=[
{code:'S',name:'Spring',icon:'🌷',members:'Parsnip|Green Bean|Cauliflower|Potato|Garlic|Kale|Rhubarb|Strawberry|Blue Jazz|Tulip|Unmilled Rice|Ancient Fruit|Cactus Fruit|Fiber|Coffee Bean|Mixed Seeds|Spring Seeds|Carrot|Qi Fruit|Tea Leaves'},
{code:'U',name:'Summer',icon:'☀️',members:'Blueberry|Corn|Hot Pepper|Radish|Red Cabbage|Starfruit|Melon|Poppy|Hops|Sunflower|Wheat|Tomato|Summer Spangle|Ancient Fruit|Cactus Fruit|Pineapple|Taro Root|Fiber|Coffee Bean|Mixed Seeds|Summer Seeds|Qi Fruit|Tea Leaves|Summer Squash'},
{code:'F',name:'Fall',icon:'🍂',members:'Corn|Sunflower|Wheat|Amaranth|Artichoke|Beet|Bok Choy|Cranberry|Eggplant|Fairy Rose|Grape|Pumpkin|Yam|Ancient Fruit|Cactus Fruit|Fiber|Mixed Seeds|Fall Seeds|Broccoli|Qi Fruit|Sweet Gem Berry|Tea Leaves'},
{code:'W',name:'Special',icon:'❄️',members:'Winter Seeds|Powdermelon'}
];
const seasonNames={S:'Spring',U:'Summer',F:'Fall',W:'Winter'},seasonIcons={S:'🌷',U:'☀️',F:'🍂',W:'❄️'};
const state={group:'all',day:1,period:'season',query:'',source:'all',plants:10,quality:0,sort:{all:{key:'daily',dir:-1}}};
const fmt=new Intl.NumberFormat('sv-SE',{maximumFractionDigits:2});const gold=n=>n==null?'—':fmt.format(n)+'g';const pct=n=>n==null?'—':fmt.format(n)+'%';
const columns=[['name','Crop'],['seasons','Season'],['growth','Growth Time'],['seed','Seed Price'],['normal','Normal Price'],['gold','Gold Price · källa'],['goldGame','Gold Price · spel'],['feature','Features'],['sources','Anskaffningsplats'],['harvests','Harvests'],['units','Skörd totalt'],['roi','ROI'],['cash','Cash Flow'],['daily','Cash Flow / day'],['action','Action']];
function calculate(c,group,day=state.day,period=state.period,plants=state.plants,quality=state.quality){
 let horizon=29-day;
 if(period==='continuous'){let seasonOrder='SUFW';let i=seasonOrder.indexOf(group);for(let j=1;j<4;j++){if(!c.seasons.includes(seasonOrder[(i+j)%4]))break;horizon+=28}}
 let unavailable=!c.growth||c.name==='Mixed Seeds'||/^(Spring|Summer|Fall|Winter) Seeds$/.test(c.name);
 let harvests=0,dates=[];
 if(!unavailable){
  if(c.name==='Tea Leaves'){for(let t=c.growth;t<horizon;t++){if(((day+t-1)%28)+1>=22){dates.push(t);if(period==='first')break}}}
  else {let step=c.regrow||c.growth;for(let t=c.growth;t<horizon;t+=step){dates.push(t);if(period==='first')break}}
  harvests=dates.length;
 }
 let cost=harvests?(c.regrow?c.seed:c.seed*harvests)*plants:null;
 let units=harvests*c.yieldCount*plants;
 let goldUnits=c.goldGame==null?0:units*(quality/100);
 let normalUnits=units-goldUnits;
 let revenue=harvests?normalUnits*c.normal+goldUnits*(c.goldGame??c.normal):null;
 let cash=revenue==null?null:revenue-cost;
 let divisor=period==='first'?(dates[0]||c.growth):horizon;
 return {...c,group,harvests,units,normalUnits,goldUnits,plants,quality,cost,revenue,cash,roi:cost>0?cash/cost*100:null,daily:cash==null?null:cash/divisor,horizon:divisor,dates,action:c.name};
}
const $=id=>document.getElementById(id);
$('day').innerHTML=Array.from({length:28},(_,i)=>'<option value="'+(i+1)+'">'+(i+1)+'</option>').join('');
$('tabs').innerHTML=[{code:'all',name:'Alla',icon:'🌱'},...groups].map(g=>'<button class="tab" data-group="'+g.code+'" aria-pressed="'+(g.code==='all')+'">'+g.icon+' '+g.name+'</button>').join('');
$('tabs').addEventListener('click',e=>{let b=e.target.closest('button');if(!b)return;state.group=b.dataset.group;for(let b of $('tabs').children)b.setAttribute('aria-pressed',String(b.dataset.group===state.group));render()});
$('day').onchange=e=>{state.day=+e.target.value;render()};
$('period').onchange=e=>{state.period=e.target.value;render()};
$('query').oninput=e=>{state.query=e.target.value.toLowerCase().trim();render()};
$('source').innerHTML='<option value="all">Alla anskaffningsplatser</option>'+Object.entries(sourceDefs).map(([id,s])=>'<option value="'+id+'">'+s.label+'</option>').join('');
$('source').onchange=e=>{state.source=e.target.value;render()};
function updatePlants(){const n=Number($('plants').value);if(!Number.isFinite(n)||n<1||n>1000000||!Number.isInteger(n))return;state.plants=n;render()}
$('plants').addEventListener('input',updatePlants);
$('plants').addEventListener('change',()=>{$('plants').value=state.plants});
function setQuality(value){if(value==='')return;let n=Number(value);if(!Number.isFinite(n)||n<0||n>100||!Number.isInteger(n))return;state.quality=n;$('quality').value=n;$('quality-number').value=n;render()}
$('quality').oninput=e=>setQuality(e.target.value);
$('quality-number').oninput=e=>setQuality(e.target.value);
$('quality-number').onchange=()=>{$('quality-number').value=state.quality};
const sortValue=(r,k)=>k==='growth'?(r.growth||null):k==='sources'?r.sources.map(s=>sourceDefs[s].short).join(', '):r[k];
function sourceBadges(r){
 const all=r.sources;const ordered=state.source!=='all'&&all.includes(state.source)?[state.source,...all.filter(s=>s!==state.source)]:all;
 return '<div class="source-list" title="'+all.map(s=>sourceDefs[s].label).join(' • ').replaceAll('"','&quot;')+'">'+ordered.slice(0,3).map(s=>'<span class="source-tag'+(state.source===s?' active':'')+'">'+sourceDefs[s].short+'</span>').join('')+(all.length>3?'<span class="source-more">+'+(all.length-3)+'</span>':'')+'</div>';
}
function sortRows(rows,sort){return [...rows].sort((a,b)=>{let x=sortValue(a,sort.key),y=sortValue(b,sort.key);if(x==null)return y==null?0:1;if(y==null)return -1;let d=typeof x==='number'?x-y:String(x).localeCompare(String(y));return d*sort.dir||a.name.localeCompare(b.name)})}
function valueCell(r,k){
 if(k==='name')return '<div class="crop-name"><span class="crop-icon">'+r.icon+'</span>'+r.name+'</div>';
 if(k==='seasons')return '<span class="season-icons" title="'+[...r.seasons].map(s=>seasonNames[s]).join(', ')+'" aria-label="'+[...r.seasons].map(s=>seasonNames[s]).join(', ')+'">'+[...r.seasons].map(s=>seasonIcons[s]).join('')+'</span>';
 if(k==='growth')return r.growth?(r.growth+' d'+(r.regrow?' <span style="color:#816d4c">+'+r.regrow+' d</span>':'')):'?';
 if(k==='sources')return sourceBadges(r);
 if(k==='units')return fmt.format(r.units);
 if(k==='feature')return '<span class="feature">'+r.feature+'</span>';
 if(k==='action')return '<button class="detail-btn" data-name="'+r.name+'" data-season="'+r.group+'">Detail</button>';
 if(k==='harvests')return r.harvests;
 if(k==='roi')return pct(r.roi);
 return gold(r[k]);
}
let lastRows=[];
function render(){
 let all=[];
 let tables=groups.filter(g=>state.group==='all'||state.group===g.code).map(g=>{
 let rows=g.members.split('|').map(name=>crops.find(c=>c.name===name)).filter(c=>c.name.toLowerCase().includes(state.query)&&(state.source==='all'||c.sources.includes(state.source))).map(c=>calculate(c,g.code));all.push(...rows);
 const sort=state.sort[g.code]||state.sort.all;
 const head=columns.map(([key,label])=>'<th scope="col" class="'+(key==='gold'?'price-reference':'')+'" aria-sort="'+(sort.key===key?(sort.dir===1?'ascending':'descending'):'none')+'"><button data-sort="'+key+'" data-season="'+g.code+'">'+label+'<span class="sort">'+(sort.key===key?(sort.dir===1?'▲':'▼'):'↕')+'</span></button></th>').join('');
 const body=sortRows(rows,sort).map(r=>'<tr>'+columns.map(([k])=>{let classes=(['seed','normal','gold','goldGame','harvests','units','roi','cash','daily'].includes(k)?'num ':'')+(['roi','cash','daily'].includes(k)?'calculated ':'')+(typeof r[k]==='number'&&r[k]<0?'negative ':'')+(k==='gold'?'price-reference ':k==='goldGame'?'price-gold ':'')+(r[k]==null?'unavailable':'');return '<td class="'+classes+'">'+valueCell(r,k)+'</td>'}).join('')+'</tr>').join('');
 return '<section class="section"><h2 class="season-title">'+g.icon+' '+g.name+' <small>'+rows.length+' grödor</small></h2><div class="tablewrap"><table><thead><tr>'+head+'</tr></thead><tbody>'+body+(body?'':'<tr><td class="empty" colspan="'+columns.length+'">Inga matchande grödor.</td></tr>')+'</tbody></table></div></section>'
 });
 lastRows=all;$('tables').innerHTML=tables.join('');
 const splitGold=state.plants*state.quality/100;
 $('quality-split').textContent=fmt.format(state.plants-splitGold)+' normal · '+fmt.format(splitGold)+' gold per '+fmt.format(state.plants)+' produkter';
 $('normal-segment').style.width=(100-state.quality)+'%';$('gold-segment').style.width=state.quality+'%';
 $('plants-label').textContent=fmt.format(state.plants)+' plantor';
 $('price-mode').textContent=state.quality?((100-state.quality)+'% Normal · '+state.quality+'% Gold'):'Normal Price';
 for(const node of document.querySelectorAll('.season-data'))node.classList.toggle('active',state.group===node.dataset.code);
 $('days-label').textContent=state.period==='season'?(29-state.day)+' dagar kvar':state.period==='first'?'första skörden':'flera växtsäsonger';
 $('count').textContent=new Set(all.map(r=>r.name)).size+' unika grödor';
 $('leaders').innerHTML=[['roi','HÖGST ROI',pct],['cash','HÖGST CASH FLOW',gold],['daily','HÖGST CASH FLOW / DAG',n=>n==null?'—':gold(n)+'/d']].map(([key,title,formatter])=>{
 let ranked=all.filter(r=>r[key]!=null).sort((a,b)=>b[key]-a[key]||a.name.localeCompare(b.name));let winner=ranked[0];
 return '<article class="card"><small>'+title+'</small><h2>'+(winner?winner.icon+' '+winner.name:'—')+'</h2><div class="metric">'+formatter(winner?.[key])+'</div><p>'+(winner?seasonIcons[winner.group]+' '+seasonNames[winner.group]+' · '+winner.harvests+' skördar':'Inget tillgängligt resultat')+'</p></article>'
 }).join('');
}
$('tables').onclick=e=>{
 let sort=e.target.closest('[data-sort]');if(sort){let g=sort.dataset.season,k=sort.dataset.sort,old=state.sort[g]||state.sort.all;state.sort[g]={key:k,dir:old.key===k?-old.dir:['name','seasons','feature','sources','action','growth','seed'].includes(k)?1:-1};render();return}
 let btn=e.target.closest('[data-name]');if(btn){let r=lastRows.find(x=>x.name===btn.dataset.name&&x.group===btn.dataset.season);if(!r)return;
 $('detail-body').innerHTML='<h2>'+r.icon+' '+r.name+'</h2><p>'+seasonNames[r.group]+' · planteringsdag '+state.day+'</p><dl>'+[['Normal Price',gold(r.normal)],['Gold Price (originalkälla)',gold(r.gold)],['Gold Price (spel)',gold(r.goldGame)],['Fröpris (originalkälla)',gold(r.seed)],['Plantor',fmt.format(r.plants)],['Antal produkter per planta och skörd',r.yieldCount],['Skördetillfällen per planta',r.harvests],['Antal produkter totalt',fmt.format(r.units)],['Normal kvalitet',fmt.format(r.normalUnits)],['Gold kvalitet',fmt.format(r.goldUnits)],['Totala intäkter',gold(r.revenue)],['Totala frökostnader',gold(r.cost)],['Cash Flow',gold(r.cash)],['ROI',pct(r.roi)],['Cash Flow / day',r.daily==null?'—':gold(r.daily)+'/d'],['Beräknade dagar',r.horizon]].map(([k,v])=>'<dt>'+k+'</dt><dd>'+v+'</dd>').join('')+'</dl><p>'+(r.harvests?'Skördar på dag '+r.dates.map(n=>{let d=state.day+n;return d>28?((d-1)%28+1)+' (+'+Math.floor((d-1)/28)+' säs.)':d}).join(', ')+'.':'Ingen definierad skörd under vald period.')+'</p>'+(r.name==='Cactus Fruit'?'<p>Endast under skyddade odlingsförhållanden.</p>':r.name==='Qi Fruit'?'<p>Kräver ett särskilt uppdrag.</p>':'')+'<h3>Anskaffningsplatser</h3><div class="source-list">'+r.sources.map(s=>'<span class="source-tag">'+sourceDefs[s].label+'</span>').join('')+'</div>'+(r.sourceNote?'<p>'+r.sourceNote+'</p>':'')+'<p><small>Anskaffningsfiltret ändrar inte originalets fröpris.</small></p><p><a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/'+encodeURIComponent(r.seedWiki)+'">Fröets källor på Wiki</a> · <a target="_blank" rel="noopener" href="https://stardewvalleywiki.com/'+encodeURIComponent(r.name.replaceAll(' ','_'))+'">Grödan på Wiki</a></p>';
 $('detail').showModal()
 }};
$('close').onclick=()=>$('detail').close();
$('detail').onclick=e=>{if(e.target===$('detail'))$('detail').close()};
render();
