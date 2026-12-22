import {hit,project} from '../src/broadcast.js';
const f=a=>a.map(v=>v.toFixed(1)).join(', ');
const G=(n,t,x,y)=>console.log(n,'ground',f(hit(t,x,y)));
const Z=(n,t,x,y,z)=>console.log(n,'z='+z,f(hit(t,x,y,[0,0,1],z)));
const X=(n,t,x,y,q)=>console.log(n,'x='+q,f(hit(t,x,y,[1,0,0],q)));
G('yellow far edge @x500',2.4,500,262);G('yellow far edge @x800',2.4,800,243);
G('table front bottom left',2.4,0,290);G('table front bottom right',2.4,240,275);
let z=hit(2.4,240,275)[2];Z('table top right',2.4,240,217,z);Z('table top left',2.4,0,222,z);Z('purple/blue split',2.4,208,250,z);
G('Toyota logo c',2.4,540,271);G('TOYOTA text L',2.4,615,264);G('TOYOTA text R',2.4,765,257);
G('bench person feet',2.4,560,245);G('front row feet (left)',2.4,300,268);G('standing Pacer feet',2.4,735,257);G('standing Pacer feet R',2.4,875,243);
let b=hit(2.4,735,257);Z('standing Pacer head',2.4,730,130,b[2]);
G('stanchion base L',2.4,1172,350);G('stanchion base near corner',2.4,1185,382);G('stanch base R?',2.4,1280,385);
G('hex logo L',2.4,43,582);G('hex logo R',2.4,182,580);G('hex top',2.4,110,560);G('hex bot',2.4,110,604);
G('crypto text L-base',2.4,200,573);G('crypto text R-base',2.4,460,556);G('crypto top',2.4,200,560);G('ARENA L base',2.4,206,587);G('ARENA R base',2.4,354,575);
G('center logo text R tip',2.4,245,443);G('yellow ball right',2.4,108,460);G('ball bottom',2.4,20,497);G('ball top',2.4,20,410);G('star top',2.4,70,406);G('star mid',2.4,122,478);G('S top R',2.4,218,420);G('S bot',2.4,200,460);
G('L logo L',2.4,745,326);G('L logo R',2.4,860,298);G('L logo top',2.4,800,296);G('L logo bot',2.4,800,327);
G('baseline text TL',2.4,1155,446);G('baseline text',2.4,1255,505);
for(const x of [30,210,430,680,880])G('near chair-top-as-ground '+x,2.4,x,620);
for(const zz of [27,29,31]){Z('near chair back top',2.4,430,625,zz);Z('front row head',2.4,410,572,zz);Z('front row head R',2.4,1080,516,zz)}
for(const zz of [31,34,36,38]){Z('2nd row head',2.4,150,660,zz);Z('2nd row headR',2.4,745,618,zz);Z('3rd row',2.4,860,690,zz)}
for(const yy of [0,20,60,100,140,170])console.log('crowd px y',yy,[-34,-38,-42,-46,-50,-55,-60].map(q=>q+':'+hit(2.4,500,yy,[0,0,1],q)[1].toFixed(1)).join('  '));
Z('aisle bot',2.4,315,190,-36);Z('aisle L',2.4,245,100,-45);Z('aisle top',2.4,262,0,-52);Z('aisleR top',2.4,312,0,-52);
X('stanch arm corner',2.4,1250,150,58);Z('LED board TL',2.4,1080,130,0);Z('LED board BR',2.4,1162,160,0);Z('arm end',2.4,985,170,0);Z('arm top right',2.4,1190,135,0);Z('arm far right',2.4,1268,200,0);Z('stanch base top near',2.4,1200,315,0);
Z('pad top',2.4,1200,190,0);Z('pad bottom',2.4,1200,310,0);Z('shotclock',2.4,1005,30,0);Z('clock right',2.4,1257,75,0);
G('photog1',2.4,1050,265);G('photog2',2.4,1080,285);G('photog3',2.4,1145,325);G('towels',2.4,1020,248);G('blue pad',2.4,980,252);G('yellow front right corner',2.4,1280,505);
