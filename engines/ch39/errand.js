/* The little travelling theatre. Artwork is drawn in a 960 by 720 aperture.
 * The duck's bill, a paw, the keepsake and the pocket share contact points.
 * All motion is evaluated from an exposure number, including after a resume. */
(function (root) {
  "use strict";
  const {hash, clamp} = root.Stain3Living;
  const pi = Math.PI, tau = 2*pi, sin = Math.sin, cos = Math.cos;
  const ease = x => (x=clamp(x), x*x*(3-2*x));
  const mix = (a,b,t) => a + (b-a)*t;
  const ink="#382133", gold="#ffd979", white="#fff6cc";
  function studio(canvas, cue, sound) {
    const overlay=cue.kind==="passage" || cue.kind==="detail";
    const c=canvas.getContext("2d",{alpha:overlay});
    const {id,key,action,object,stash,motion} = cue;
    const cel = id==="opening" || id==="home", field=id==="field" || id==="talk";
    const road = id==="ride" || id==="end", odd=id==="sane";
    canvas.width=960; canvas.height=720;
    let g=c;
    function shade(x,y,u,v,...colors) {
      const a=g.createLinearGradient(x,y,u,v);
      colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color));
      return a;
    }
    function halo(x,y,r,...colors) {
      const a=g.createRadialGradient(x,y,0,x,y,r);
      colors.forEach((color,i)=>a.addColorStop(i/(colors.length-1),color));
      return a;
    }
    function paint(fill,line,width=3) {
      if (fill) {g.fillStyle=fill;g.fill();}
      if (line) {g.strokeStyle=line;g.lineWidth=width;g.stroke();}
    }
    function oval(x,y,w,h,fill,line,width,a=0) {
      g.beginPath();g.ellipse(x,y,w,h,a,0,tau);paint(fill,line,width);
    }
    function path(data,fill,line,width=3) {
      const p=new Path2D(data);
      if(fill) {g.fillStyle=fill;g.fill(p);}
      if(line) {g.strokeStyle=line;g.lineWidth=width;g.stroke(p);}
    }
    function rect(x,y,w,h,fill,r=0,line,width=3) {
      g.beginPath();g.roundRect(x,y,w,h,r);paint(fill,line,width);
    }
    const pos=(x,y,s=1,a=0,h=s)=>{g.save();g.translate(x,y);g.rotate(a);g.scale(s,h);};
    const up=()=>g.restore();
    function speck(x,y,r,color) {
      pos(x,y,r);path("M0 -1 Q.1 -.1 .85 0 Q.1 .09 0 1 Q-.1 .09 -.85 0 Q-.08 -.1 0 -1",color);up();
    }
    function seed(i) {return hash(key ^ Math.imul(i,2654435769))/4294967296;}
    function stalk(x,y,h,a,glow) {
      pos(x,y,h/200,a);
      path("M0 0 Q-9 -96 0 -183",null,glow,3.7);
      path("M-3 -24 Q-52 -77 -43 -133 Q-5 -63 -3 -24 M-6 -62 Q9 -134 43 -139 Q5 -96 -6 -62",glow);
      for(let i=0;i<9;i++){
        const s=i%2?-1:1;
        oval(5*s-3,-134-i*7,4.7,11,glow,null,0,.5*s);
      }
      up();
    }
    function cloud(x,y,s) {
      pos(x,y,s);
      path("M-160 18 Q-158 -14 -113 -12 C-111 -63 -44 -51 -39 -35 C-29 -109 102 -100 98 -24 Q153 -31 171 9 Q133 28 -160 18","#fffae9bf");
      path("M-161 18 Q-68 9 -23 15 M27 6 Q145 8 174 8",null,"#fff7da",4);up();
    }
    function leaf(x,y,s,a,color) {
      pos(x,y,s,a);
      path("M0 0 C-40 -11 -42 -48 2 -86 Q43 -34 0 0",color,"#213c3988",2.4);
      path("M1 5 Q-5 -15 1 -65 M-1 -28 L-16 -42 M-1 -41 L14 -56",null,"#f8ed9a85",2.6);up();
    }
    function scene() {
      const plate=document.createElement("canvas");plate.width=960;plate.height=720;
      g=plate.getContext("2d",{alpha:false});g.lineJoin=g.lineCap="round";
      if(cel) {
        rect(0,0,960,720,shade(0,0,0,699,"#8fbeb8","#fff3be","#fed6a0"));
        cloud(164,168,.79);cloud(680,126,.99);
        path("M-12 327 Q64 231 204 294 Q328 201 512 307 Q775 213 1014 306 L999 720 H-11Z","#95baa0");
        path("M-22 380 Q135 239 345 366 C517 284 710 380 1011 271 V730 H-17Z","#c4d382");
        for(let i=0;i<23;i++) {
          const x=seed(i)*1050-53,y=349+seed(i+28)*83;
          oval(x,y,41+seed(i+57)*44,67,["#86a26e","#96b361","#aac466"][i%3],"#577658",2);
        }
        for(let i=0;i<4;i++){
          let x=[-30,823,51,901][i];
          const wood=shade(x,0,x+78,0,"#976044","#e0a76d","#975639");
          rect(x,-16,86,565,wood,16,"#623832",4);
          for(let j=0;j<6;j++)path("M"+(x+9+12*j)+" 0 q-11 83 2 174 t-3 233",null,"#6e422d72",2);
        }
        rect(0,390,960,150,shade(0,392,0,522,"#fac884","#9d5d3f"),3,"#60332f",5);
        for(let i=0;i<21;i++)oval(seed(i+30)*960,404+seed(i+69)*95,55*seed(i+46),3,null,"#6f39293f",1.7);
        for(let i=0;i<21;i++)leaf(42*i+20,i%2?-16:13,.63+seed(310+i)*1.28,pi+(seed(i)-.5)*1.9,["#497453","#68874f","#7b9e5e"][i%3]);
        if(id==="home"){
          rect(0,0,960,520,shade(0,0,0,526,"#14225a80","#9c40623b"));
          path("M-80 420 L1040 0 L1024 66 L-20 464 Z","#fab877","#663a30",5);
          for(let i=0;i<8;i++)rect(i*138,401-i*52,16,302,"#c98956",6,"#663a30",3);
        }
      } else if(field){
        rect(0,0,960,720,shade(0,0,0,570,"#5b6d80","#f6bf88","#fdda8d","#ae5e3a"));
        rect(0,0,960,720,halo(684,194,388,"#ffffdf","#ffdc89b4","#ff924100"));
        oval(684,194,67,67,"#fff7ce");
        path("M-20 365 Q204 251 331 336 Q531 278 674 331 C842 360 923 294 1005 278 L992 735 H-20Z","#a26548");
        for(let i=0;i<195;i++){
          const h=77+100*seed(i+35);
          stalk(1100*seed(i+225)-80,428+51*seed(i),h,.34+seed(i+506)*.51,["#af693b","#eaa455","#ce7138","#ffce72"][i%4]);
        }
        rect(0,355,960,365,shade(0,355,0,720,"#8d402100","#68321c","#452234"));
      } else if(road) {
        rect(0,0,960,720,shade(0,0,0,420,"#121d37","#525781","#d57f73","#fbad6a"));
        oval(717,117,57,57,"#ffefb8");
        oval(691,98,60,59,"#393e60");
        for(let i=0;i<75;i++)oval(960*seed(i+4),165*seed(i+97),1.6,1.6,"#ffe2a3a0");
        for(let i=0;i<45;i++){
          const h=135+149*seed(i+276);
          rect(i*24,482-h,31,h,"#302e42");
          for(let j=0;j<4;j++)if(seed(i*4+j)>.29)rect(i*24+9,502-h+j*32,7,12,"#ffb360a0",1);
        }
        for(let i=0;i<32;i++){
          const r=6+seed(i+41)*38;
          oval(seed(i+440)*960,299+seed(i+73)*160,r,r,i%3?"#f5b4695c":"#df4e535c","#ffc79234",3);
        }
        path("M-20 32 Q400 -48 1000 26 L1000 -21 H-20Z M-20 0 L164 0 L38 477 H-20Z M990 0 L875 0 L913 504 H990Z","#191325");
        rect(0,432,960,155,shade(0,433,0,580,"#763944","#211826","#3e2530"),24,"#120d1c",7);
        path("M0 466 Q478 477 965 469",null,"#daaa82",2.8);
      } else if(odd){
        rect(0,0,960,720,shade(0,0,0,630,"#56fffc","#00aec9","#fff776"));
        for(let i=0;i<14;i++){
          pos(480,332,1,i*tau/14);path("M0 0 L-81 -699 H65Z","#fdf78a42");up();
        }
        for(let i=0;i<10;i++){
          pos(67+105*i,141+15*sin(i),1,(i-4)*.11);
          rect(-6,40,12,442,"#b9ff34");oval(0,0,56,48,"#ffdb06","#cf690f",3);
          oval(-18,-12,6,7,ink);oval(22,-12,6,7,ink);oval(2,5,29,11,"#f76518");up();
        }
      } else {
        rect(0,0,960,720,shade(0,0,0,620,"#2a111e","#811f29","#280e23"));
        for(let i=-1;i<12;i++){
          const x=i*96;
          rect(x,0,96,650,shade(x,0,x+96,0,"#1e0b20","#8a2336","#c04437","#531130","#1e0b20"));
        }
        for(let i=-1;i<8;i++) {
          oval(i*163,2,163,90,"#9d2730","#ea9950",7);
          oval(i*163,-29,161,92,"#641429","#ec8447",3);
        }
        for(let i=0;i<15;i++){
          const x=i*70, y=119+26*sin(i*.72);
          oval(x,y,48,48,halo(x,y,48,"#ffd77aab","#f9873300"));oval(x,y,9,10,white);
        }
        rect(0,0,960,660,halo(492,381,501,"#ffaf5055","#300d1300"));
      }
      const floor=cel?["#f7ce8d","#d5936b","#a45b4f"]:odd?["#cdff00","#65ae13","#00ad93"]:
        field?["#c98142","#773e30","#452035"]:["#7e393f","#492237","#180f24"];
      rect(-6,513,972,220,shade(0,510,0,725,...floor),3,cel?"#774034":"#ffc175",4);
      for(let i=0;i<53;i++){
        const y=525+seed(i+31)*190, x=990*seed(i+341);
        oval(x,y,10+seed(i+121)*77,.5+seed(i)*1.75,cel?"#6f352021":"#f6bc761c");
      }
      for(let i=-1;i<8;i++)path("M"+(i*144)+" 518 l"+((i-3)*32)+" 210",null,"#3b192637",2.6);
      g=c;return plate;
    }
    let background;
    if (!overlay) {
    background=scene();
    const pat=document.createElement("canvas");pat.width=pat.height=96;
    const ctx=pat.getContext("2d"), grain=ctx.createImageData(96,96);
    for(let j=0;j<grain.data.length;j+=4){
      const value=seed(j)> .5 ? 0 : 255;
      grain.data.set([value,value,value,Math.round(seed(j+7)*13)],j);
    }
    ctx.putImageData(grain,0,0);
    // Bake the paper tooth and vignette into the moving background once.
    // Per-frame pattern resampling and a full-aperture radial gradient are
    // costly on the small software compositor.
    g=background.getContext("2d");
    rect(-6,-6,976,738,halo(481,337,615,"#44223300","#4b1e2100",cel?"#632a3329":"#230e2b87"));
    rect(0,0,960,720,g.createPattern(pat,"repeat"));g=c;
    }
    function keepsake(x,y,size,angle,squash=1,object=cue.object) {
      pos(x,y,size/squash,angle,size*squash);
      const brass=shade(-42,-50,38,57,"#fff2af","#ffca49","#e3882f","#99452a");
      const red=shade(-30,-40,31,38,"#ffb08a","#e55648","#ac2434");
      const stroke=cel?ink:"#5c252b";
      if(object==="button"){
        oval(0,0,57,57,red,stroke,4);oval(0,0,45,45,"#c93837","#ffbd83",4);
        for(const i of [-1,1])for(const j of [-1,1])oval(13*i,13*j,7.5,7.5,"#53192e","#ff9365",2);
        path("M-14 -14 L14 14 M-14 14 L14 -14",null,"#fff3cc",5);
      } else if(object==="star"){
        path("M0 -67 L20 -22 L66 -19 L32 12 L43 57 L0 33 L-45 58 L-32 11 L-67 -20 L-20 -23Z",brass,stroke,4);
        path("M0 -64 L0 1 L-64 -19 L-20 -22Z M0 0 L31 12 L43 55Z","#fff2bb");
      } else if(object==="bell"){
        oval(0,-49,11,16,null,stroke,10);oval(0,-49,11,16,null,"#f6a93d",5);
        oval(0,45,13,15,"#b05629",ink,3);
        path("M-57 38 C-30 11 -52 -43 0 -44 C51 -44 30 9 57 38Z",brass,stroke,4);
        rect(-58,30,116,14,"#ffd478",8,stroke,3);
        path("M-23 -4 Q-25 -26 -10 -30",null,white,7);
      } else if(object==="flower"){
        for(let j=0;j<8;j++){
          pos(0,0,1,j*pi/4);oval(0,-32,19,34,j%2?"#ffefcf":"#fffbdc",stroke,3);
          path("M0 -22 L1 -45",null,"#f6bc83",2);up();
        }
        oval(0,0,25,25,brass,stroke,3);
      } else if(object==="penny"){
        oval(3,4,57,57,"#9c402d",stroke,4);
        oval(0,0,56,56,shade(-42,-40,30,42,"#ffd291","#bb5c37","#ed9b55"),stroke,3);
        oval(0,0,48,48,null,"#ffd48f",3);
        for(let j=0;j<22;j++)oval(40*sin(j*tau/22),40*cos(j*tau/22),2,2,"#812f25");
        path("M-21 17 C-39 -11 -13 -25 -5 -12 C-13 -47 37 -29 19 -8 L34 -3 L16 4 Q4 26 -21 17","#a13c28","#ffc683",3);
      } else if(object==="feather"){
        path("M-43 53 C-62 19 -25 -53 56 -63 Q61 -43 42 -21 L20 -17 L37 -14 Q21 10 7 16 L-12 15 L-5 21 Q-24 47 -43 53","#83cdc0",stroke,4);
        path("M-58 68 Q-25 19 45 -52 M-21 23 L-26 -8 M4 -6 L11 -32 M3 -5 L23 -8",null,white,4);
      } else if(object==="key"){
        pos(0,0,1,.7);path("M0 -15 V58 H33 V40 H17 V28 H29 V15 H10 V-20",brass,stroke,4);
        oval(0,-34,30,29,brass,stroke,4);oval(0,-38,12,12,"#80432d",stroke,3);up();
      } else if(object==="moon"){
        path("M27 -55 C-54 -81 -92 27 -16 55 C19 67 49 47 58 12 C5 50 -29 -31 27 -55",brass,stroke,4);
        speck(27,-16,18,white);
      } else if(object==="leaf"){
        leaf(-31,54,1.59,.57,"#aad568");
      } else if(object==="acorn"){
        pos(0,0,1,.37);
        path("M-43 -14 C-45 30 -28 47 0 62 Q50 29 42 -17Z",shade(-41,0,46,0,"#f9b655","#9f442d","#582034"),stroke,4);
        path("M-4 -57 Q10 -65 3 -75",null,stroke,9);
        path("M-53 -14 Q-49 -65 6 -59 Q55 -55 55 -14 Q-2 6 -53 -14","#754133",ink,4);
        path("M-36 -31 L-24 -22 L-11 -32 L2 -23 L14 -33 L27 -25 L36 -32 M-16 -43 L-6 -37 L5 -48 L16 -40",null,"#ce8553",3);up();
      } else if(object==="shell"){
        path("M-26 44 Q-93 -1 -54 -22 Q-63 -40 -39 -45 Q-24 -68 -7 -57 Q14 -76 29 -50 Q58 -53 54 -27 Q84 -13 34 43 L28 53 L-31 53Z",shade(1,-53,2,51,"#fff1c4","#ffb182","#e36c56"),stroke,4);
        for(let i=-3;i<=3;i++)path("M0 40 Q"+(i*18)+" 5 "+(i*17)+" "+(-54+Math.abs(i)*10),null,"#c44d49",3);
      } else {
        oval(0,0,54,54,halo(-21,-33,89,"#e0ffff","#4ecdda","#117797","#152248"),ink,4);
        path("M-47 13 Q7 48 28 -36 C31 11 -8 69 -47 13","#bdf191");
        path("M-45 21 Q-32 -11 -4 -15 C-28 3 -26 23 -45 21","#f5d777");
        oval(-18,-32,16,8,"#fffceded",null,0,-.41);oval(-35,-17,4,4,white);
      }
      up();
    }
    function duck(x,y,lean,flap,jaw,blink,t,jump,targetX,targetY) {
      pos(x,y,1,lean);
      const outline=cel?ink:"#3c1e2b", w=cel?5:3.5;
      const body=cel?shade(0,-111,0,97,"#ffed80","#ffd04d","#f5a435"):
        halo(-73,-94,222,"#ffffae","#ffcd51","#e77423","#742e2d");
      const bill=shade(0,-103,0,-45,"#ffb03c","#fd7226","#a73526");
      // Feet scissor while running. The stance compresses on impact.
      for(const side of [-1,1]){
        const spin=jump*sin(t*19)*side;
        pos(side*52,62,1,spin*.51);
        path("M-12 0 Q-2 20 -19 40 Q-8 62 48 47 Q45 25 11 28 L12 0","#ea7228",outline,4);up();
      }
      path("M-120 -37 Q-180 -102 -198 -74 Q-179 -18 -126 6",body,outline,w);
      path("M-95 -42 C-134 -30 -149 -74 -193 -41 Q-148 94 -21 93 C116 99 146 -25 89 -72 Q-6 -92 -95 -42Z",body,outline,w);
      path("M-137 27 Q-51 119 64 56 Q-56 93 -137 27","#fff7a847");
      path("M-43 -40 Q-52 -110 15 -152 L81 -83 L88 -30 Q23 27 -43 -40",body);
      // A blue neckerchief identifies the little messenger in every world.
      pos(-34,-44,1,.14*sin(t*13)+flap*.27);
      path("M12 0 Q-59 -29 -118 -14 L-93 3 L-110 23 Q-60 11 5 17Z","#22648b",outline,3);
      path("M-10 10 L-80 0",null,"#75cdcf",3);up();
      path("M-47 -52 Q33 -27 102 -64 L107 -30 Q44 1 -47 -20Z",shade(-34,0,86,0,"#1f4567","#489bb5","#12466a"),outline,4);
      path("M-24 -35 Q34 -18 87 -39",null,"#d6eee0",3);
      oval(93,-31,11,13,gold,outline,3);
      // Eye line tips down before the bill takes the weight.
      const head=cel?shade(0,-221,0,-51,"#ffed88","#ffda56","#ffac32"):
        halo(1,-199,199,"#fff39a","#ffc43f","#cd5719");
      path("M-42 -79 Q-81 -112 -54 -167 Q-51 -216 3 -216 Q-23 -227 -20 -247 Q9 -249 26 -229 Q22 -244 37 -257 Q56 -249 58 -220 C158 -214 164 -87 90 -54 Q4 -27 -42 -79Z",head,outline,w);
      path("M-53 -147 Q-46 -190 -10 -198 M44 -240 L49 -222",null,"#fff7bb",6);
      const pupil=odd?2:1;
      for(const [ax,ay,s] of [[100,-149,.71],[41,-144,1]]){
        pos(ax,ay,s);
        // Rotate the eyeline back into head space. Leave the far eye
        // slightly converged. Both the pupil and its catchlight follow lids.
        const dx=targetX-x,dy=targetY-y;
        const glance=Math.atan2(dy*cos(lean)-dx*sin(lean)-ay,dx*cos(lean)+dy*sin(lean)-ax);
        const lid=1-clamp(blink+(s<1?.05:0));
        const u=(8*cos(glance)+(s<1?-1:1))*pupil,v=8*sin(glance)*lid*pupil;
        if(lid>.13){
          oval(0,0,21*pupil,29*lid*pupil,white,outline,3);
          oval(u,v,10.6*pupil,18*lid*pupil,ink);
          oval(u+1,v-7*lid,4.2*pupil,5.1*lid*pupil,white);
        }else path("M-17 3 Q0 15 18 3",null,ink,5);
        up();
      }
      oval(-10,-89,24,11,"#f472415e");
      // The cheap computer voice is delivered by the duck itself.
      // Keep a dark inner mouth between the two halves of the bill.
      if(jaw>.12) {
        pos(94,-89,1,0,jaw);
        path("M-9 -1 Q33 45 79 23 L84 -7Z","#5d1a2b",outline,2);
        oval(42,16,22,6,"#ef8272");up();
      }
      pos(90,-91,1,.01+jaw*.35);
      path("M-10 4 Q33 44 91 7 Q87 -4 46 -5Z",bill,outline,4);up();
      path("M75 -92 Q75 -124 118 -111 Q131 -110 151 -114 Q182 -120 187 -98 Q156 -74 83 -82Z",bill,outline,w);
      oval(116,-101,5,2.9,"#723420");path("M154 -106 Q176 -110 178 -101",null,"#ffdb6b",4);
      pos(7,15,1,flap);
      path("M11 0 Q-59 -62 -149 -28 Q-140 -8 -115 -7 Q-126 18 -95 18 Q-99 45 -69 40 Q-10 47 11 0",body,outline,w);
      path("M-107 -17 Q-53 -30 -18 -6 M-88 6 Q-43 -1 -36 7",null,"#fff2ad",4);up();
      up();
    }
    function cargo(x,y,front) {
      pos(x,y);
      const edge=ink;
      if(!front){
        oval(0,54,159,30,"#210f2390");oval(0,-29,117,37,"#32172a",gold,5);
      } else if(stash==="hat"){
        path("M-118 -27 Q-67 4 119 -30 L87 66 Q-2 91 -91 69Z",shade(-100,0,102,0,"#652039","#ab3a39","#501929"),edge,5);
        path("M-107 -1 Q-31 28 103 -6 L100 14 Q0 40 -101 18Z","#ef8c50",edge,3);
        path("M-145 -30 Q-28 23 144 -36",null,"#712033",20);
      }else if(stash==="cup"){
        oval(101,6,42,37,null,"#883e31",27);oval(101,6,42,37,null,white,17);
        path("M-113 -31 Q-99 92 6 84 Q109 85 114 -28 Q9 18 -113 -31",shade(-105,0,105,0,"#88c3b1","#fff3ca","#dc875f"),edge,5);
        for(let i=-1;i<=1;i++)speck(36*i,39,14,"#b43838");
      }else if(stash==="boot"){
        path("M-110 -23 Q-97 45 -115 57 C-194 48 -187 112 -141 110 L78 110 L111 -31 Q35 8 -110 -23",shade(-83,0,100,0,"#b95b33","#e8924b","#7c392e"),edge,5);
        rect(-165,86,254,22,"#44283b",8,edge,4);
        path("M-99 26 L-19 18 M-105 46 L-24 40",null,"#f6c883",8);
      } else {
        path("M-126 -29 Q7 13 123 -35 L108 82 L-4 118 L-106 77Z",shade(-120,-10,125,17,"#1f4769","#498899","#223952"),edge,5);
        g.setLineDash([7,6]);path("M-113 -13 L-94 66 L-1 102 L96 73 L108 -14 Q3 19 -110 -13",null,gold,3);g.setLineDash([]);
        for(const i of [-1,1])oval(i*94,3,9,9,gold,edge,2);
      }up();
    }
    function paw(x,y,a) {
      pos(x,y,1,a);
      const fur=shade(-70,-81,38,81,"#ffd88e","#d18a52","#82432f");
      const cuff=cue.sister&&id==="home"?"#ef8c96":id==="talk"?"#ffcd4e":"#d74d3a";
      path("M489 -70 L94 -65 L108 64 L496 30Z",cuff,ink,5);
      path("M418 -50 Q209 -44 138 -43",null,"#ffdeb794",6);
      path("M141 -58 Q101 -83 47 -51 Q0 -64 -40 -32 Q-76 0 -33 14 Q-27 46 16 42 Q45 74 133 53Z",fur,ink,5);
      path("M30 -21 Q-7 -10 -32 12 M47 3 Q16 18 12 42",null,"#834531",4);
      path("M136 -66 Q117 -12 138 58 L170 59 Q147 -6 168 -67Z",cuff,ink,5);
      up();
    }
    // A stub is two pieces of the same print. Clip along a seeded tear so the
    // perforations register when they meet. The tear follows the *seal*, not
    // the shot's camera key. The same nick is visible again in the bedroom.
    function stub(x,y,scale,angle,split,missing=false,reverse=false) {
      pos(x,y,scale,angle);
      const stamp=cue.stamp||0;
      const paper=["#ffdf99","#e6b4a3","#9dd2c0","#eecb82"][cue.story];
      const dye=["#883438","#793241","#274957","#842c2c"][cue.story];
      for (const sign of [-1,1]) {
        const tear=[[0,-83]];
        for(let j=1;j<14;j++)tear.push([((stamp*13+j*47)%19)-9,j*12-83]);
        g.save();
        g.translate(sign*split*86,sign*split*(stamp%2?31:-26));
        g.rotate(sign*split*.19);
        g.beginPath();g.moveTo(0,-83);
        for(const q of tear)g.lineTo(...q);
        g.lineTo(0,83);g.lineTo(190*sign,83);g.lineTo(190*sign,-83);
        g.closePath();g.clip();
        rect(-174,-72,348,144,shade(-159,-72,76,75,paper,"#fff0bc",paper),14,ink,5);
        rect(-159,-58,318,116,null,8,dye,3);
        for(const side of [-1,1]) {
          oval(173*side,0,15,16,ink);
          for(let j=0;j<8;j++)speck(side*(56+j*13),-42,3,dye);
        }
        g.textAlign="center";g.fillStyle=dye;g.font="bold 29px Georgia";
        g.fillText("Stained 3",0,-8);
        g.font="bold 16px Georgia";g.fillText("BERENSTEIN",0,21);
        for(const j of [-1,1]) {
          oval(j*125,4,21,25,null,dye,2);
          if(!missing || j<0) {
            g.font="bold 33px Georgia";g.fillText(reverse && j>0?"3":"E",j*125,15);
          }
        }
        for(let j=-4;j<=4;j++)oval(20*j,42,3.2,3.2,j+4===stamp%9?ink:dye);
        g.restore();
      }
      up();
    }
    function letter(x,y,s,a) {
      pos(x,y,s,a);
      path("M-32 -49 H31 V-26 H22 L19 -36 H-8 V-8 H10 L12 -17 H21 V14 H12 L10 6 H-8 V35 H19 L24 23 H34 L31 49 H-32 V39 L-24 37 V-37 L-32 -39Z",
        shade(-38,-40,31,42,"#fff3b9","#f7b746","#da693b"),ink,4);
      path("M-17 -37 V34",null,"#fff3ba",3);up();
    }
    function chair(x,y,s,fold) {
      pos(x,y,s);
      for(const side of [-1,1])rect(83*side-8,6,16,113,"#532935",7,ink,4);
      rect(-96,-124,192,174,shade(0,-121,0,63,"#e5704d","#9d2e42","#502334"),42,ink,6);
      rect(-80,-110,160,146,null,32,"#ffbc75",3);
      for(let i=-1;i<=1;i++)oval(i*42,-46,6,7,"#6b2434");
      rect(-101,51-68*fold,202,42+58*fold,"#ae3946",19,ink,5);
      rect(-94,46-72*fold,188,15,"#e97354",7);
      for(const side of [-1,1])rect(95*side-15,2,30,68,"#eab45b",9,ink,4);
      up();
    }
    function thread(x,y,u,v,bend) {
      const p=new Path2D();p.moveTo(x,y);p.bezierCurveTo(x+84,y+bend,u-64,v-bend,u,v);
      g.strokeStyle="#572238a0";g.lineWidth=7;g.stroke(p);
      g.strokeStyle="#e64837";g.lineWidth=4;g.stroke(p);
    }
    function ticketShot(frame) {
      const t=clamp((frame-cue.start)/(cue.end-cue.start-1));
      const hit=Math.max(.21,Math.min(.79,sound.hit));
      const a=ease(t/hit), b=ease((t-hit)/(1-hit));
      const fly=sin(pi*a), drop=sin(pi*b), j=cue.story;
      const back=cue.camera===2, pan=cue.camera%2?1:-1;
      const scale=1.055+(back?1-t:t)*(.055+.13*cue.range);
      pos(480,360,scale);
      g.translate(-480+pan*(t-.5)*45,-360+sin(pi*t)*7);
      g.drawImage(background,0,0);
      if(field)for(let i=0;i<13;i++)stalk(i*90-98,572,151+seed(i+7)*85,.38+.29*sin(7*t+i),"#f5ba629e");
      const left=328+51*a-34*b,y=369+13*sin(t*5);
      let X=left+149,Y=y-72-41*fly,cut=0,angle=-.12+.17*a,zoom=1.12;
      const tear=j===1, name=j===2, seat=j===3;
      if(id==="opening"){
        cut=tear?a:.09*fly;
        X+=112*b;Y+=104*b-101*drop;
        if(name){X=left+135+91*b;Y=y+5-164*a+122*b;}
        if(seat)chair(665,433,.97,1-b);
      }else if(field){
        X=moveX();Y=334-145*fly+106*b-74*drop;
        cut=tear?1-b*.87:0;
        angle+=id==="field"?.55*sin(t*6):.1*fly;
        if(seat)chair(681,422,.98,1-b);
      }else if(road){
        cargo(677,471,false);
        X=mix(381,677,id==="ride"?a:1-a);Y=mix(276,488,id==="ride"?a:1-a)-120*fly;
        cut=tear?.58*(1-a):0;
      }else if(id==="cinema"){
        X=mix(302,655,a);Y=318-84*fly+102*b;
        if(seat)chair(664,418,1.03,1-a);
        else{
          rect(563,164,188,344,"#7c3433",28,ink,6);
          rect(580,184,154,223,"#b86343",19,gold,3);
          oval(657,306,61,74,"#3c1a28",gold,6);
          rect(586,380,138,15,ink,7,gold,3);
        }
        if(cue.fate===0){X-=236*b;Y-=112*drop;}
        if(cue.fate===1)keepsake(X+123*b,Y-69*b,.72*b,2*b);
        if(cue.fate===2)zoom-=.43*b;
        if(cue.fate===3)Y+=112*b;
      }else if(id==="home"){
        cut=tear?1-a:0;
        X=left+127+66*(1-a);Y=242+117*a-63*fly;
        if(seat)chair(684,431,.95,1-a);
      }
      function moveX(){return id==="field"?181+510*t:633-202*a;}
      const tx=field?X-53:road?X-88:seat?341:left+19;
      const ty=field?Y+100:road?Y+59:y+28;
      oval(tx,543,169,19,"#2f15284a");
      if(name)thread(tx-140,ty+91,X,Y,142*sin(5*t));
      if(!road || id==="end" || a<.99)
        stub(tx,ty,zoom*(field?.77:1),angle,cut,name && (id!=="home" || a<.85));
      if(id==="opening" && cue.ancestor!==object){
        // Sister keeps the stub's old charm as she exchanges the new one.
        const leftEdge=tx-128*zoom-60*cut;
        keepsake(leftEdge,ty+37*zoom,.41,-.25+.16*fly,1,cue.ancestor);
      }
      if(name) {
        const knot=X-84+11*sin(t*7);
        thread(knot,Y+26,X,Y+14,20);
        keepsake(knot,Y+20,.76,.14*sin(t*9));
        letter(X,Y,1.17,angle+.21*sin(t*9));
      }
      else keepsake(X,Y,.86+.17*fly,angle+.88*fly);
      if(road)cargo(677,471,true);
      if(cel || id==="talk"){
        const handX=tx+211+(id==="home"?201*(1-a):161*b);
        paw(handX,ty+48+29*drop,.09-.13*a);
      }
      if(tear && id==="home")for(let i=0;i<6;i++){
        if(b>i/8)path("M"+(tx-13)+" "+(ty-56+i*20)+" l25 6",null,"#be3d31",5);
      }
      if(field)for(let i=0;i<12;i++)stalk(21+i*95,757,144+seed(i)*72,.52*sin(t*5+i),"#90502d");
      up();
    }
    // The running negative is visible behind this cel. Keep the faces,
    // credits, typewriter and close dialogue clear of opaque cutaways.
    // A second camera for later replies. Rack from the old punched charm to
    // the new one, let the thread pull taut, then show where the token went.
    // The physical contact is the same sample used for the scored accent.
    function closeup(frame) {
      const t=clamp((frame-cue.start)/(cue.end-cue.start-1));
      const hit=Math.min(.78,Math.max(.22,sound.hit));
      const a=ease(t/hit), b=ease((t-hit)/(1-hit)), arc=sin(pi*a), tail=sin(pi*b);
      const side=(cue.camera&1)?1:-1;
      const z=1.08+.17*(cue.camera>1?1-t:t);
      pos(480,360,z);g.translate(-480+side*(t-.5)*62,-360);
      g.drawImage(background,0,0);
      const same=cue.object===cue.ancestor;
      let x=302+146*a,y=372-121*arc;
      if(road){
        const open=action==="search"?a:1-a;
        cargo(548,456,false);
        stub(548,412-179*open,.88,.12-.23*open,.11*arc);
        x=553-80*open;y=493-211*open;
        if(action==="click") y+=57*b;
      }else if(id==="cinema"){
        const seats=cue.fate%2?2:1;
        for(let i=0;i<seats;i++)chair(480+(i-.5*(seats-1))*268,387,1.14,1-a);
        x=480+(seats-1)*126;y=214+168*a-44*tail;
        stub(x-68,429,.67,-.16,.12*tail);
      }else if(field){
        const grab=action==="answer"||action==="snag";
        const sweep=action==="trail"?424:221;
        x=260+sweep*a+(grab?126:43)*b;y=350-132*arc+(grab?89:-62)*b;
        if(cue.story===2)letter(x-85,y-37,.9,.14-.38*arc);
        else if(cue.story===1)stub(x-4,y+87,.71,.14-.2*arc,.67*(1-a));
        if(grab)paw(817-275*a+121*b,436-48*arc,-.13+.22*tail);
        for(let i=0;i<9;i++)stalk(60+i*114,680,168+seed(i)*118,.25*sin(7*t+i),"#cf8a3f");
      }else{
        stub(476,388,1.42,-.09+.16*a,cue.story===1?b:.06);
        x=655-191*a;y=234+86*a-31*arc;
        paw(x+124+121*b,y+15+158*b,-.04+.22*tail);
      }
      if(!same){
        const oldX=270-41*a,oldY=467-61*arc;
        thread(oldX,oldY,x,y,136*(1-a)+21*tail);
        keepsake(oldX,oldY,1.04-.45*a,-.21*a,1,cue.ancestor);
      }
      oval(x,552,86,14,"#37122c4d");
      keepsake(x,y,.93+.32*a,.32*arc-.15*b,1-.09*tail);
      if(road)cargo(548,456,true);
      up();
    }

    function passage(frame) {
      const t=clamp((frame-cue.start)/(cue.end-cue.start-1)), u=ease(t);
      const arc=sin(pi*t), offset=cue.camera%2?1:-1;
      const m=cue.motion, story=cue.story;
      const anchor=cue.kind==="detail", turn=cue.fate;
      g.clearRect(0,0,960,720);
      g.save();
      g.globalAlpha=ease(Math.min(t,1-t)*8)*.96;
      const rail=cue.camera<2?195:764;
      const land= /bury|snag|catch|tuck|wrap|pocket|hide|jam|fold|listen|match|stamp|search|click/.test(action);
      const away= /flutter|rise|drift|slip|project|recover|unwind|reverse|roll|lose|loose|reject/.test(action);
      const crossing=field && id!=="talk" && !land;
      let x=crossing?480+offset*418*(2*u-1):rail+offset*66*(u-.5);
      let y=557-arc*(crossing?127+104*m:50)+(land?90*(u-.5):away?96*(.5-u):0);
      if(odd || id==="home"){x=rail+(rail<400?1:-1)*53*arc;y=562-arc*53;}
      const z=(anchor?.89:.65+.28*cue.range)*(.81+.22*arc);
      const angle=.12*sin(10*t)+offset*(away?.77:land?.26:.13)*(t-.5);
      const split=action==="match"||action==="recognize"?1-u:action==="snip"||action==="scatter"?u:turn===1?.48*arc:0;
      oval(x,625,72*z*(1-.27*arc),10*z,"#23122545");
      if(story===2 || action==="thread" || action==="tangle" || action==="unwind"){
        thread(x-99*offset,623,x,y,arc*(turn+1)*23);
        letter(x-51*z,y+14*z,z*.84,angle);
      }
      if(story===3 && !crossing)chair(x,y+17,z*.57,land?1-u:u);
      if(story===1 || action==="reprint" || action==="trace" || action==="match")
        stub(x,y,z*.46,angle,split,false,odd&&action!=="reprint");
      if(story===0 && !odd){
        pos(x-42*z,y+39*z,.33*z);
        duck(0,0,-.09+.12*arc,.43*sin(14*t),.07+.26*arc,clamp(1-Math.abs(t-.68)*31),t,arc,180,-151);
        up();
      }
      if(action==="reprint" || action==="trace" || action==="echo" || cue.returning) {
        // Show both stamps, including the previous film's last impression.
        keepsake(x-55*z,y-68*z,z*.57*(1-.55*u),-.4*u,1,
          action==="reprint"?root.Stain3Living.objects[cue.stamp]:cue.ancestor);
      }
      const shake=land?sin(15*t)*Math.exp(-6*t):.07*sin(t*11);
      keepsake(x+26*z,y-(story===0?6:36)*z-arc*22,z*(anchor?.94:.73),angle+shake+(action==="roll"?tau*t:0));
      if(action==="project" || action==="admit" || action==="reverse"){
        if(turn===1)keepsake(x+92*z*arc,y-64*z,.47*z,angle);
        if(turn===2)stub(x+54*z,y+34*z,.28*z,-angle,arc);
      }
      g.restore();
    }

    function draw(frame) {
      const t=clamp((frame-cue.start)/(cue.end-cue.start));
      const dt=t-sound.hit;
      const lead=clamp(t/sound.hit), follow=clamp(dt/(1-sound.hit));
      const before=ease(lead), after=ease(follow);
      const lift=Math.max(0,sin(pi*lead)), kick=sin(pi*follow);
      const bounce=Math.exp(-11*Math.max(0,dt))*sin(32*Math.max(0,dt));
      const running=id==="field" || action==="catch" || action==="save";
      const direction=cue.key%2?-1:1;
      pos(480,360,1.015+.045*ease(t));
      g.translate(-480+direction*(t-.5)*17,-360);
      g.drawImage(background,0,0);
      if(road)for(let i=0;i<10;i++){
        const x=1080-(seed(i)*1080+930*t)%1080;
        const y=158+seed(i+33)*212;
        oval(x,y,6+seed(i+55)*25,7+seed(i+55)*22,i%2?"#fbe39d83":"#f7765d76");
      }
      if(id==="cinema"){
        path("M101 -10 L640 625 H929 L262 -10Z","#ffe28c21");
        path("M790 -10 L87 625 H387 L870 -10Z","#fff2be19");
      }
      if(field)for(let i=0;i<11;i++)stalk(i*111-141,521,205+seed(i+7)*75,.32+.25*sin(7*t+i),"#efb7509e");
      for(let j=0;j<31;j++) {
        const r=seed(61+j);
        oval((seed(j+342)*980+t*(field?221:65))%980,seed(625+j)*528+13*sin(6*t+j),.8+2*r,1+2*r,"#fff8cd9c");
      }
      let x=278+motion*34, y=453, tilt=.04*sin(8*t)-.09*bounce, flap=.12*sin(9*t);
      if(running){
        x+=mix(-184,20,before)+70*after;
        y-=Math.abs(sin(t*18))*(1-before)*34+kick*24;
        flap+=.2+.77*lift+.29*sin(t*19);
      } else {
        x+=before*33+after*16;
        y-=sin(t*6)*5+19*lift;
        flap+=.21*lift+.38*kick;
      }
      if(action==="guard" || action==="keep")flap+=1.12*after;
      if(action==="hide")tilt+=after*.31;
      if(action==="take")tilt-=kick*.27;
      if(action==="stow" || action==="unpack")tilt+=.23*(action==="stow"?before:1-before);
      if(action==="bounce" || action==="escape" || action==="gust") {
        x+=104*after; tilt+=.22*after; flap+=.68*kick;
      }
      const bx=x+182*cos(tilt)+97*sin(tilt),by=y+182*sin(tilt)-97*cos(tilt);
      let ox=bx+47,oy=by-20,size=1.05,angle=dt*1.2*direction;
      let hand=false,px=0,py=0;
      if(id==="opening"){
        const loose=action==="catch"||action==="save";
        ox=mix(loose?931:725,ox,before);oy=mix(loose?461:322,oy,before);
        oy-=lift*(loose?212:42)+24*bounce;angle+=loose?lead*tau:lead*.38;
        if(!loose){hand=true;px=ox+73+290*after;py=oy+46+64*after;}
        if(action==="save")oy+=sin(lead*pi*2)*52;
        if(action==="hide"){ox+=100*after;oy+=110*after;}
      }else if(field && id==="field"){
        const wind=action==="gust", arc=action==="bounce";
        ox+=mix(0,315,after)+94*(1-before);
        oy-=lift*103+kick*(wind?185:133)-after*(wind?-110:188);
        if(arc)oy-=78*Math.abs(sin(follow*6.28));
        if(!wind)angle+=follow*tau;
      }else if(id==="talk"||id==="home"){
        const arrive=id==="talk";
        if(arrive) {
          ox+=mix(324,0,before);oy-=166*lift;
          hand=true;px=ox+113+151*after;py=oy+34+112*after;
        }else{
          ox+=after*212;oy-=after*104+kick*28;angle-=.34*after;
          hand=true;px=ox+74+340*(1-before);py=oy+31;
        }
      }else if(road){
        cargo(708,482,false);
        const drop=action==="stow";
        const p=drop?before:1-before;
        ox=mix(ox,708,p);oy=mix(oy,492,p)-183*lift;
        if(drop)oy+=after*43;
        angle+=p*pi*.76;
      }else if(id==="cinema"){
        // The brass iris opens when the keepsake earns its own ticket.
        const aperture=.05+.95*ease(lead+.05)-.71*after;
        rect(708,168,275,391,"#632136",19,gold,6);
        rect(729,194,237,322,"#35192d",8,"#dda653",3);
        oval(808,357,82,102,"#d58f44",ink,6);
        oval(808,357,68*aperture,85*aperture,"#1f1629",gold,4);
        ox=mix(ox,808,before);oy=mix(oy,357,before)-120*lift;
        size*=1-.97*ease(follow*1.6);
        pos(774-180*after,452-39*kick,1,-kick*.25);
        rect(-94,-32,188,64,"#fccc82",9,ink,3);
        rect(-82,-24,164,48,null,7,"#ad4242",3);
        for(let z=-2;z<=2;z++)speck(z*29,0,12,"#a63437");up();
      }else if(odd){
        ox+=92;oy+=62*sin(10*t);
        if(action==="copy")for(let j=0;j<5;j++)keepsake(ox+after*215*cos(j*1.25),oy+after*138*sin(j*1.25),.72*after,after*j);
        if(action==="deny"){ox+=after*471;oy-=kick*185;}
        if(action==="tax"){ox+=after*119;size*=1-.79*after;}
        if(action==="squash")oy+=after*135;
      }
      oval(x-10,575,190,24,"#35152037");oval(x,573,125,16,"#26102548");
      oval(ox,558,42+24*clamp(oy/500),11,"#36102137");
      if(hand)paw(px,py,-.05+.17*kick);
      // The messenger sees the keepsake first. On a hand-off, the gaze
      // leads the reach and settles onto the paw after contact.
      const beat=(frame-cue.start)/24, duration=(cue.end-cue.start)/24;
      const blinkAt=Math.min(.56*duration,sound.hit*duration-.24);
      const blink=clamp(1-Math.abs(beat-blinkAt)/(.069+.057*motion));
      const look=hand?ease((dt+.055)*3.6):0;
      const jaw=odd?(sound.bill[frame-cue.start] || 0):.05+clamp(1-Math.abs(dt+.061)*9)*.88;
      duck(x,y,tilt,flap,jaw,blink,t,running?1:.24,
        mix(ox,px,look),mix(oy,py,look)-18*lift);
      const stretch=action==="squash"?1-.78*after:1-.14*bounce;
      keepsake(ox,oy,size,angle,stretch);
      if(road)cargo(708,482,true);
      if(action==="hide")leaf(712,613,2.92,-.56-.12*sin(t*4),"#5c935f");
      if(id==="field" || id==="talk"){
        for(let i=0;i<12;i++){
          const j=i<6?i*28-120:810+(i-6)*27;
          stalk(j,775,211+seed(i)*245,.05+.21*sin(4*t+i*.3),"#6b342a");
        }
      }else if(cel){
        for(let i=0;i<11;i++){
          const j=i<6?i*35-21:738+(i-6)*54;
          leaf(j,768,1.2+seed(i)*1.4,.11*sin(6*t+i)+.42*(i<6?1:-1),["#39644f","#50885f","#809b52"][i%3]);
        }
      }
      if(dt>0 && dt<.20)for(let i=0;i<7;i++){
        const a=i*tau/7+motion,r=57+dt*242;
        speck(ox+cos(a)*r,oy+sin(a)*r,(i%2?9:17)*sin(dt*pi*5),white);
      }
      up();
    }
    c.lineJoin=c.lineCap="round";
    return overlay ? passage : cue.kind==="cutaway" ? closeup : cue.story && !odd ? ticketShot : draw;
  }
  // A small translucent strip of the *current* photographed picture slides
  // with the tape. No readback or retained frame history. Never blank a frame.
  root.Stain3Tracking=function(canvas,video,tape,frame) {
    const c=canvas.getContext("2d"), {amount,key,start,end,ghost}=tape;
    const w=canvas.width,h=canvas.height,t=(frame-start)/24;
    c.clearRect(0,0,w,h);
    if(!video.videoWidth || video.readyState<2)return;
    const a=amount*ease(Math.min(frame-start,end-frame)/16);
    const v=video.videoHeight/h, phase=t*.49+(key%117);
    const y=32+(h-82)*(.5+.5*sin(phase*.41));
    c.globalAlpha=.22*a;
    c.drawImage(video,1.2+3.8*a*sin(phase),.35,w,h);
    for(let i=0;i<4;i++){
      const row=y+2.5*i, dx=(1.5+6*a)*sin(t*3+i*.55+ghost);
      c.globalAlpha=(.08+.09*i)*a;
      c.drawImage(video,0,row*v,video.videoWidth,2.5*v,dx,row,w,2.5);
    }
    c.globalAlpha=.17*a;
    c.drawImage(video,0,(h-12)*v,video.videoWidth,5*v,4*sin(t*2.4),h-11,w,5);
    c.globalAlpha=1;
  };
  root.Stain3Errand=studio;
})(globalThis);
