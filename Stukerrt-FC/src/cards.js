
const portraitMemo=new Map();
function cardClub(p){return Number.isInteger(p.club)?p.club:Number(/^rival-(\d+)-/.exec(p.id)?.[1])||(p.away?state.opp:0)}
function portrait(p){
 const club=cardClub(p),key=p.id+"|"+p.num+"|"+p.role+"|"+club+"|"+JSON.stringify(p.appearance||{});
 if(portraitMemo.has(key))return portraitMemo.get(key);
 const cv=document.createElement("canvas");cv.width=320;cv.height=300;const g=cv.getContext("2d");if(!g)return "";
 const look=playerLook(p.id,p.appearance),skinTone=look.shades,hairTone=look.hair;
 const x=171+look.offset*11,scale=.95+look.size*.1,shape=look.shape;
 g.save();g.translate(x,139);g.scale(scale,scale);
 const poly=(pts,color)=>pathFill(g,pts,color),ellipseP=(a,b,w,h,c)=>ellipse(g,a,b,w,h,c);
 if(shape===3){ellipseP(31,-32,23,48,hairTone);ellipseP(-18,-45,27,24,hairTone)}
 const kit=kits[club];
 const shirt=p.role==="Keeper"?(club?["#4d96b3","#2d586d","#aeccda"]:["#39885c","#245d4b","#7fd38b"]):kit?[kit[0],kit[2],kit[1]]:["#bf3640","#79232e","#f1635e"];
 const shoulder=look.shoulder;
 poly([[-31,18],[21,17],[29,shoulder],[57,38],[81,58],[112,129],[105,173],[-106,173],[-103,117],[-73,54],[-52,36],[-34,28]],shirt[0]);
 poly([[-31,16],[22,14],[24,27],[45,33],[21,54],[-7,61],[-40,38],[-30,28]],skinTone[2]);
 poly([[-24,16],[22,11],[19,30],[3,40],[-24,30]],skinTone[0]);
 poly([[-41,33],[-26,27],[-7,44],[22,32],[28,25],[41,32],[29,46],[-7,59],[-31,45]],shirt[1]);
 poly([[-41,32],[-30,28],[-9,47],[23,35],[30,27],[35,29],[26,39],[-8,53],[-31,40]],"#eee0bc");
 poly([[-69,56],[-48,38],[-36,43],[-45,49],[-71,97],[-104,134],[-102,115]],shirt[2]);
 poly([[49,42],[79,57],[109,126],[83,116],[67,74]],shirt[1]);
 for(let i=0;i<5;i++){poly([[-50+i*21,57],[-42+i*21,59],[-54+i*21,168],[-62+i*21,167]],i%2?"#0c182217":"#ffeaba0d")}
 poly([[-48,62],[-33,62],[-33,72],[-41,79],[-48,71]],"#ead8ac");poly([[-45,64],[-36,64],[-36,71],[-41,75],[-45,71]],shirt[1]);
 g.font="bold 34px Arial";g.fillStyle="#f5e9d8bd";g.textBaseline="middle";g.textAlign="center";g.fillText(p.num,-3,97);
 const jaw=look.jaw;
 poly([[-34,-70],[-17,-82],[10,-80],[32,-64],[33,-28],[23,0],[10,14],[-7,18],[-jaw,6],[-36,-24]],skinTone[0]);
 ellipseP(-34,-37,6,9,skinTone[1]);ellipseP(32,-37,5,8,skinTone[2]);
 poly([[14,-77],[32,-64],[33,-27],[23,0],[10,14],[-7,18],[-14,12],[5,7],[16,-6],[23,-27]],skinTone[2]);
 poly([[-31,-58],[-9,-71],[8,-65],[-1,-51],[-16,-47],[-28,-35]],skinTone[1]);
 poly([[-29,-34],[-15,-37],[-8,-27],[-18,-20],[-30,-24]],skinTone[1]);
 poly([[-4,-43],[1,-41],[7,-25],[2,-22],[-7,-23]],skinTone[2]);
 poly([[-29,-49],[-21,-53],[-11,-52],[-9,-49],[-19,-50],[-27,-46]],hairTone);
 poly([[8,-51],[18,-52],[25,-48],[25,-46],[16,-48],[8,-48]],hairTone);
 strokePath(g,[[-26,-42],[-21,-44],[-14,-43]],skinTone[3],2.2);strokePath(g,[[9,-44],[16,-45],[22,-43]],skinTone[3],2);
 ellipseP(-20,-43,1.8,1.9,"#352c2c");ellipseP(15,-44,1.8,1.9,"#352c2c");
 strokePath(g,[[-10,-10],[-2,-8],[9,-10]],skinTone[3],2);strokePath(g,[[-6,-5],[2,-4],[7,-6]],skinTone[1],1.7);
 const fringe=[[-36,-50],[-40,-70],[-32,-84],[-18,-91],[4,-88],[15,-96],[32,-84],[38,-68],[33,-46],[26,-63],[16,-69],[-2,-65],[-21,-68],[-29,-59],[-31,-47]];
 poly(fringe,hairTone);
 if(shape===0){for(let i=0;i<8;i++)ellipseP(-29+i*8,-76-(i%3)*3,8,9,hairTone)}
 if(shape===1)poly([[-39,-61],[-35,-83],[-12,-94],[21,-87],[31,-75],[11,-81],[-27,-58]],hairTone);
 if(shape===2)poly([[4,-78],[12,-87],[28,-82],[33,-69],[28,-56],[24,-66]],hairTone);
 if(shape===4)poly([[-30,-63],[-14,-80],[17,-84],[31,-76],[7,-73],[-11,-66],[-23,-55]],hairTone);
 if(shape===5){poly([[-36,-52],[-34,-71],[-20,-83],[1,-88],[20,-82],[32,-68],[33,-52],[26,-64],[12,-70],[-10,-74],[-24,-67]],skinTone[2]);poly([[-31,-67],[-19,-80],[1,-84],[19,-79],[26,-72],[7,-77],[-11,-77]],skinTone[1])}
 if(shape===6){for(let i=0;i<6;i++){const x=-30+i*11;strokePath(g,[[x,-68],[x+5,-82],[x+15,-76],[x+17,-69]],skinTone[3],2.7)}for(const x of [25,31])strokePath(g,[[x,-67],[x+4,-50],[x+2,-30],[x+4,-15]],hairTone,4)}
 g.restore();const image=cv.toDataURL("image/png");if(portraitMemo.size>80)portraitMemo.clear();portraitMemo.set(key,image);return image;
}
function cardHTML(p,roll){
 const ovr=SFC.rating(p),[material,title]=SFC.tier(ovr),attrs=SFC.keys(p.role),gains=roll?.gains||{};
 return `<article class="football-card ${material}" aria-label="${esc(p.name)}, ${ovr} i rating, ${title}"><div class="card-foil"><div class="card-season">STUKERRT LEAGUE <span>S${String(SFC.seasonBook(state).number).padStart(2,"0")}</span></div><div class="card-hero"><div class="card-overall"><b>${ovr}</b><span>${SFC.posShort[p.role]}</span><i>${SFC.clubs[cardClub(p)][1]}</i></div><img class="card-face" alt="" src="${portrait(p)}"></div><div class="card-name">${esc(p.name)}</div><div class="card-attr">${attrs.map(k=>`<div title="${esc(k)}"><b>${p.attrs[k]}</b><span>${SFC.abbr[k]}</span>${gains[k]?`<em>+${gains[k]}</em>`:""}</div>`).join("")}</div><div class="card-base"><span>${title}</span><b>●</b><span>NR. ${p.num}</span></div></div></article>`;
}

