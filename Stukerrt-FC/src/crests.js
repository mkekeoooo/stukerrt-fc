"use strict";
// Draw a small original badge for each fictional club. The seven-cell motifs
// remain legible at the table's icon size; large versions add the club code.
const crestDesigns=[
 ["#972c3b","#f3dfb7",[".#####.","##.....","##.....",".#####.",".....##",".....##",".#####."]],
 ["#28556b","#bce4e5",["...#...","..###..",".##.##.","##...##","#######","##...##","##...##"]],
 ["#245946","#e3eee4",["##.#.##","##.#.##","##.#.##","...#...","~#~#~#~","#~#~#~#","~#~#~#~"]],
 ["#464276","#e5d6a8",["...#...","..###..",".##.##.","##...##","..###..",".##.##.","#######"]],
 ["#62502e","#ffdb87",["#..#..#","##.#.##","#######",".#####.","..###..",".#####.","#######"]],
 ["#29624e","#d4e5a5",[".....##","..####.",".#####.","#####.#",".####..","..##...","..#.#.."]],
 ["#59486d","#e5d7eb",["#..#..#","#######",".#####.","..###..",".......",".##.##.","##...##"]],
 ["#6b472b","#f5dfa4",["######.","##.#.##","#####.#","##.###.",".##.#..",".###...","..#...."]],
 ["#234a61","#dee9d9",["...###.","..##...",".##....",".##....",".##..#.","..####.","...##.."]],
 ["#78462f","#ffdb9a",["....##.","..####.","######.","##..###","###.###",".#####.","..###.."]],
 ["#384f5c","#e5e9d8",["#.....#","##...##","#######","#.#.#.#","#.#.#.#","#######","~#~#~#~"]],
 ["#35394f","#d9cbe7",["..###..",".#####.","##...##",".#.#.#.","..###..",".#####.","##...##"]]
];
const crestCache=new Map();
function crestURL(id,large=false){
 const style=crestDesigns[id]||crestDesigns[0],key=id+"/"+large;
 if(crestCache.has(key))return crestCache.get(key);
 const c=document.createElement("canvas");c.width=64;c.height=76;const g=c.getContext("2d");g.scale(2,2);
 const [base,ink,motif]=style;
 const shield=id%3===0?[[2,3],[30,3],[30,20],[27,27],[16,36],[5,27],[2,20]]:
  id%3===1?[[9,2],[23,2],[30,10],[30,25],[23,33],[16,36],[9,33],[2,25],[2,10]]:
  [[2,5],[8,5],[12,2],[20,2],[24,5],[30,5],[28,26],[16,36],[4,26]];
 g.beginPath();shield.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.closePath();g.fillStyle=base;g.fill();g.strokeStyle="#152321";g.lineWidth=2.2;g.stroke();g.strokeStyle=ink;g.lineWidth=1.1;g.stroke();
 g.fillStyle=ink;g.fillRect(7,7,18,.75);g.fillRect(11,28,10,.75);
 const cell=large?2.2:2.55,top=large?9:10;
 motif.forEach((row,y)=>[...row].forEach((v,x)=>{if(v==="#")g.fillRect(16-3.5*cell+x*cell,top+y*cell,cell+.05,cell+.05)}));
 if(large){g.fillStyle=ink;g.textAlign="center";g.font="bold 4.5px Arial";g.fillText(SFC.clubs[id][1],16,27)}
 const url=c.toDataURL();crestCache.set(key,url);return url;
}
function crest(id,large=false){return `<img class="club-emblem${large?" large":""}" alt="" width="${large?80:19}" height="${large?95:23}" src="${crestURL(id,large)}">`}
