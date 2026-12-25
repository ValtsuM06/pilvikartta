/* Kartan tyyli ja WebGL-kerrokset */
const C={bg:'#0c1317',land:'#1a242b',land2:'#202c34',water:'#0c1317',line:'#33424d',ink:'#eef0ea',dim:'#a9b6bb'};
const COL={full:[150,240,186],clear:[56,182,132],fair:[34,112,98],high:[163,160,232],mid:[226,188,92],low:[211,103,74],cloud:[134,148,159]};
function mapStyle(here,geo){
 const nm=['coalesce',['get','name:fi'],['get','name:latin'],['get','name']],F=['Alegreya Sans Medium'],R=['Alegreya Sans Regular'],z=(...a)=>['interpolate',['linear'],['zoom'],...a],v='ofm';
 const halo={'text-halo-color':'rgba(12,19,23,.85)','text-halo-width':1.3};
 const road=(id,cls,min,col,...w)=>({id,type:'line',source:v,'source-layer':'transportation',minzoom:min,filter:['match',['get','class'],cls,true,false],layout:{'line-cap':'butt','line-join':'round'},paint:{'line-color':col,'line-width':z(...w)}});
 return{version:8,glyphs:here+'fontit/{fontstack}/{range}.pbf',sources:{
   ofm:{type:'vector',url:'https://tiles.openfreemap.org/planet',attribution:'<a href="https://openfreemap.org">OpenFreeMap</a> © <a href="https://www.openmaptiles.org/">OpenMapTiles</a> <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'},
   geo:{type:'geojson',data:geo},places:{type:'geojson',data:{type:'FeatureCollection',features:[]}},own:{type:'geojson',data:{type:'FeatureCollection',features:[]}},stat:{type:'geojson',data:{type:'FeatureCollection',features:[]}}},
  layers:[
   {id:'pohja',type:'background',paint:{'background-color':C.land}},
   {id:'meri0',type:'fill',source:'geo',filter:['==',['get','k'],'sea'],paint:{'fill-color':C.water,'fill-opacity':0}},
   {id:'metsa',type:'fill',source:v,'source-layer':'landcover',minzoom:8,filter:['==',['get','class'],'wood'],paint:{'fill-color':C.land2,'fill-opacity':z(8,0,11,.8)}},
   {id:'vesi',type:'fill',source:v,'source-layer':'water',filter:['!=',['get','brunnel'],'tunnel'],paint:{'fill-color':C.water,'fill-opacity':['match',['get','class'],'ocean',1,.55]}},
   {id:'joet',type:'line',source:v,'source-layer':'waterway',minzoom:7,paint:{'line-color':'#0c1317','line-opacity':.6,'line-width':z(7,.5,13,2)}},
   {id:'vesi2',type:'fill',source:v,'source-layer':'water',filter:['==',['get','class'],'ocean'],layout:{visibility:'none'},paint:{'fill-color':C.water,'fill-opacity':.42,'fill-antialias':false}},
   road('polut',['path','track'],12,'rgba(238,240,234,.16)',12,.5,16,1.4),
   road('pikkutiet',['minor','service'],10.5,'rgba(238,240,234,.22)',10.5,.4,16,4),
   road('yhdystiet',['tertiary'],9,'rgba(238,240,234,.3)',9,.4,16,5),
   road('seututiet',['secondary'],7.5,'rgba(238,240,234,.34)',7.5,.5,16,6),
   road('paatiet',['motorway','trunk','primary'],5.5,'rgba(238,240,234,.46)',5.5,.45,8,1.1,16,7),
   {id:'raja0',type:'line',source:'geo',filter:['!=',['get','k'],'sea'],maxzoom:5,paint:{'line-color':C.ink,'line-opacity':.0,'line-width':.7}},
   {id:'rajat',type:'line',source:v,'source-layer':'boundary',filter:['all',['==',['get','admin_level'],2],['!=',['get','maritime'],1]],paint:{'line-color':C.ink,'line-opacity':.62,'line-width':z(3,.7,8,1.5)}},
   {id:'tienro',type:'symbol',source:v,'source-layer':'transportation_name',minzoom:8,filter:['all',['has','ref'],['match',['get','class'],['motorway','trunk','primary','secondary'],true,false]],layout:{'symbol-placement':'line','symbol-spacing':420,'text-field':['get','ref'],'text-font':F,'text-size':12.5,'text-rotation-alignment':'viewport'},paint:{'text-color':'#d9ddd6',...halo}},
   {id:'tienimi',type:'symbol',source:v,'source-layer':'transportation_name',minzoom:13,filter:['!',['has','ref']],layout:{'symbol-placement':'line','text-field':nm,'text-font':R,'text-size':12.5},paint:{'text-color':C.dim,...halo}},
   {id:'vedet',type:'symbol',source:v,'source-layer':'water_name',minzoom:8,layout:{'text-field':nm,'text-font':R,'text-size':12.5,'text-max-width':7},paint:{'text-color':'#8fa6b2',...halo}},
   {id:'tunturit',type:'symbol',source:v,'source-layer':'mountain_peak',minzoom:9.5,filter:['<=',['get','rank'],3],layout:{'text-field':['concat',nm,['case',['has','ele'],['concat','\n',['to-string',['round',['get','ele']]],' m'],'']],'text-font':R,'text-size':12,'text-max-width':8},paint:{'text-color':'#b9b6a6',...halo}},
   {id:'kylat',type:'symbol',source:v,'source-layer':'place',minzoom:8.2,filter:['all',['match',['get','class'],['town','village','hamlet','suburb'],true,false],['<=',['get','rank'],['step',['zoom'],12,9.5,14,11,30]]],layout:{'text-field':nm,'text-font':R,'text-size':z(8,12.5,12,15),'text-max-width':8},paint:{'text-color':'#d5dad3',...halo}},
   {id:'asemat',type:'symbol',source:'stat',layout:{'icon-image':['get','i'],'icon-allow-overlap':true,'icon-ignore-placement':true}},
   {id:'omat',type:'symbol',source:'own',layout:{'icon-image':'oma','icon-size':z(3.5,.24,5.5,.36,7.5,.62,10,.95),'icon-allow-overlap':true,'icon-ignore-placement':true}},
   {id:'paikat',type:'symbol',source:'places',filter:['<=',['get','z'],['zoom']],layout:{'symbol-sort-key':['get','z'],'icon-image':'piste','icon-anchor':'center','text-field':['get','n'],'text-font':F,'text-size':z(4,13.5,8,16),'text-anchor':'left','text-offset':[.42,-.04],'text-padding':3,'text-optional':false},paint:{'text-color':'#fff','text-halo-color':'rgba(12,19,23,.9)','text-halo-width':1.4}}]}}
const merc=(lat,lon)=>[(lon+180)/360,(1-Math.log(Math.tan(Math.PI/4+lat*Math.PI/360))/Math.PI)/2];
const VS=`#version 300 es
in vec2 p;uniform mat4 m;uniform vec4 b;out vec2 u;out vec2 w;void main(){u=p;w=mix(b.xy,b.zw,p);gl_Position=m*vec4(w,0.,1.);}`;
const BIC=`vec4 bic(sampler2D s,vec2 uv,vec2 z){vec2 p=uv*z-.5,f=fract(p),i=p-f,q=1.-f,a=q*q*q/6.,b=(4.-6.*f*f+3.*f*f*f)/6.,d=f*f*f/6.,c=1.-a-b-d,g0=a+b,g1=c+d,h0=(i-.5+b/g0)/z,h1=(i+1.5+d/g1)/z;
return(texture(s,h0)*g0.x+texture(s,vec2(h1.x,h0.y))*g1.x)*g0.y+(texture(s,vec2(h0.x,h1.y))*g0.x+texture(s,h1)*g1.x)*g1.y;}
vec4 cl(vec2 v){vec2 fl=(texture(F,v).rg*255.-128.)*.5/sz;return mix(bic(A,v-g*fl,sz),bic(Z,v+(1.-g)*fl,sz),g);}`;
const FSC=`#version 300 es
precision highp float;in vec2 u;in vec2 w;out vec4 o;uniform sampler2D A,Z,F,M;uniform float g,al,grey,hatch,flat_;uniform vec2 sz;uniform vec3 cK,cC,cN,cH,cM,cL,cS;
${BIC}
void main(){vec4 c=cl(u);float T=1.-(1.-c.r)*(1.-c.g)*(1.-c.b),k=texture(M,u).r;
if(c.a<.2){float d=mod(gl_FragCoord.x-gl_FragCoord.y,18.)<4.?.34:.2;o=vec4(vec3(d,d*1.12,d*1.2),1.)*.8*k;return;}
if(grey>.5){float y=c.r+c.g+c.b,v=y>.01?(c.b*.94+c.g*.8+c.r*.59)/y:.59,e=mix(.24,v,T);o=vec4(vec3(e,e,e+.015),1.)*.93*k;return;}
float wl=smoothstep(.3,.5,c.r),wm=(1.-wl)*smoothstep(.3,.5,c.g),rest=1.-wl-wm;vec3 q=pow(c.rgb+.02,vec3(3.));q/=q.r+q.g+q.b;
vec3 cloud=cL*(wl+rest*q.r)+cM*(wm+rest*q.g)+cH*rest*q.b,clear=mix(mix(cK,cC,smoothstep(.085,.115,T)),cN,smoothstep(.38,.42,T));
float s=smoothstep(.57,.63,T),ka=mix(.8,.76,smoothstep(.085,.115,T));vec3 col=mix(clear,cloud*(.8+.2*T),s);float a=mix(ka,.62+.27*T,s);
a*=mix(.55,1.,smoothstep(.45,.8,c.a));if(flat_>.5){col=mix(clear,cS,s);a=mix(ka,.86,s)*mix(.9,1.,smoothstep(.45,.8,c.a));}float e=abs(T-.6)/max(fwidth(T),1e-4);col=mix(vec3(.07,.1,.12),col,smoothstep(.3,1.5,e)*.45+.55);
if(hatch>.5&&c.a<.65&&mod(gl_FragCoord.x+gl_FragCoord.y,hatch)<hatch*.22){col=vec3(.05,.08,.1);a=.8;}
o=vec4(col,1.)*a*k*al;}`;
const FSA=`#version 300 es
precision highp float;in vec2 u;in vec2 w;out vec4 o;uniform sampler2D A,Z,F,I,J,M;uniform float g,gi,veil,al;uniform vec2 sz,iz;uniform vec4 cb;
${BIC}
vec3 ramp(float x){vec3 c=mix(vec3(.05,.13,.16),vec3(.07,.30,.29),smoothstep(0.,2.,x));c=mix(c,vec3(.13,.55,.42),smoothstep(2.,4.,x));c=mix(c,vec3(.32,.8,.52),smoothstep(4.,6.,x));c=mix(c,vec3(.78,.93,.56),smoothstep(6.,8.,x));return mix(c,vec3(.99,.96,.78),smoothstep(8.,10.,x));}
void main(){float x=mix(bic(I,u,iz).r,bic(J,u,iz).r,gi)*10.2;vec3 col=ramp(x);float a=.25+.65*smoothstep(.3,3.,x),e=x/2.,l=abs(fract(e-.5)-.5)/max(fwidth(e),1e-4);
if(x>1.)col=mix(col*.55,col,smoothstep(.2,1.4,l));
vec2 v=(w-cb.xy)/(cb.zw-cb.xy),d=min(v,1.-v);float ins=step(0.,min(d.x,d.y)),land=ins*texture(M,v).r,in_=land*veil;a*=mix(.6,1.,land);if(in_>0.){vec4 c=cl(v);float T=1.-(1.-c.r)*(1.-c.g)*(1.-c.b*.6);T=c.a<.2?.6:smoothstep(.08,.92,T);col=mix(col,vec3(.13,.165,.19),T*.92*in_);a=mix(a,.94,T*in_);}
vec2 r=min(u,1.-u);a*=smoothstep(0.,.06,min(r.x,r.y))*al;o=vec4(col,1.)*a;}`;
function glLayer(id,fs,box,names,frame){ // yksi suorakaide Mercator-koordinaateissa
 const tex={};let gl,pr,vao,U={},map;
 const L={id,type:'custom',renderingMode:'2d',
  onAdd(m,g){map=m;gl=g;const sh=(t,s)=>{const x=gl.createShader(t);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(x));return x};
   pr=gl.createProgram();gl.attachShader(pr,sh(gl.VERTEX_SHADER,VS));gl.attachShader(pr,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));
   for(let i=0,n=gl.getProgramParameter(pr,gl.ACTIVE_UNIFORMS);i<n;i++){const a=gl.getActiveUniform(pr,i).name;U[a]=gl.getUniformLocation(pr,a)}
   vao=gl.createVertexArray();gl.bindVertexArray(vao);const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([0,0,1,0,0,1,1,1]),gl.STATIC_DRAW);const p=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(p);gl.vertexAttribPointer(p,2,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
   for(const n of names){tex[n]=gl.createTexture()}for(const n of names)L.set(n,1,1,new Uint8Array(4))},
  set(n,w,h,d){if(!gl)return;gl.bindTexture(gl.TEXTURE_2D,tex[n]);gl.pixelStorei(gl.UNPACK_ALIGNMENT,1);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,w,h,0,gl.RGBA,gl.UNSIGNED_BYTE,d);
   for(const[k,v]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]])gl.texParameteri(gl.TEXTURE_2D,k,v)},
  render(g,a){const f=frame(map);if(!f)return;gl.useProgram(pr);gl.bindVertexArray(vao);const mt=a.defaultProjectionData?a.defaultProjectionData.mainMatrix:a;gl.uniformMatrix4fv(U.m,false,mt);gl.uniform4fv(U.b,box);
   names.forEach((n,i)=>{gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,tex[n]);if(U[n])gl.uniform1i(U[n],i)});
   for(const k in f){const v=f[k];if(!U[k])continue;typeof v==='number'?gl.uniform1f(U[k],v):v.length===2?gl.uniform2fv(U[k],v):v.length===3?gl.uniform3fv(U[k],v):gl.uniform4fv(U[k],v)}
   gl.disable(gl.DEPTH_TEST);gl.disable(gl.STENCIL_TEST);gl.disable(gl.CULL_FACE);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.drawArrays(gl.TRIANGLE_STRIP,0,4);gl.bindVertexArray(null)}};
 return L}
