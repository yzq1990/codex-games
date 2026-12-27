import * as T from 'three'

type XYZ = [number, number, number]
type Dice = () => number
const { sin, cos, PI } = Math
const sides = [-1, 1]
const rgb = (value: number) => new T.Color().setHex(value, T.LinearSRGBColorSpace)
const ink = 0x152637, jade = 0x266368, gold = 0xf6a740, silk = 0x378595

// One metre on the composition grid spans one tenth of a landscape frame.
// The sunset uses a small repeatable noise table and three bands of karst.
function sunset(dice: Dice, sun: T.Vector2, extent: T.Vector2, clock: {value: number}) {
  const data = Uint8Array.from({length: 256 * 256}, () => dice() * 256)
  const noise = new T.DataTexture(data,256,256,T.RedFormat)
  noise.wrapS = noise.wrapT = T.RepeatWrapping
  noise.minFilter = noise.magFilter = T.LinearFilter
  noise.needsUpdate = true
  const backdrop = new T.Mesh(new T.PlaneGeometry(2,2), new T.ShaderMaterial({
    uniforms: { tex: {value:noise}, sun: {value:sun}, extent:{value:extent}, clock },
    depthTest:false, depthWrite:false,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv;
        gl_Position=vec4(position.xy,1.,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform vec2 sun, extent;
      uniform sampler2D tex;
      uniform float clock;
      float n(vec2 p) { return texture2D(tex,p/256.).r; }
      float fb(vec2 p) {
        float f=.52*n(p);
        mat2 m=mat2(1.72,1.18,-1.18,1.72);
        p=m*p+57.; f+=.265*n(p);
        p=m*p+57.; f+=.13*n(p);
        p=m*p+57.; f+=.063*n(p);
        p=m*p+57.; f+=.032*n(p);
        return f;
      }
      float hill(float d,float width) {
        return 1.-smoothstep(.07,1.,abs(d)/width);
      }
      void main(){
        vec2 p=(q-sun)*extent;
        float r=length(p);
        
        float halo=exp(-1.6*r);
        float rise=smoothstep(-1.8,4.1,p.y+.38*abs(p.x));
        vec3 sky=mix(vec3(.68,.772,.778),vec3(.013,.232,.361),rise);
        sky=mix(sky,vec3(1.,.389,.137),smoothstep(.15,.97,exp(-.21*r))*.98);
        sky+=vec3(.57,.63,.389)*exp(-r*.63);
        float glow=exp(-abs(r-1.67)*2.2);
        sky+=vec3(.35,.30,.16)*glow;
        vec3 disc=mix(vec3(1.,.401,.088),vec3(1.,.991,.71),smoothstep(-1.85,1.41,p.y));
        sky=mix(sky,disc,1.-smoothstep(1.651,1.665,r));

        // Wind-sheared strips of cirrus, with the lowest edges catching light.
        vec2 wind=vec2(p.x*.57+clock*.012,p.y*2.4-.17*p.x);
        float streak=fb(wind+vec2(24.,1.7*fb(wind*.31+83.)));
        float cover=smoothstep(.442,.712,streak);
        vec3 lit=mix(vec3(.99,.64,.41),vec3(1.,.925,.65),exp(-r*.53));
        vec3 cirrus=mix(lit,mix(vec3(.126,.278,.406),vec3(.981,.411,.146),exp(-.33*r)),smoothstep(.53,.72,streak));
        sky=mix(sky,cirrus,cover*(.16+.61*smoothstep(.87,3.4,r)));
        float path=fb(vec2(p.x*.38+79.,p.y*7.8+5.+fb(wind*.54)) + clock*.008);
        sky=mix(sky,lit,.46*smoothstep(.55,.76,path)*smoothstep(.0,.82,abs(p.y)));

        float solar=exp(-abs(p.x)*.38);
        for(int i=0;i<3;i++){
          float k=float(i);
          float x=p.x+.212*(fb(vec2(p.x*2.64+11.*k,p.y*2.3+31.52*k))-.5)
                    +.021*n(vec2(p.x*43.,p.y*54.))+.061*p.y*(k-1.1);
          float coasts=fb(vec2(.9*x,17.8*k+4.4));
          float tops=-3.11-.67*k+1.83*coasts;
          tops+=1.58*hill(x+4.42+k*.52,.691+k*.394)
              +1.23*hill(x+5.45+k*.82,.83)
              +1.6*hill(x+7.4+k*.86,1.18)
              +1.29*hill(x+6.81-.26*k,.581)
              +1.94*hill(x-4.64-k*.32,.762)
              +1.31*hill(x-3.38+k*.21,1.11)
              +.89*hill(x+2.55-k*.38,.63)
              +1.12*hill(x-.77+k*.31,1.27);
          tops+=.39*fb(vec2(x*7.21,9.*k))+ .096*n(vec2(x*56.,k*13.));
          float dy=tops-p.y;
          vec3 deep=mix(vec3(.213,.462,.575),vec3(.017,.134,.184),.5*k);
          vec3 ridge=mix(deep,vec3(1.,.552,.31),solar*(1.-k*.16));
          vec3 fog=mix(vec3(.75,.84,.817),vec3(1.,.827,.554),solar);
          float face=fb(vec2(7.*x+p.y, p.y*1.73+32.*k));
          ridge+=vec3(.173,.157,.123)*(face-.482);
          ridge+=vec3(.139,.08,.028)*smoothstep(.397,.652,face)*smoothstep(.15,.75,coasts);
          ridge=mix(ridge,fog,.781*smoothstep(.027,2.34,dy+face*.54));
          sky=mix(sky,ridge,smoothstep(-.015,.011,dy)*(.79+.1*k));
        }
        // Thin banks of morning mist in the valley.
        vec2 water=vec2(p.x*.71-clock*.018,p.y*2.3+6.1);
        float billow=fb(water*.57+3.);
        float swell=fb(water+vec2(.42,2.11*billow-.04*p.x));
        float crest=.57*swell+.43*billow;
        vec3 cold=mix(vec3(.052,.264,.367),vec3(.42,.522,.652),solar);
        vec3 warm=mix(vec3(.762,.89,.88),vec3(1.,.902,.712),solar);
        vec3 cloud=mix(cold,warm,smoothstep(.29,.64,crest));
        cloud+=vec3(.34,.139,.052)*smoothstep(.45,.64,swell);
        float amount=smoothstep(-.51,1.431,-p.y-4.51+crest*4.57);
        sky=mix(sky,cloud,amount*.47);
        sky=mix(sky,vec3(.035,.146,.209),smoothstep(3.7,8.1,-p.y+fb(water))* .81);
        sky+=vec3(.13,.055,.015)*halo;

        // A cool pool of negative space at the left edge for the title.
        float shade=1.-smoothstep(.224,.609,q.x);
        shade*=smoothstep(11.,14.5,extent.x);
        shade=max(shade,.96*(1.-smoothstep(.20,.67,q.y))*smoothstep(10.5,15.,extent.y));
        sky=mix(sky,vec3(.003,.063,.119)+vec3(.09,.147,.157)*q.y,.888*shade);
        sky*=.8+.22*smoothstep(.02,.34,min(q.x,1.-q.x)+.21*(1.-abs(2.*q.y-1.)));
        sky+=(n(gl_FragCoord.xy+.5)-.5)*.023;
        gl_FragColor=vec4(sky,1.);
      }`
  }))
  backdrop.frustumCulled=false
  backdrop.renderOrder=-10
  return {backdrop,noise}
}

// All parts in a rigid prop share one instanced draw. Surface colours are an
// authored display palette. Warm highlights face the setting sun.
class Blocks {
  frames: T.Matrix4[]=[]
  colors:number[]=[]
  put(m:T.Matrix4,c:number,light=0) {
    this.frames.push(m)
    const color=rgb(c)
    this.colors.push(color.r,color.g,color.b,light)
  }
  box(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rz=0,ry=0,rx=0,light=0) {
    const matrix=new T.Matrix4().makeRotationFromEuler(new T.Euler(rx,ry,rz,'YXZ'))
    this.put(matrix.scale(new T.Vector3(w,h,d)).setPosition(x,y,z),c,light)
  }
  beam(a:XYZ,b:XYZ,w:number,c:number,thickness=w,light=0) {
    const start=new T.Vector3(...a),end=new T.Vector3(...b)
    const dir=end.clone().sub(start),length=dir.length()
    const rot=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),dir.normalize())
    this.put(new T.Matrix4().compose(start.lerp(end,.5),rot,new T.Vector3(w,length+.002,thickness)),c,light)
  }
  make(mist=0,shade=0xe79760,sun=1) {
    const geo = new T.BoxGeometry()
    geo.setAttribute('paint',new T.InstancedBufferAttribute(new Float32Array(this.colors),4))
    const mat=new T.ShaderMaterial({
      uniforms:{mist:{value:mist},shade:{value:rgb(shade)},sun:{value:sun}},
      vertexShader:`
        attribute vec4 paint;
        varying vec3 color;
        varying vec2 edge;
        varying float height;
        uniform float mist;
        uniform float sun;
        uniform vec3 shade;
        void main(){
          mat4 m=modelMatrix*instanceMatrix;
          vec3 norm=normalize(mat3(m)*normal);
          float direct=max(0.,dot(norm,normalize(vec3(.92*sun,.66,-.87))));
          float top=max(norm.y,0.);
          vec3 sky=vec3(.611,.713,.824)+top*vec3(.26,.22,.17);
          vec3 shine=vec3(1.321,.82,.312);
          vec3 base=paint.rgb;
          color=base*sky+direct*(shine*base+vec3(.21,.101,.025));
          vec3 obj=(instanceMatrix*vec4(position,1.)).xyz;
          float high=smoothstep(-1.19,.131,obj.y);
          color*=mix(vec3(.451,.621,.823),vec3(1.),high);
          color=mix(color,paint.rgb,paint.a);
          float glow=clamp((.391-sun*obj.x)*.154,0.,1.);
          color+=vec3(.131,.052,.013)*glow*glow*smoothstep(-.9,.3,obj.y);
          color=mix(color,shade,mist*(1.-.52*paint.a));
          height=position.y;
          edge=uv;
          gl_Position=projectionMatrix*viewMatrix*m*vec4(position,1.);
        }`,
      fragmentShader:`
        varying vec3 color;
        varying vec2 edge;
        varying float height;
        void main(){
          vec2 line=min(edge,1.-edge)/max(fwidth(edge),vec2(.0001));
          float ridge=1.-smoothstep(.15,1.08,min(line.x,line.y));
          gl_FragColor=vec4(color*(.93+.155*height)+ridge*vec3(.033,.022,.011),1.);
        }`
    })
    const mesh=new T.InstancedMesh(geo,mat,this.frames.length)
    this.frames.forEach((m,i)=>mesh.setMatrixAt(i,m))
    return mesh
  }
}

// Stepped hip roofs: two curled corner ridges at every facing edge.
function pagoda(b:Blocks,x:number,y:number,z:number,scale:number,floors:number) {
  const put=(a:number,h:number,c:number,w:number,t:number,d:number,tint:number,light=0)=>{
    b.box(x+a*scale,y+h*scale,z+c*scale,w*scale,t*scale,d*scale,tint,0,0,0,light)
  }
  const palace=0xbc3020
  const ridge=0x142b39
  const base=1.58
  put(0,.07,0,base,.15,base,0xb18362)
  for(let n=0;n<floors;n++) {
    const size=1-.089*n
    const bottom=.16+n*.71
    const roof=bottom+.48
    put(0,bottom,0,1.53*size,.085,1.53*size,palace)
    put(0,bottom+.055,0,1.52*size,.043,1.52*size,gold,.4)
    put(0,bottom+.285,0,1.07*size,.414,1.07*size,0x652431)
    for(let i=-2;i<=2;i++) {
      put(i*.203*size,bottom+.28,.55*size,.145*size,.257,.02,i===0?0xffeeae:0xffab42,.96)
      put(-.55*size,bottom+.28,i*.203*size,.02,.257,.145*size,0xffc44d,.92)
    }
    for(const s of sides) {
      for(const t of sides){
        put(s*.645*size,bottom+.26,t*.645*size,.093,.53,.093,palace)
        put(s*.645*size,roof-.05,t*.645*size,.174,.058,.174,gold)
        put(s*.904*size,roof-.09,t*.904*size,.059,.135,.059,0xff6826,.94)
      }
      put(0,bottom+.32,s*.568*size,size,.025,.02,0x722922)
      put(0,bottom+.15,s*.731*size,1.48*size,.035,.04,palace)
      put(s*.731*size,bottom+.15,0,.04,.035,1.48*size,palace)
      for(let i=-2;i<=2;i++){
        put(i*.301*size,bottom+.144,s*.73*size,.038,.18,.038,0xd24226)
        put(s*.73*size,bottom+.144,i*.301*size,.038,.18,.038,0xd24226)
      }
    }
    put(0,roof-.017,0,1.69*size,.086,1.69*size,0x8f241a)
    put(0,roof+.03,0,1.953*size,.036,1.953*size,0xffb55b,.76)
    const top=n===floors-1
    const length=top?12:6
    for(let j=0;j<length;j++){
      const w=size*(1.93-j*(top?.142:.108))
      put(0,roof+.076+.034*j+.0015*j*j,0,w,.065,w,j%3===0?ridge:0x1a4053)
    }
    for(const s of sides) for(const t of sides){
      for(let j=0;j<5;j++){
        const d=(.763+.075*j)*size
        put(s*d,roof+.072+.011*j*j,t*d,.182-j*.02,.094,.182-j*.02,ridge)
        put(s*d,roof+.117+.011*j*j,t*d,.12-j*.019,.033,.12-j*.019,0xf3a74d,.75)
      }
    }
    if(top) {
      put(0,roof+.789,0,.061,.49,.061,gold,.86)
      for(let j=0;j<3;j++) put(0,roof+.676+.107*j,0,.207-j*.045,.064,.207-j*.045,ink)
    }
  }
}

function pine(b:Blocks,dice:Dice,x:number,y:number,z:number,h:number,dir:number,autumn=false) {
  const bark=0x37232a
  const point=(u:number,v:number,d=0):XYZ=>[x+dir*h*u,y+h*v,z+d*h]
  let last=point(0,-.06)
  const foliage=autumn?[0x972c1e,0xde4822,0xff891b,0xffb931]:[0x123545,0x175458,0x396a61,0x938644]
  for (let i=0;i<4;i++){
    const at=point([.03,.184,.16,.27][i],[.23,.44,.70,.86][i])
    b.beam(last,at,h*(.084-i*.015),bark)
    const sign=i%2===0?-1:1
    const reach=[-.245,.59,-.09,.291][i]
    const tip:XYZ=[x+reach*h*dir,at[1]+.077*h,z+(dice()-.7)*h*.17]
    const elbow:XYZ=[tip[0]-.092*sign*h*dir,tip[1]-.1*h,tip[2]]
    b.beam(at,elbow,h*.047,bark)
    b.beam(elbow,tip,h*.041,bark)
    for(let j=0;j<23;j++){
      const u=(dice()-.5)*.446,v=(dice()-.5)*.26
      const rise=.075*j/23-Math.abs(u)*.26+dice()*.042
      const size=j>17?.043:.131
      b.box(tip[0]+h*u, tip[1]+h*rise, tip[2]+v*h,
        (size+size*.85*dice())*h,(size*.33+size*.41*dice())*h,(size+dice()*.91*size)*h,
        foliage[j<5?0:j<14?1:j<21?2:3],.13*(dice()-.5),dice()*1.7)
    }
    last=at
  }
}

// A hanging mountain is built from staggered columns rather than a flat disc.
function mountain(b:Blocks,dice:Dice,rx:number,rz:number,height:number) {
  const colors=[0x24435a,0x285062,0x3f4957,0x39616a,0x584049,0x34505e]
  for(let i=-9;i<=9;i++){
    for(let j=-6;j<=6;j++){
      const r=Math.hypot(i/9,j/6)
      if (r> .94+dice()*.13) continue
      const x=rx*i/9,z=rz*j/6
      const y=r<.72?0:-dice()*.168
      const drop=13+height*dice()
      const w=rx/9*1.3,d=rz/6*1.31
      const lean=.041*x/rx
      b.box(x+lean*drop/2,y-drop/2,z+.021*z/rz*drop,w,drop,d,
        colors[Math.floor(dice()*colors.length)],lean,dice()*.135,-.042*z/rz)
      b.box(x,y,z,w*1.03,.093,d*1.035,dice()<.3?0x928a45:0x367649)
      if(r>.823&&dice()<.61){
        const h=.21+dice()*.39
        b.box(x,y-h*.41,z,w*1.27,h,d*1.24,dice()<.3?0x7f9132:0x246756,-.1*x/rx,dice()*.47)
        b.box(x,y+.034,z,w*1.16,.067,d*1.16,0x8d9544,-.096*x/rx,dice()*.41)
      }
      if(r>.8&&dice()<.32){
        b.box(x,y-.17,z+.012,w*1.07,.1,d*1.1,0x35434c)
        b.box(x,y-.41,z+.011,w*.90,.57,d*1.12,0x416454)
      }
    }
  }
  for(let i=-7;i<=7;i++){
    const t=i/7
    const z=rz*Math.sqrt(1-.7*t*t)
    const y=-.79-height*(.53+dice()*.96)
    b.box(rx*t,y-6,z+.19,.35,12,.48,0x344953,.08*t)
    b.box(rx*t,y,z+.19,.41,.12,.59,dice()<.5?0x788443:0x387155)
    if(i%3===0)pine(b,dice,rx*t,y+.03,z+.26,.59,t<0?-1:1)
  }
}

function sanctuary(dice:Dice) {
  const b=new Blocks()
  mountain(b,dice,2.425,1.54,1.581)
  for(const sign of sides){
    pagoda(b,1.575*sign,.05,.028,.49,2)
    pine(b,dice,sign*1.02,.03,.82,.79,sign,sign<0)
    pine(b,dice,sign*1.79,.02,.63,.67,sign)
    pine(b,dice,sign*1.92,0,-.47,.91,sign)
    pine(b,dice,sign*.89,.04,-.62,1.22,sign)
    for(let j=0;j<7;j++){
      b.box(0,.02+j*.047,1.39-j*.124,.77,.078,.141,0xeac58c)
      b.box(sign*.42,.095+j*.047,1.39-j*.124,.07,.18,.135,0xd43f20)
    }
    b.box(sign*1.01,.148,.96,1.2,.06,.07,0xe53f1e)
    for(let i=0;i<6;i++){
      b.box(sign*(.44+.219*i),.15,.96,.05,.29,.05,0xa62924)
      b.box(sign*(.44+.219*i),.299,.96,.07,.071,.07,0xfcb447)
    }
  }
  b.box(0,.14,-.19,1.97,.34,1.705,0xb16234)
  pagoda(b,0,.295,-.174,.834,4)
  return b.make(.088,0xf2844b,-1)
}

function mountainVillage(dice:Dice) {
  const b=new Blocks()
  mountain(b,dice,1.19,.88,.97)
  pine(b,dice,-.79,.03,-.07,.69,-1)
  pine(b,dice,.65,.04,.076,.71,1,true)
  pagoda(b,-.029,.031,0,.572,2)
  return b.make(.371,0x997964,1)
}

function ledge(dice:Dice) {
  const b=new Blocks()
  const slate=[0x142938,0x152333,0x1a2430,0x222736,0x273b3e]
  const rock=()=>slate[Math.floor(dice()*slate.length)]
  // Staggered basalt, mostly in the lee of the outcrop.
  for(let j=0;j<7;j++){
    for(let i=0;i<=12;i++){
      const x=i*.781-1.324-j*.158,z=j*.781-.257
      const centre=.39*Math.max(0,Math.abs(x)-.371)
      const top=-.46-dice()*.34-.165*j-.42*centre
      b.box(x,top-7,z,1.19,14,1.213,rock(),0,dice()*.514)
      b.box(x,top-.026,z,1.45,.296,1.174,rock(),.21*(dice()-.5),.41*dice(),.086)
      if(j<3&&i>3) b.box(x,top+.11,z,.571+.52*dice(),.217,.68,0x252e29,dice()*.194-.144,.51*dice())
    }
  }
  // The upper ledge catches the last direct light.
  b.box(-.031,-.571,.17,3.068,.707,1.54,0x392932,-.027,.094)
  b.box(-.187,-.327,.037,3.317,.274,1.49,0x312535,.008,.138)
  b.box(-.511,-.153,-.087,1.917,.263,1.411,0x67503f,.021,.126)
  b.box(.28,-.081,.145,1.821,.151,1.403,0x53443d,0,-.067)
  b.box(-.573,-.091,.566,.92,.152,.537,0x4b4139,0,-.247)
  b.box(.024,.002,.133,1.061,.012,.583,0x2b2730,0,-.14)
  for (const side of sides) b.box(.186*side,.014,.043-.225*side,.397,.021,.617,0x29222c,0,-.39)
  for(let i=0;i<26;i++){
    b.box(dice()*3-1.531,-.67-.52*dice(),.841+dice()*.51,.156+dice()*.517,.29+1.51*dice(),.251+.34*dice(),rock(),-.079+.138*dice(),.91*dice())
  }
  for(let i=0;i<35;i++){
    const x=dice()*5.97-1.883
    b.box(x,-.794-.421*dice()-.216*Math.max(0,x-.497),1.08+dice()*1.624,.521+dice(),.167+dice()*.239,.32+dice()*.365,rock(),.193*(dice()-.612),dice()*.53,.144)
  }
  const tuft=(x:number,y:number,z:number,size:number,warm=false)=>{
    for(let i=0;i<9;i++){
      const blade=(.332+.824*dice())*size
      const color=warm?[0x74341f,0xc9611a,0xe69922,0xfdbe38,0xfecc4d]:[0x184041,0x455229,0x5d7333,0x83852b,0xc3961d]
      b.box(x+size*.59*(dice()-.5),y+.368*blade,z+.196*dice(),.022+.05*dice(),blade,.043,color[Math.floor(dice()*5)],-.27+.92*dice(),dice()*.5)
    }
  }
  for(let i=0;i<23;i++){
    const side=dice()<.49?-1:1
    tuft(side*(.89+.51*dice()),-.033,.682*dice(),.18+.33*dice(),i%3===0)
  }
  for(let i=0;i<43;i++){
    const x=-2.12+dice()*6.31
    const y=-.766-.091*Math.abs(x)
    tuft(x,y,.91+dice()*.821,.264+.521*dice(),dice()<.33)
  }
  for(let i=0;i<21;i++){
    const x=1.48+4.22*dice()
    tuft(x,-.48-.18*x,.71*dice(),.741*dice(),true)
  }
  pine(b,dice,6.47,-2.46,1.2,3.36,-1,true)
  b.beam([6.47,-3.131,1.2],[6.47,-2.36,1.207],.411,0x28232a)
  return b.make(0,0,1)
}

// The traveller uses the same woven basket and topknot as the
// playable actor. A leg is braced forward against the wind from the right.
function villager() {
  const b=new Blocks()
  const black=0x171726, ochre=0xf3ab44, teal=0x1b555d
  for (const s of sides) {
    const x=s*.168, z=-.15*s
    b.box(x,.188,z,.148,.344,.17,black)
    b.box(x,.099,z-.062,.168,.145,.291,0x241a25)
    b.box(x,.054,z-.072,.173,.04,.327,0x111421)
    b.box(x,.207,z,.156,.037,.18,teal)
  }
  // The underskirt, sash, wide sleeves and contrasting gold piping.
  for(let k=0;k<8;k++) {
    const w=.676-.039*k
    b.box(-.101+.0143*k,.315+.074*k,.07-.009*k,w,.084,w*.71,k===0?teal:k===1?ochre:k%3===0?0x285064:0x31667c)
    b.box(-.139+.013*k,.335+.074*k,.097-.011*k,w*.57,.094,w*.785,k<2?teal:0x1e4257)
    b.box(.139-.003*k,.328+.074*k,.112-.008*k,.079,.074,.24,k<2?ochre:0x4b91a0,-.041)
  }
  b.box(0,1.116,0,.44,.55,.303,silk)
  b.box(-.233,.609,.13,.229,.573,.279,0x285364,-.39)
  b.box(-.29,.483,.241,.043,.414,.051,ochre,-.384)
  b.box(-.22,.843,.219,.123,.141,.077,teal,-.157)
  b.box(-.134,.948,.166,.188,.125,.111,0x16333d,.061)
  b.box(-.138,.95,.228,.079,.079,.03,ochre,PI/4)
  b.box(-.138,.95,.247,.041,.041,.024,0x0e6256,PI/4)
  b.box(0,1.23,0,.493,.177,.327,0x418b8f)
  b.box(0,.924,0,.472,.136,.351,black)
  b.box(0,.934,0,.473,.034,.355,gold)
  for(const s of sides){
    b.box(s*.311,1.063,.004,.191,.536,.254,s<0?0x265570:0x387783,.241*s)
    b.box(s*.355,.895,.015,.217,.233,.302,0x357185,.241*s)
    b.box(s*.378,.809,.015,.244,.073,.315,teal,.241*s)
    b.box(s*.372,.843,.013,.247,.023,.319,gold,.241*s)
    b.box(s*.37,.73,-.052,.099,.12,.133,0xe59657,.191*s)
    b.box(s*.25,1.298,.003,.217,.095,.288,0x243343,.26*s)
    b.box(s*.251,1.326,.004,.228,.027,.297,ochre,.26*s)
  }
  b.box(0,1.351,0,.31,.118,.259,teal)
  b.box(.012,1.547,-.01,.313,.334,.312,0xffbf82)
  b.box(.013,1.631,.046,.348,.202,.323,black)
  b.box(.148,1.553,-.023,.081,.211,.098,black,.092)
  b.box(.171,1.528,.021,.043,.079,.055,0xf49f72,.099)
  b.box(.176,1.50,.024,.049,.035,.033,ochre)
  b.box(.178,1.691,-.074,.029,.054,.151,0x352928,.02,-.21)
  b.box(-.015,1.676,.199,.282,.023,.029,0x493230)
  b.box(-.131,1.593,.178,.041,.209,.131,0x2f1e29,.229)
  b.box(.01,1.74,.047,.315,.104,.294,0x201a27)
  b.box(.01,1.744,.045,.323,.041,.322,0xd77721)
  b.box(.122,1.752,.208,.069,.059,.033,ochre)
  b.box(-.051,1.888,.162,.047,.111,.075,0x342531)
  b.box(.019,1.948,.112,.119,.075,.123,0x2f232a)
  b.box(0,1.546,.139,.303,.248,.197,0x201827)
  b.box(.05,1.556,.225,.138,.24,.048,0x181828,.24)
  b.box(-.144,1.409,.202,.071,.278,.06,black,-.36)
  b.box(-.187,1.27,.201,.052,.116,.06,black,-.38)
  b.box(-.055,1.482,.153,.14,.213,.168,black,.25)
  b.box(.031,1.793,.105,.206,.051,.193,ochre)
  b.box(.027,1.89,.112,.174,.146,.16,black)
  b.box(.01,1.845,.126,.449,.023,.032,ochre,.096)
  b.box(-.213,1.824,.126,.05,.051,.05,ochre,.16)
  b.box(0,1.366,0,.372,.091,.378,silk,0,0,0,.39)
  for(let row=0; row<9; row++){
    b.box(0,.685+row*.071,.379,.433+row*.027,.074,.29+row*.019,row%2?0xe3a54b:0x935222)
  }
  for(const sign of sides){
    b.box(sign*.192,1.28,.202,.072,.284,.171,0x482e23,sign*.29)
    b.box(sign*.182,.962,.573,.034,.65,.065,0x724528,sign*-.092)
  }
  b.box(0,1.302,.391,.692,.067,.472,0xffbf65)
  for(let i=0;i<7;i++)b.box((i-3)*.079,1.38,.438,.081,.15+.12*(i%2),.152,i%2?0x9aba3a:0x678e36,(3-i)*.16)
  return b.make(0,0,1)
}

// A segmented silk ribbon. Its centre line is attached to the collar and
// develops two travelling waves as the free end lifts over the ledge.
function scarf(length:number,width:number,phase:number,c:number,clock:{value:number}){
  const geo=new T.PlaneGeometry(1,1,30,1)
  const mat=new T.ShaderMaterial({
    uniforms:{clock, lengthOfSilk:{value:length},width:{value:width},phase:{value:phase},tint:{value:rgb(c)}},
    side:T.DoubleSide,
    vertexShader:`
      uniform float clock, width, lengthOfSilk, phase;
      varying float lightness;
      varying vec2 cloth;
      void main(){
        cloth=uv;
        float p=uv.x;
        float wave=p*8.5+phase-clock*2.;
        float deflection=sin(wave);
        vec3 v=vec3(-p*lengthOfSilk, p*.093*sin(wave-1.4)-.187*sin(p*2.51+phase)+.027, p*.22*deflection);
        v.y+=uv.y*width*(1.-p*.67)+.05*cos(clock*.83-6.*p)*p;
        v.z+=(uv.y-.5)*width*.56*cos(wave*.76);
        lightness=.8+.19*deflection;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);
      }`,
    fragmentShader:`
      varying float lightness;
      varying vec2 cloth;
      uniform vec3 tint;
      void main(){
        vec3 color=tint*lightness;
        if(cloth.y>.91) color=vec3(1.,.532,.11);
        gl_FragColor=vec4(color,1.);
      }`
  })
  const ribbon=new T.Mesh(geo,mat)
  ribbon.frustumCulled=false
  ribbon.position.set(-.092,1.335,.16)
  return ribbon
}

function bough(dice:Dice){
  const b=new Blocks()
  const bark=0x2c2530
  b.beam([1.68,-1.46,.066],[.187,-.87,.04],.351,bark)
  b.beam([.26,-.90,.048],[-1.22,-.39,.012],.216,bark)
  b.beam([-1.14,-.39,.011],[-1.77,-.47,.061],.093,bark)
  b.beam([.44,-.933,.07],[-.11,-.09,.119],.185,bark)
  b.beam([.22,-.82,0],[-.337,-1.152,.061],.118,bark)
  b.beam([-.325,-1.146,.061],[-.811,-1.08,.13],.072,bark)
  for (const [x,y,w] of [[-.2,.114,1.94],[-1.5,-.134,1.29],[-2.01,-.38,.92],[-.916,-.954,.829],[-.55,-.785,.68],[.337,-1.16,1.057]]) {
    for(let i=0;i<24;i++){
      const spread=dice()-.5
      const h=.08+dice()*.17*w
      b.box(x+spread*w,y+.06*w*(dice()*3-1)-Math.abs(spread)*.28*w,.353*dice()-.11,
        (.151+dice()*.313)*w,h,.2+.26*dice(),[0x092330,0x123439,0x124145,0x18504c][Math.floor(dice()*4)],0,dice()*.72)
    }
  }
  // A single, lacquered lantern suspended under the old pine.
  const x=-.439, z=.071
  b.box(x,-1.257,z,.022,1.235,.022,0x431919)
  b.box(x,-1.891,z,.273,.073,.26,gold)
  b.box(x,-2.156,z,.48,.439,.451,0xfc3f17,0,.127,0,.85)
  b.box(x,-2.156,z,.53,.311,.502,0xff5814,0,.127,0,.853)
  b.box(x,-2.161,z,.542,.139,.51,0xff9928,0,.127,0,.955)
  for(const side of sides){
    b.box(x,-2.156+.229*side,z,.327,.052,.326,0x6f2216,0,.127)
    b.box(x,-2.156+.249*side,z,.291,.029,.296,gold,0,.127)
  }
  for(const sign of sides) {
    b.box(x+sign*.164,-2.163,z+.251,.022,.403,.022,0xc02c16,-.021*sign,.064,0,.39)
    b.box(x+sign*.208,-2.163,z+.219,.019,.379,.021,0xaf2f14,-.032*sign,.091,0,.32)
  }
  b.box(x,-2.511,z,.035,.17,.035,gold,0,0,0,.63)
  b.box(x,-2.586,z,.127,.091,.092,0xe13b1c,0,.11,0,.95)
  b.box(x,-2.732,z,.085,.304,.085,0xeb3621,.041,0,0,.88)
  return b.make(0,0,-1)
}

function waterfall(clock:{value:number}) {
  const geometry=new T.PlaneGeometry(1,1,5,13)
  const mat=new T.ShaderMaterial({
    uniforms:{clock},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      varying vec2 v;
      uniform float clock;
      void main(){
        v=uv;
        float t=1.-uv.y;
        vec3 p=vec3(position.x*(.315+.39*t*t)-.25*t*t, -t*3.04, sqrt(t)*.24);
        p.x+=.035*sin(t*7.+clock)*t;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform float clock;
      void main(){
        float phase=sin(v.x*16.-v.y*.83);
        float wave=sin(v.x*32.+.89*sin(3.*v.y+clock)+phase);
        float drop=sin(v.y*27.+5.*clock+sin(v.x*33.));
        vec3 water=mix(vec3(.217,.659,.709),vec3(.98,.981,.857),.552+.19*wave+.09*drop);
        gl_FragColor=vec4(water,(.81+.146*wave)*smoothstep(.01,.624,v.y)*smoothstep(.0,.1,min(v.x,1.-v.x)));
      }`
  })
  return new T.Mesh(geometry,mat)
}

function flock(clock:{value:number},dice:Dice) {
  const positions:number[]=[], wings:number[]=[]
  for(const [x,y,size] of [[-1.94,1.03,.33],[-1.55,.68,.222],[-1.09,.512,.182],[-1.24,.261,.127],[-.74,.39,.111],[-2.58,.959,.191],[-2.79,.693,.102]]) {
    const phase=dice()*6.
    for(const side of sides){
      for(const [u,v] of [[0,0],[.48,.209],[.62,.103],[.62,.103],[.48,.209],[1,.119],[.62,.103],[0,-.05],[0,0]]){
        positions.push(x+u*side*size,y+v*size,0)
        wings.push(u*size,phase)
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('wing',new T.Float32BufferAttribute(wings,2))
  const mat=new T.ShaderMaterial({
    side:T.DoubleSide,
    uniforms:{clock},
    vertexShader:`
      uniform float clock;
      attribute vec2 wing;
      void main(){
        vec3 p=position;
        p.y+=.11*cos(.42*clock+wing.y)*sin(.49*clock)+wing.x*.43*sin(clock*3.1+wing.y);
        p.x+=.34*sin(clock*.157);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`void main(){gl_FragColor=vec4(.22,.17,.185,1.);}`
  })
  return new T.Mesh(geo,mat)
}

// Soft light extends beyond the lacquered lamp and from the sunlit fog.
// The rest of the scene stays opaque for early depth rejection.
function halo(color:number,strength:number,falloff:number) {
  const plane=new T.Mesh(new T.PlaneGeometry(1,1),new T.ShaderMaterial({
    uniforms:{tint:{value:rgb(color)},strength:{value:strength},falloff:{value:falloff}},
    transparent:true,
    depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 v;
      void main(){
        v=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:`
      varying vec2 v;
      uniform vec3 tint;
      uniform float strength, falloff;
      void main(){
        float d=length(v-.5)*2.;
        float alpha=(1.-smoothstep(.3,1.,d))*exp(-d*falloff);
        gl_FragColor=vec4(tint,strength*alpha);
      }`
  }))
  return plane
}

// Individual, folded leaves follow wind paths at different depths. The
// near particles are larger and move faster than distant flecks of pollen.
function leafStorm(dice:Dice,clock:{value:number}){
  const positions:number[]=[], info:number[]=[], tint:number[]=[]
  for(let i=0;i<153;i++){
    const up=i%4===0
    const x=12*dice()-5
    const y=up?1.912+1.84*dice():-6.93+4.93*dice()
    const z=dice()*2-1.
    const size=(i%8===0?.167:.032)*(.47+.751*dice())
    const phase=dice()*6.283
    const c=rgb(i%8===0?(i%3===0?0xc53410:0xfc8721):0xffdf84)
    for(const side of sides){
      for(const [u,v] of [[-1,0],[0,side],[.37,side],[.37,side],[1,0],[-1,0]]){
        positions.push(x,y,z)
        info.push(u*size,v*size,phase,i%8===0?1:0)
        tint.push(c.r,c.g,c.b)
      }
    }
  }
  const geom=new T.BufferGeometry()
  geom.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geom.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
  geom.setAttribute('leaf',new T.Float32BufferAttribute(info,4))
  const material=new T.ShaderMaterial({
    uniforms:{clock},
    transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
      uniform float clock;
      varying vec4 paint;
      attribute vec4 leaf;
      attribute vec3 tint;
      void main() {
        vec3 p=position;
        float seed=leaf.z;
        float wind=clock*(.113+.012*seed);
        float path=mod(p.x+5.-wind*(1.+leaf.w),12.);
        p.x=path-5.;
        p.y+=.55*cos(wind*2.+seed)+.136*sin(p.x*1.5);
        float theta=seed+sin(wind*2.+seed*2.);
        float height=leaf.y*.493*cos(wind*3.+seed);
        p.xy+=mat2(cos(theta),sin(theta),-sin(theta),cos(theta))*vec2(leaf.x,height);
        p.z+=leaf.y*.79;
        float alpha=smoothstep(0.,2.,path)*(1.-smoothstep(11.,12.,path));
        alpha*=leaf.w>.5?.843:.55+.37*sin(1.89*clock+seed);
        paint=vec4(tint,alpha);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:`
      varying vec4 paint;
      void main(){gl_FragColor=paint;}`
  })
  const cloud=new T.Mesh(geom,material)
  cloud.frustumCulled=false
  return cloud
}

// A vignette shapes the separate logotype safe area on tall displays.
function edges(ratio:{value:number}){
  const plane=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    uniforms:{ratio},transparent:true,depthTest:false,depthWrite:false,
    vertexShader:`
      varying vec2 q;
      void main(){
        q=uv;
        gl_Position=vec4(position.xy, 0.,1.);
      }`,
    fragmentShader:`
      varying vec2 q;
      uniform float ratio;
      void main(){
        float bottom=(1.-smoothstep(.0,.26,q.y))*.67;
        float shade=.163*pow(abs(2.*q.x-1.),3.)+.141*pow(abs(2.*q.y-1.),3.);
        float title=1.-smoothstep(.31,.676, q.y);
        float alpha=mix(title,max(bottom,shade),ratio);
        gl_FragColor=vec4(.019,.078,.117,alpha);
      }`
  }))
  plane.frustumCulled=false
  plane.renderOrder=9
  return plane
}

export function createPanorama(host:HTMLElement, reduced:boolean){
  const renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'})
  const canvas=renderer.domElement
  canvas.style.cssText='display:block;width:100%;height:100%;pointer-events:none'
  canvas.setAttribute('aria-hidden','true')
  host.append(canvas)

  const scene=new T.Scene()
  const camera=new T.PerspectiveCamera(26,1,.1,300)
  camera.rotation.x=-.118
  let seed=53211
  const dice=()=> (seed=seed*16807%2147483647)/2147483647
  const sun=new T.Vector2()
  const extent=new T.Vector2()
  const clock={value:0}
  const {backdrop,noise}=sunset(dice,sun,extent,clock)
  scene.add(backdrop)

  const temple=sanctuary(dice)
  const far=mountainVillage(dice)
  const ground=ledge(dice)
  const hero=villager()
  const pineBranch=bough(dice)
  const birds=flock(clock,dice)
  hero.add(scarf(1.59,.147,.16,0xff311e,clock),scarf(1.25,.081,.85,0xce2318,clock))
  for(const [x,z,scale] of [[-.799,1.57,1.072],[.96,1.535,.622]]){
    const falls=waterfall(clock)
    falls.position.set(x,.019,z)
    falls.scale.setScalar(scale)
    temple.add(falls)
  }

  const light=halo(0xff4816,.821,2.73)
  light.scale.setScalar(2.29)
  light.position.set(-.439,-2.146,.51)
  pineBranch.add(light)
  const sunGlare=halo(0xff9240,.292,1.981)
  const leaves=leafStorm(dice,clock)
  const ratio={value:1}
  scene.add(temple,far,ground,hero,pineBranch,birds,sunGlare,leaves,edges(ratio))
  let disposed=false,raf=0,last=0
  const opticalHeight=2*Math.tan(camera.fov*PI/360)
  function pin(obj:T.Object3D,x:number,y:number,distance:number,scale=1,turn=0) {
    const unit=opticalHeight*distance/extent.y
    obj.position.set(x*unit,(y+(sun.y-.5)*extent.y)*unit,-distance).applyQuaternion(camera.quaternion)
    obj.scale.setScalar(scale*unit)
    obj.rotation.y=turn
  }
  function render(){
    const short=ratio.value===0
    pin(temple,2.18,-1.75,69,.984,-.335)
    pin(far,-3.71,-.395,87,.794,.194)
    pin(ground,-1.35,-5.01,20)
    pin(hero,-1.35,-5.,20,1.78,-.413)
    pin(birds,0,0,122)
    pin(leaves,0,0,12)
    pin(sunGlare,-.647,-1.294,48,4.26)
    pin(pineBranch,extent.x*(1-sun.x)-.153,extent.y*(1-sun.y),16,short?.611:1.)
    renderer.render(scene,camera)
  }
  function resize() {
    if(disposed)return
    const width=Math.max(1,host.clientWidth),height=Math.max(1,host.clientHeight)
    const aspect=width/height
    // Switch layout at the same breakpoint as the title column. For near-square
    // windows a floor on the horizontal span keeps the scarf out of the menu.
    const column=aspect<=1
    ratio.value=column?0:1
    const coverage=column?Math.min(.538,aspect/.993):Math.min(1,aspect/1.582)
    extent.set(aspect*10/coverage,10/coverage)
    if(column) sun.set(.492,.878)
    else sun.set(.653,.5+.209*coverage)
    camera.setViewOffset(width,height,(.5-sun.x)*width,0,width,height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5))
    renderer.setSize(width,height,false)
    render()
  }
  const observer=new ResizeObserver(resize)

  function tick(now:number){
    if(disposed||reduced||document.hidden)return
    if(now-last>=1000/30-.3){
      clock.value+=Math.min(.1,(now-last)*.001)
      last=now
      render()
    }
    raf=requestAnimationFrame(tick)
  }
  function play(){
    cancelAnimationFrame(raf)
    if(disposed||document.hidden)return
    if(reduced) {
      clock.value=0
      render()
    } else {
      last=performance.now()
      raf=requestAnimationFrame(tick)
    }
  }
  resize()
  observer.observe(host)
  document.addEventListener('visibilitychange',play)
  play()
  return {
    setReduced(on:boolean){
      if(disposed||on===reduced)return
      reduced=on
      play()
    },
    dispose(){
      if(disposed)return
      disposed=true
      cancelAnimationFrame(raf)
      observer.disconnect()
      document.removeEventListener('visibilitychange',play)
      scene.traverse(obj=>{
        if(obj instanceof T.InstancedMesh)obj.dispose()
        if(obj instanceof T.Mesh){
          obj.geometry.dispose()
          obj.material.dispose()
        }
      })
      noise.dispose()
      renderer.dispose()
      renderer.forceContextLoss()
      canvas.remove()
    }
  }
}
