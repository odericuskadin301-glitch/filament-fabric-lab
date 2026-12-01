'use strict';
const TAU=Math.PI*2;
// Parameters are relative responses for this real-time model. Each row represents a different construction.
const hosieryResponse=[
 {name:'细旦尼龙',note:'贴肤凹陷，拉破后沿纵向抽丝。',depth:.115,radius:.132,rate:17,damp:.82,fold:.05,spread:1.12,limit:.91,stretch:1.08,coupling:.9},
 {name:'高弹包芯丝',note:'凹陷较宽，松手迅速收拢，强拉后留下较短的破口。',depth:.090,radius:.172,rate:26,damp:.64,fold:.022,spread:1.02,limit:1.40,stretch:1.25,coupling:1.15},
 {name:'结网丝袜',note:'网眼随按压张开，拉断后沿网结留下菱形缺口。',depth:.146,radius:.144,rate:20,damp:.69,fold:.095,spread:1.32,limit:1.14,stretch:1.34,coupling:.69},
 {name:'蕾丝提花',note:'花纹跨过压点，松手缓慢复位，撕裂后留下不规则毛边。',depth:.085,radius:.195,rate:12,damp:.92,fold:.11,spread:1.20,limit:.82,stretch:.76,coupling:1.42},
 {name:'波点薄纱',note:'薄网底随触点轻陷，小绒点保留轮廓；拉破时网底沿针路抽丝。',depth:.108,radius:.135,rate:19,damp:.81,fold:.046,spread:1.16,limit:.87,stretch:1.19,coupling:.84},
 {name:'珠光闪丝',note:'受力时反光随纱线转动，破口边缘露出细长的亮丝。',depth:.095,radius:.145,rate:20,damp:.78,fold:.078,spread:1.18,limit:.98,stretch:.90,coupling:1.06},
 {name:'细罗纹针织',note:'凸棱分散压力，松手后逐渐复圆；强拉会沿纵向脱圈。',depth:.090,radius:.178,rate:15,damp:.90,fold:.092,spread:1.34,limit:1.32,stretch:1.10,coupling:1.28}
];
const skirtResponse=[
 {name:'羊毛混纺',gsm:265,note:'厚褶把压力分散到两侧，断边留有绒纤维。',depth:.178,radius:.235,rate:12,damp:.94,fold:.13,spread:1.17,limit:.89,stretch:.84,coupling:1.10},
 {name:'精纺斜纹',gsm:205,note:'沿斜纹牵动相邻褶面，斜拉时更容易沿纹开裂。',depth:.217,radius:.204,rate:17,damp:.80,fold:.08,spread:1.25,limit:.81,stretch:1.03,coupling:.96},
 {name:'磨毛法兰绒',gsm:235,note:'压痕宽而柔软，回落较慢，撕开后边缘松散。',depth:.237,radius:.243,rate:9,damp:.92,fold:.14,spread:1.06,limit:.74,stretch:1.13,coupling:.82},
 {name:'棉府绸',gsm:120,note:'压点周围出现细折，拉裂后沿经纬留下窄缝。',depth:.163,radius:.169,rate:22,damp:.73,fold:.17,spread:1.38,limit:.94,stretch:.78,coupling:1.23},
 {name:'缎面',gsm:108,note:'压点周围出现柔软细褶，高光随拉动滑移，破口沿斜向扩展。',depth:.204,radius:.204,rate:19,damp:.74,fold:.093,spread:1.29,limit:.96,stretch:.98,coupling:.88},
 {name:'麂皮绒',gsm:310,note:'短绒吸收高光，受压缓慢回位，撕开后留下毛边。',depth:.146,radius:.238,rate:11,damp:.97,fold:.08,spread:1.11,limit:1.24,stretch:.74,coupling:1.36},
 {name:'精纺条纹',gsm:182,note:'条纹随局部张力弯曲，切口沿斜纹展开。',depth:.184,radius:.207,rate:20,damp:.82,fold:.10,spread:1.31,limit:1.07,stretch:.85,coupling:1.02},
 {name:'金属织锦',gsm:335,note:'压折处有细碎反光，硬挺经纬在拉裂时留下散开的织边。',depth:.148,radius:.211,rate:17,damp:.89,fold:.16,spread:1.15,limit:1.15,stretch:.74,coupling:1.2}
];
const bareResponse={name:'皮肤',depth:.135,radius:.138,rate:15,damp:.90,fold:0,spread:1.03};
const contactUniforms={pressCenter:{value:new THREE.Vector3(0,-10,0)},tissueCenter:{value:new THREE.Vector3(0,-10,0)},pressAxis:{value:new THREE.Vector3(0,0,1)},tissueAxis:{value:new THREE.Vector3(0,0,1)},pressLevels:{value:new THREE.Vector4()},pressShape:{value:new THREE.Vector4(.15,1,0,0)},pullCenter:{value:new THREE.Vector3(0,-10,0)},toePull:{value:new THREE.Vector3()},toeReach:{value:.20},pullAxis:{value:new THREE.Vector3(0,1,0)},footBarrier:{value:new THREE.Vector4()}};
const touchDeclarations=`uniform vec3 pressCenter,tissueCenter,pressAxis,tissueAxis,pullCenter,toePull; uniform vec4 pressLevels,pressShape; uniform float toeReach; uniform vec3 pullAxis; uniform vec4 footBarrier;`;
const touchFunctions=touchDeclarations+`
vec3 pressureField(vec3 p,vec3 n,bool skin){
 vec3 dp=vec3(0.);
 if(pressLevels.x+pressLevels.y>.00003){

  vec3 axis=skin?tissueAxis:pressAxis;
  vec3 d=p-(skin?tissueCenter:pressCenter);
  float radius=pressShape.x*(skin?1.05:1.);
  float axial=dot(d,axis), depth=skin?pressLevels.y:pressLevels.x;
  vec3 planar=d-axis*axial;
  vec3 wale=abs(axis.y)<.93?normalize(vec3(0.,1.,0.)-axis*axis.y):normalize(vec3(0.,0.,1.)-axis*axis.z);
  vec3 weft=cross(axis,wale);
  vec2 uv=vec2(dot(planar,weft),dot(planar,wale))/radius;
  float stretch=skin?1.06:pressShape.y;
  float r2=dot(uv*vec2(stretch,1./stretch),uv*vec2(stretch,1./stretch));
  if(r2<8. && abs(axial)<radius*2.3){
   float r=sqrt(r2+.00001),core=exp(-1.85*r2),lip=exp(-6.5*(r-1.01)*(r-1.01));
   float gate=(1.-smoothstep(radius*.37,radius*1.80,abs(axial)))*smoothstep(-.5,.40,dot(n,axis));
   float fold=skin?0.:pressShape.z*lip*(.64*sin(uv.x*8.+uv.y*1.5)+.36*cos(uv.x*4.-uv.y*7.));
   dp+=gate*depth*(axis*(-core+(skin?.155:.16)*lip+fold)+planar/radius*exp(-1.55*r2)*(skin?.115:.092));
  }
 }
 return dp;
}
vec3 footLift(vec3 p,vec3 n){
  if(dot(toePull,toePull)<.0000001)return vec3(0.);
  vec3 tangent=toePull-pullAxis*dot(toePull,pullAxis);
  vec3 dir=normalize(pullAxis*max(.0001,dot(toePull,pullAxis)+.25*length(tangent))+.53*tangent);
  vec3 d=p-pullCenter;
  float weight=exp(-dot(d,d)/(toeReach*toeReach))*smoothstep(.09,.72,dot(n,dir));
  float lift=.28*(1.-exp(-length(toePull)/.28))*weight*smoothstep(0.,.16,1.-uv.y);
  float approaching=dot(footBarrier.xyz,dir);
  if(approaching>.0001)lift=min(lift,max(0.,footBarrier.w-dot(footBarrier.xyz,p))/approaching);
  return dir*lift;
}
vec3 displaced(vec3 p,vec3 n,float layer){
 bool inner=layer<.5 || (layer<1.5 && pressShape.w>1.5);
 vec3 dp=pressureField(p,n,inner);
 if(!inner && pressLevels.x+pressLevels.y>.00003){
  float spacing=max(0.,dot(pressCenter-tissueCenter,tissueAxis));
  float supported=1.-smoothstep(.009,.075,spacing);
  if(supported>0.){
   // A fitted yarn follows the same moving skin surface. It can wrinkle outward without cutting beneath it.
   vec3 tissue=pressureField(p,n,true);
   float relief=max(0.,dot(dp-tissue,n));
   vec3 d=p-pressCenter;float rr=length(d-pressAxis*dot(d,pressAxis))/pressShape.x;
   float cushion=.0016*pressLevels.z*exp(-.78*rr*rr)*smoothstep(-.30,.5,dot(n,pressAxis));
   dp=mix(dp,tissue+n*(.36*relief+cushion),supported);
  }
 }
 if(layer>2.5)dp+=footLift(p,n);
 return dp;
}
`;
function contactMaterial(mesh,layer){
 const m=mesh.material;Object.assign(m.uniforms,contactUniforms);m.uniforms.surfaceLayer={value:layer};
 m.vertexShader='uniform float surfaceLayer;\n'+touchFunctions+m.vertexShader.replace('vec4 p=modelMatrix*vec4(',`vec3 offset=displaced(position,normal,surfaceLayer);
 vec3 surfaceNormal=normal;
 if(dot(offset,offset)>1.e-12){
  vec3 axis=abs(normal.y)<.90?vec3(0.,1.,0.):vec3(1.,0.,0.);
  vec3 a=normalize(cross(axis,normal)),b=cross(normal,a);float h=.003;
  vec3 da=a*h+displaced(position+h*a,normal,surfaceLayer)-offset;
  vec3 db=b*h+displaced(position+h*b,normal,surfaceLayer)-offset;
  surfaceNormal=normalize(cross(da,db));
 }
 vec4 p=modelMatrix*vec4(offset+`).replace('mat3(modelMatrix)*normal','mat3(modelMatrix)*surfaceNormal');
 m.needsUpdate=true;
}

const clamp=THREE.MathUtils.clamp;
const scene=new THREE.Scene();
const camera=new THREE.PerspectiveCamera(12,1,.02,85);
const canvas=document.querySelector('#scene');
const renderer=(()=>{try{return new THREE.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'high-performance',preserveDrawingBuffer:false});}catch(e){const error=document.querySelector('#error');error.hidden=false;i18n.label(error,'当前浏览器未能启动 3D 视窗。请启用硬件加速，再用 Chrome 或 Edge 打开此页。');throw e;}})();
renderer.setClearColor(0x000000,0);
renderer.outputColorSpace=THREE.SRGBColorSpace;
const wardrobe=createTextiles(renderer);
const fabric={color:0,dye:0,skirt:0,shade:0,cut:0,denier:20,elastic:65};
const dyes=[['原色',null],['墨黑',[24,23,28]],['珍珠白',[239,235,226]],['薄荷绿',[103,222,177]],['芭比粉',[247,58,158]],['勃艮第红',[132,28,58]],['钴蓝',[43,82,215]],['可可棕',[111,71,53]]];
const cuts=['经典百褶','利落 A 字','花苞裙','不对称斜摆'];
const inspectionLight={value:0};
const skirtUniforms={inspectionLight,skirtStyle:{value:0},cutStyle:{value:0},panelDye:{value:new THREE.Vector3()},panelTint:{value:new THREE.Vector3()},tintReference:{value:0},tartanTile:{value:wardrobe.skirts[1].map},woolTile:{value:wardrobe.brushedWool}};
const body=new THREE.Group();scene.add(body);
const torsoHeight=3.92;
// The pelvis turns over planted feet. Angles are in degrees; bend is the knee angle of the straighter leg.
const standingPoses=[
 {name:'原版站姿',tilt:3.3,twist:-9.5,bend:6,feet:[[-.14,-.24,-4],[.61,.28,0,6]]},
 {name:'T 台交步',tilt:6.15,twist:8,bend:15.5,feet:[[.14,.7,-10.5],[-.15,-.85,19.5,10.75]]},
 {name:'日系内扣',tilt:.8,twist:3,bend:25,feet:[[-.535,.19,23],[.535,-.17,-24]]},
 {name:'霸气宽站',tilt:-1.25,twist:-8,bend:12,feet:[[-.88,.29,-17],[1.01,-.2,20]]},
 {name:'斜向错步',tilt:7.1,twist:16,bend:12,feet:[[-.34,.59,24],[.66,-.56,12,14]]}
];
let stance=0;
const hipLandmark=3.34,kneeLandmark=1.61,limbFrames=[null,null];
const frameRotation=new THREE.Quaternion(),unitFrame=new THREE.Quaternion();
const ankleBlend=.235,hipBlendStart=2.28,hipBlendEnd=3.14;
const hipSection=new THREE.Vector3(),hipTarget=new THREE.Vector3();
function jointCenter(height,side){
 const c=legCenter(height,side);return new THREE.Vector3(c.x,height+stanceHeight(height,side),c.z);
}
function ankleLandmark(side){const p=jointCenter(0,side);p.y-=.17;return p;}
// Neighbouring bone transforms meet at their common joint. Interpolating the rotation there
// keeps each cross-section rigid, including the two meshes meeting at the ankle.
function limbTransform(f,y){
 if(y<f.ankle.y+ankleBlend){
  const w=smooth(f.ankle.y-ankleBlend,f.ankle.y+ankleBlend,y);
  return [w===0?f.foot:frameRotation.slerpQuaternions(f.foot,f.shin,w),f.ankle,f.planted];
 }
 if(y<f.knee.y+.18){
  const w=smooth(f.knee.y-.18,f.knee.y+.18,y);
  return [w===0?f.shin:frameRotation.slerpQuaternions(f.shin,f.thigh,w),f.knee,f.bent];
 }
 if(y<=hipBlendStart)return [f.thigh,f.hip,f.hip];
 if(y>=hipBlendEnd)return [unitFrame,f.hip,f.hip];
 // A cubic centreline meets the moving thigh and the fixed pelvis at their own
 // positions and tangents. Each cross-section turns rigidly about that centreline.
 const span=hipBlendEnd-hipBlendStart,t=(y-hipBlendStart)/span,w=t*t*(3-2*t);
 const travel=(hipBlendStart-f.hip.y)*(1-w)+span*t*(1-t)*(1-t);
 hipSection.set(f.hip.x,y,f.hip.z);hipTarget.copy(hipSection).addScaledVector(f.thighDelta,travel);
 return [frameRotation.slerpQuaternions(f.thigh,unitFrame,w),hipSection,hipTarget];
}
// The front thigh follows the femur while the posteromedial tissue is attached to
// the pelvis. Two transverse shears redistribute the section as it turns. Each
// shear has unit determinant, and reversing their order gives the contact inverse.
function shiftHipTissue(p,f,inverse=false){
 const y=p.y;if(y<=2.68||y>=3.09)return p;
 const span=(y-f.hip.y)*smooth(2.68,2.94,y)*(1-smooth(2.94,3.09,y));
 const dx=.42*span*f.thighDelta.x,dz=.46*span*f.thighDelta.z,side=Math.sign(f.hip.x);
 const front=z=>smooth(-.41,.39,z)-.5;
 const lateral=x=>smooth(-.38,.37,side*(x-f.hip.x))-.5;
 if(inverse){p.z-=dz*lateral(p.x);p.x-=dx*front(p.z);}
 else{p.x+=dx*front(p.z);p.z+=dz*lateral(p.x);}
 return p;
}
function posePoint(p,side){
 const f=limbFrames[side<0?0:1];if(!f)return p;
 shiftHipTissue(p,f);const [q,from,to]=limbTransform(f,p.y);return p.sub(from).applyQuaternion(q).add(to);
}
function restPoint(p,f){
 const fixed=p.clone(),inv=new THREE.Quaternion();
 for(let i=0;i<5;i++){
  const h=p.y,[q,from,to]=limbTransform(f,h);
  p.copy(fixed).sub(to).applyQuaternion(inv.copy(q).invert()).add(from);
  if(Math.abs(h-p.y)<.00005)break;
 }
 return shiftHipTissue(p,f,true);
}
// Encode the current hanging edge by azimuth for a soft contact shadow on both legs.
const edgeBins=192,edgePixels=new Uint8Array(edgeBins*4);
const edgeTexture=new THREE.DataTexture(edgePixels,edgeBins,1,THREE.RGBAFormat);
edgeTexture.wrapS=THREE.RepeatWrapping;edgeTexture.minFilter=THREE.LinearFilter;edgeTexture.magFilter=THREE.LinearFilter;
const edgeHeight=new Float32Array(edgeBins),edgeRadius=new Float32Array(edgeBins);
function updateEdgeShadow(attribute,segments){
 edgeHeight.fill(Infinity);
 const sectorAngle=(x,z)=>Math.atan2(x,z+.048)/TAU*edgeBins;
 for(let i=0;i<segments;i++){
  const x=attribute.getX(i),z=attribute.getZ(i),x1=attribute.getX(i+1),z1=attribute.getZ(i+1);
  const a=sectorAngle(x,z);let b=sectorAngle(x1,z1);
  if(b-a>edgeBins/2)b-=edgeBins;if(b-a< -edgeBins/2)b+=edgeBins;
  const y=attribute.getY(i),y1=attribute.getY(i+1);
  for(let k=Math.ceil(Math.min(a,b)-.5);k<=Math.floor(Math.max(a,b)-.5);k++){
   const t=(k+.5-a)/(b-a||1),bin=(k+edgeBins)%edgeBins,h=y+(y1-y)*t;
   if(h<edgeHeight[bin]){
    edgeHeight[bin]=h;edgeRadius[bin]=Math.hypot(x+(x1-x)*t,z+(z1-z)*t+.048);
   }
  }
 }
 for(let k=0;k<edgeBins;k++){
  const i=4*k;
  edgePixels[i]=255*clamp((edgeHeight[k]-2.1)/1.9,0,1);
  edgePixels[i+1]=255*clamp(edgeRadius[k]/1.95,0,1);edgePixels[i+3]=255;
 }
 edgeTexture.needsUpdate=true;
}
const vertexShader=`
varying vec2 vUv;
varying vec3 vLocal;
varying vec3 vPoint;
varying vec3 vNormal;
void main(){
 vLocal=position;vUv=uv;
 vec4 p=modelMatrix*vec4(position,1.);
 vPoint=p.xyz;
 vNormal=mat3(modelMatrix)*normal;
 gl_Position=projectionMatrix*viewMatrix*p;
}`;
// A footprint filter fades yarn detail above the pixel sampling frequency.
const common=`
uniform float inspectionLight; uniform sampler2D edgeTexture; varying vec3 vLocal; varying vec2 vUv; varying vec3 vPoint; varying vec3 vNormal;
const float tau=6.2831853;
float band(float phase){return cos(phase*tau)*exp(-3.2*pow(fwidth(phase),2.));}
float hash(vec2 p){p=fract(p*vec2(.1031,.11369));p+=dot(p,p.yx+19.19);return fract((p.x+p.y)*p.x);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float bell(float x,float center,float radius){float t=(x-center)/radius;return exp(-t*t);}
float hemLight(vec3 p){
 vec2 radial=vec2(p.x,p.z+.048);
 vec2 edge=texture2D(edgeTexture,vec2(atan(radial.x,radial.y)/tau,.5)).rg;
 float hem=2.1+1.9*edge.r,air=clamp(1.95*edge.g-length(radial),0.,.55);
 float below=hem-p.y;
 float legacy=.50+.36*smoothstep(-.018,.11+air*.36,below)+.14*smoothstep(.012,.05+.18*air,below);
 float penumbra=.10+.59*air;
 float opening=.52+.12*air+.43*smoothstep(-penumbra,.25+penumbra,below)+.05*smoothstep(0.,penumbra,below);
 return mix(legacy,min(1.,opening),smoothstep(2.64,2.99,p.y));
}
// Studio lamps stay in world space. Only the viewing vector follows the camera.
vec3 studioDirection(vec3 direction){return normalize(direction*mat3(viewMatrix));}
vec3 keyLight(){return normalize(mix(vec3(-.72,.64,.91),studioDirection(vec3(-1.,.22,.15)),inspectionLight));}
float seatCavity(vec3 p){
 return smoothstep(.14,.39,-p.z)*bell(p.x,0.,.092)*smoothstep(3.02,3.21,p.y)*(1.-smoothstep(3.38,3.78,p.y));
}
float seatContact(vec3 p,vec3 normal){
 float ax=abs(p.x),foldY=3.008+.72*(ax-.275)*(ax-.275)+.035*bell(ax,0.,.11);
 float span=smoothstep(.004,.080,ax)*(1.-smoothstep(.44,.72,ax));
 float contact=.145*bell(p.y,foldY-.006,.049)+.048*bell(p.y,foldY-.032,.12);
 return 1.-.16*seatCavity(p)-span*contact*smoothstep(.18,.70,-normal.z)*(.58+.42*smoothstep(-.1,.6,-normal.y));
}
vec3 edgeLight(){return normalize(vec3(.81,.34,-.91));}
vec3 sightLine(){return normalize(cameraPosition-vPoint);}

`;
const photo=new THREE.TextureLoader().load('./assets/textures/skin-photo.png');
const grain=new THREE.TextureLoader().load('./assets/textures/skin-grain.png');
grain.wrapS=grain.wrapT=THREE.RepeatWrapping;grain.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
// Packed, seamless skin fields: perfusion, pigmentation and follicle height.
const dermis=new THREE.TextureLoader().load('./assets/textures/skin-dermis.jpg');
dermis.wrapS=dermis.wrapT=THREE.RepeatWrapping;
dermis.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
// Baked from the pore height and grain fields: RG slope, B follicle mask, A height.
const skinNormalMap=new THREE.TextureLoader().load('./assets/textures/skin-normal.webp');
skinNormalMap.wrapS=skinNormalMap.wrapT=THREE.RepeatWrapping;
skinNormalMap.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
const skinLayers=touchDeclarations+`
uniform sampler2D dermis;
uniform sampler2D grain;
uniform sampler2D skinNormal;
uniform sampler2D ssThickness;
uniform vec2 ssTexel,ssClip;
uniform float skinTiles;
uniform vec2 skinOffset;
struct SkinLayer {vec3 color;vec3 normal;float roughness;float oil;};
SkinLayer skinAtUV(vec3 outward,float warmth,float golden,float dryness,float u,float tiles,vec2 offset){
 float az=u*tau;
 vec2 coord=vec2(u*tiles,vLocal.y*1.55)+offset;
 coord+=.023*vec2(sin(az*2.+vLocal.y*2.6),cos(az+vLocal.y*3.2));
 vec2 wide=vec2(u,vLocal.y*.61)+offset*.37;
 vec3 field=texture2D(dermis,coord).rgb,broad=texture2D(dermis,wide).rgb;
 float blood=(field.r-.50)*.98+(broad.r-.50)*.78+warmth;
 float pigment=(field.g-.50)*.69+(broad.g-.50)*.42;
 float follicle=max(0.,.535-field.b);
 vec3 albedo=vec3(.931,.745,.660);
 albedo+=blood*vec3(.044,-.076,-.059);
 albedo-=pigment*vec3(.084,.110,.099);
 albedo+=golden*vec3(.021,.011,-.044)-follicle*vec3(.19,.23,.20);
 vec2 grainUv=coord*3.+.032*field.rg;
 vec3 grainSample=texture2D(grain,grainUv).rgb;
 // The baked map already contains the pore gradient and its per-follicle amplification,
 // so no derivative taps or textureOffset lookups are needed at runtime.
 vec3 baked=texture2D(skinNormal,coord).rgb;
 vec2 slope=(baked.xy-.5)*(1./3.);
 vec3 tangent=normalize(cross(abs(outward.y)<.94?vec3(0.,1.,0.):vec3(1.,0.,0.),outward));
 vec3 bitangent=normalize(cross(outward,tangent));
 SkinLayer skin;
 float micro=1.-smoothstep(.032,.105,max(length(dFdx(vLocal)),length(dFdy(vLocal))));
  skin.normal=normalize(outward+micro*(slope.x*tangent+slope.y*bitangent));
 float undertone=(broad.r-.50)*.60+(field.g-.50)*.24;
  skin.color=albedo+(grainSample.b-.55)*.031+undertone*vec3(.047,-.018,-.038);
  float tinyPigment=smoothstep(.63,.82,field.g)*smoothstep(.51,.66,grainSample.b)*micro;
  skin.color-=tinyPigment*vec3(.035,.041,.035);
  if(pressLevels.w>.0002 || pressLevels.z>.0002){
   vec3 d=vLocal-tissueCenter;float axial=dot(d,tissueAxis),rr=length(d-axial*tissueAxis)/pressShape.x;
   float facing=smoothstep(-.06,.60,dot(outward,tissueAxis))*(1.-smoothstep(.055,.22,abs(axial)));
   float center=exp(-1.9*rr*rr)*facing,rim=exp(-6.*(rr-.97)*(rr-.97))*facing;
   float pale=center*pressLevels.z,reflow=center*max(0.,pressLevels.w-pressLevels.z);
   skin.color=mix(skin.color,skin.color*vec3(.979,1.048,1.051)+vec3(.023,.014,.005),.82*pale);
   skin.color+=(rim*pressLevels.z*.24+reflow*.59)*vec3(.035,-.054,-.045);
  }
 // Sebum pools on the high points; keratinised patches read drier and scatter more.
 float sebum=clamp(smoothstep(.46,.84,broad.r)*(.40+.60*micro)+.22*smoothstep(.60,.88,field.g)-2.1*dryness,0.,1.);
 skin.oil=sebum;
 skin.roughness=clamp(.495+dryness+(field.b-.52)*.20+(broad.g-.5)*.11-.075*sebum,.34,.68);
 return skin;
}
SkinLayer sampleSkin(vec3 N,float warmth,float golden,float dryness){
 return skinAtUV(N,warmth,golden,dryness,vUv.x,skinTiles,skinOffset);
}
SkinLayer pelvicSkin(vec3 N){
 float u=.5+atan(vLocal.x,vLocal.z+.05)/tau;
 return skinAtUV(N,.04,.22,0.,u,5.,vec2(.51,.31));
}
float skinReflection(vec3 N,vec3 V,vec3 L,float roughness){
 vec3 H=normalize(V+L);
 float nl=max(dot(N,L),0.),nv=max(dot(N,V),.025),nh=max(dot(N,H),0.);
 // A dielectric microfacet lobe with a finite softbox footprint. Pores
 // modulate the roughness while the underlying skin colour stays diffuse.
 float a2=pow(roughness,4.)+.017;
 float d=nh*nh*(a2-1.)+1.;
 float distribution=a2/(3.14159*d*d);
 float visibility=.5/max(.001,nv*sqrt(nl*nl*(1.-a2)+a2)+nl*sqrt(nv*nv*(1.-a2)+a2));
 float fresnel=.031+.969*pow(1.-clamp(dot(V,H),0.,1.),5.);
 return distribution*visibility*fresnel*nl;
}
vec3 illuminateSkin(SkinLayer skin,float contact,float cavity){
 vec3 N=skin.normal,V=sightLine(),L=normalize(vec3(-.73,.52,.87)),H=normalize(L+V);
 float nl=dot(N,L),nv=max(dot(N,V),.022);
 float direct=clamp((nl+.18)/1.18,0.,1.),facing=max(0.,dot(N,V));
 float wrapR=clamp((nl+.48)/1.48,0.,1.),wrapG=clamp((nl+.22)/1.22,0.,1.);
 // Schlick Fresnel for a 1.4 IOR dielectric; it also removes diffuse energy on grazing angles.
 float fresnel=.028+.972*pow(1.-nv,5.);
 vec3 scatter=skin.color*vec3(.18*(wrapR-direct),.090*(wrapG-direct),0.)+vec3(.028,.012,.008)*(1.-direct);
 scatter+=vec3(.028,.010,.005)*pow(1.-facing,2.6)*smoothstep(.18,.95,-nl);
 // Shadowed skin stays warm instead of turning grey: the same light that leaves
 // the surface is reddened by the tissue it travelled through.
 float shade=clamp(1.-direct,0.,1.);
 scatter+=skin.color*vec3(.095,.024,.013)*shade*shade;
 scatter+=skin.color*vec3(.070,.018,.009)*(1.-clamp(cavity,0.,1.));
 // Screen-space transmission: the thickness buffer reports how much tissue this view
 // ray crosses, so a backlit ankle reddens far more than a thigh.
 float sssZ=gl_FragCoord.z*2.-1.;
 float sssFront=(2.*ssClip.x*ssClip.y)/(ssClip.y+ssClip.x-sssZ*(ssClip.y-ssClip.x));
 float sssBack=texture2D(ssThickness,gl_FragCoord.xy*ssTexel).r;
 float sssThickness=sssBack>sssFront+.0008?min(sssBack-sssFront,.26):.062;
 float sssTransmit=exp(-sssThickness*13.);
 // Grazing silhouettes look through the least tissue, so the glow gathers there.
 float sssRim=pow(1.-clamp(dot(N,V),0.,1.),1.5);
 scatter+=skin.color*vec3(1.30,.42,.30)*pow(clamp(dot(V,-L),0.,1.),2.6)*sssTransmit*(.06+.36*sssRim);
 vec3 color=skin.color*(.555+.395*direct*(1.-contact)+.055*facing)*(1.-.20*fresnel)+scatter;
 // Two specular lobes: a tight sebum glint above a broader dermal sheen.
 float nh=max(dot(N,H),0.);
 float sharp=mix(skin.roughness*.72,skin.roughness*.58,skin.oil);
 float spec=1.86*skinReflection(N,V,L,sharp)+.42*skinReflection(N,V,L,clamp(skin.roughness*1.26,.30,.80));
 spec+=.030*pow(nh,220.)*skin.oil;
 color+=vec3(1.,.958,.912)*spec*(1.-contact);
 color+=vec3(.79,.86,.95)*.80*skinReflection(N,V,normalize(vec3(.76,.25,.79)),skin.roughness+.055)*(1.-contact);
 color+=vec3(.045,.048,.052)*pow(max(dot(N,edgeLight()),0.),3.)*(.55+.45*pow(1.-facing,2.));
 float fill=max(dot(N,normalize(vec3(.59,.62,-.70))),0.);
 color+=skin.color*.22*fill*fill*smoothstep(2.70,3.24,vLocal.y)*(1.-smoothstep(4.24,4.60,vLocal.y));
 // A large rear softbox reveals the continuous planes of the lumbar
 // region and posterior thighs when the model turns away from the key.
 vec3 backLamp=normalize(vec3(-.24,.86,-.88));
 float wrap=clamp((dot(N,backLamp)+.13)/1.13,0.,1.);
 float reflected=pow(max(dot(N,normalize(backLamp+V)),0.),10.);
 color+=(skin.color*.196*wrap+.050*reflected*wrap)*smoothstep(2.54,3.05,vLocal.y);
 return color*cavity;
}
`;
function skinUniforms(tiles,x,y){
 return {dermis:{value:dermis},grain:{value:grain},skinNormal:{value:skinNormalMap},skinTiles:{value:tiles},skinOffset:{value:new THREE.Vector2(x,y)}};
}
const clothVertex=vertexShader
 .replace('varying vec2 vUv;', 'attribute float stretch; attribute vec3 restWale, riseWeave; varying vec3 yarnAxis, riseChart; varying float elongation; varying vec2 vUv;')
 .replace('vUv=uv;', 'vUv=uv; riseChart=riseWeave; elongation=stretch; yarnAxis=mat3(modelMatrix)*restWale;');
const torsoLight=`
vec3 lightTorso(vec3 color,vec3 N){
 float windowLight=dot(N,normalize(vec3(-.92,.36,.60)));
 color*=.85+.16*smoothstep(-.50,.67,windowLight);
 color+=vec3(.068,.063,.060)*pow(max(0.,windowLight),2.);
 return color+vec3(.036,.040,.047)*pow(max(dot(N,edgeLight()),0.),4.);
}`;
const legSkinLight=`
uniform sampler2D photo; uniform float showYarn;
uniform sampler2D yarnDepth;
uniform sampler2D yarnCoverage;
uniform mat4 yarnLightMatrix;
uniform float side;
float shadowTap(vec2 uv,float surfaceDepth,float bias){
 float gap=surfaceDepth-texture2D(yarnDepth,uv).r;
 vec2 yarn=texture2D(yarnCoverage,uv).rg;
 float contact=1.-smoothstep(.025,.105,gap*8.75);
 return (yarn.x*.15+yarn.y*.40)*contact*smoothstep(bias,bias+.00025,gap);
}
float yarnShadow(vec3 N,vec3 L){
 vec3 lightCoord=(yarnLightMatrix*vec4(vLocal,1.)).xyz*.5+.5;
 if(any(lessThan(lightCoord,vec3(0.)))||any(greaterThan(lightCoord,vec3(1.))))return 0.;
 float bias=.000075+.00016*(1.-max(dot(N,L),0.));
 float gap=max(0.,lightCoord.z-texture2D(yarnDepth,lightCoord.xy).r);
 float stepSize=clamp(.80+gap*320.,.8,6.)/1024.;
 float sum=0.;
 for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
  vec2 offset=vec2(float(i),float(j))*stepSize;
  float weight=(i==0?2.:1.)*(j==0?2.:1.);
  sum+=weight*shadowTap(lightCoord.xy+offset,lightCoord.z,bias);
 }
 return sum/16.;
}
vec3 shadeLegSkin(vec3 baseN,float u,float landmarkY){
 vec3 L=normalize(vec3(-.73,.52,.87));
 float angle=(u-.5)*tau,medial=side*sin(angle);
 float kneeY=1.61,dy=landmarkY-kneeY;
 float front=smoothstep(.08,.83,cos(angle));
 // Diffuse warmth under the skin, feathered beyond the facets of the kneecap.
 float blushWidth=.67+.09*smoothstep(-.12,.13,dy);
 float blush=exp(-pow((dy+.024*medial)/.205,2.)-pow((medial-.055)/blushWidth,2.))*front;
 float innerThigh=smoothstep(-.10,.85,medial)*bell(landmarkY,2.65,.61);
 float backKnee=bell(dy,0.,.22)*smoothstep(.05,.88,-cos(angle));
 float warmth=.87*blush+.20*innerThigh+.15*backKnee-.13*bell(landmarkY,1.02,.39)*front;
 float golden=.36+.28*cos(angle-.85)*bell(landmarkY,2.22,1.13);
 // Regional conditioning: the kneecap and shin carry thicker keratin while the
 // ankle bone and inner thigh stay oilier and glossier.
 float kneePlate=bell(landmarkY,kneeY,.118)+.55*bell(landmarkY,kneeY+.03,.20);
 float shinPlate=smoothstep(.34,.64,landmarkY)*(1.-smoothstep(1.26,1.50,landmarkY))*front;
 float ankleBone=bell(landmarkY,.20,.082)*(.45+.55*front);
 float dryness=.02*front-.029*blush+.052*kneePlate+.038*shinPlate-.028*ankleBone-.018*innerThigh;
 SkinLayer skin=skinAtUV(baseN,warmth,golden,dryness,u,skinTiles,skinOffset);
 vec2 coord=vec2(.5+.5*side*sin(angle),clamp((landmarkY-1.10)/1.70,0.,1.));
 float detail=texture2D(photo,coord).r-.502;
 skin.color+=.25*detail*smoothstep(1.10,1.29,landmarkY)*(1.-smoothstep(2.68,2.80,landmarkY));
 float hollow=bell(landmarkY,kneeY-.106,.087)*bell(medial,-.47,.26)
             +.72*bell(landmarkY,kneeY-.065,.104)*bell(medial,.56,.23);
 float highThigh=smoothstep(2.72,3.20,landmarkY);
 float innerContact=.13*highThigh*smoothstep(.60,.97,medial)*(.58+.42*front);
 return illuminateSkin(skin,showYarn>.5?yarnShadow(baseN,L):0.,(1.-.078*hollow*front)*(1.-innerContact));
}`;
const skinShader=common+skinLayers+torsoLight+legSkinLight+`
void main(){
 vec3 baseN=normalize(vNormal),C=shadeLegSkin(baseN,vUv.x,vUv.y*3.92);
 if(vLocal.y>3.48){
  SkinLayer hip=pelvicSkin(baseN);
  C=mix(C,lightTorso(illuminateSkin(hip,0.,1.),hip.normal),smoothstep(3.48,3.82,vLocal.y));
 }
 C*=hemLight(vLocal)*seatContact(vLocal,baseN);
 gl_FragColor=vec4(C,1.);
}`;
// Sample one rest-space weave in the visible cloth and in its projected shadow.
const silkLightPhase={value:0};
const openWeave=`
// Projected yarn mass per unit area after the loops open under load.
float fiberRetention(float extension){return 1./(1.+2.65*clamp(extension,0.,5.));}
uniform float patterned,denier;
varying vec3 riseChart;
uniform sampler2D yarnTile;
uniform vec2 yarnRepeat;
float openCoverage(vec2 uv){
 float thread=texture2D(yarnTile,uv*yarnRepeat).r;
 if(riseChart.z>0.)thread=mix(thread,texture2D(yarnTile,riseChart.xy*yarnRepeat).r,riseChart.z);
 return clamp(thread*(.86+.006*denier),0.,1.);
}`;
const stockingShader=common+openWeave+`
varying float elongation;
uniform float ivory,silkPhase,construction,customDye; uniform vec3 yarnDye;
varying vec3 yarnAxis;
uniform sampler2D integrity;
// Elongated studio reflections follow the knit direction, even on a lifted flap.
float stripReflection(vec3 L,vec3 V,vec3 N,vec3 wale,vec3 course,float width,float lengthwise){
 vec3 H=normalize(L+V);
 vec2 slope=vec2(dot(H,course)/width,dot(H,wale)/lengthwise);
 return exp(-dot(slope,slope))*smoothstep(-.15,.30,dot(N,L))*smoothstep(.16,.70,dot(N,H));
}
vec4 knitDetail(vec2 uv){
 vec2 yarn=uv*vec2(242.,660.);
 float knit=band(yarn.y+.24*cos(tau*yarn.x))*.55+band(2.*yarn.x+abs(fract(yarn.y)-.5))*.45;
 vec2 footprint=fwidth(yarn);
 float resolved=1.-smoothstep(.19,.58,max(footprint.x,footprint.y));
 float course=fract(yarn.y),needle=abs(fract(yarn.x+.5)-.5);
 float yarnPath=.09+.27*sin(3.14159*course);
 float filament=exp(-pow((needle-yarnPath)/.090,2.));
 float slub=(noise(vec2(uv.x*47.,uv.y*1160.))-.5)*exp(-fwidth(uv.y)*410.);
 return vec4(knit,resolved*(filament-.30),slub,band(uv.x*157.+.10*sin(tau*uv.y*12.)));
}
void main(){
 vec3 N=normalize(vNormal),V=sightLine();
 float facing=abs(dot(N,V));
 vec3 damage=texture2D(integrity,vUv).rgb;
 float intact=damage.r;
 if(intact<.015) discard;
 // Gathered yarn is denser on the intact side of a tear. Derive the moving lip
 // from the union of the openings so an overlapping tear leaves no old outline.
 vec2 texel=vec2(1./1024.,1./1536.);
 float cutL=1.-smoothstep(.045,.48,texture2D(integrity,vUv-vec2(2.4*texel.x,0.)).g);
 float cutR=1.-smoothstep(.045,.48,texture2D(integrity,vUv+vec2(2.4*texel.x,0.)).g);
 float cutD=1.-smoothstep(.045,.48,texture2D(integrity,vUv-vec2(0.,2.4*texel.y)).g);
 float cutU=1.-smoothstep(.045,.48,texture2D(integrity,vUv+vec2(0.,2.4*texel.y)).g);
 float lip=max(max(cutL,cutR),max(cutU,cutD))*smoothstep(.18,.70,damage.g);
 vec4 detail=knitDetail(vUv);
 if(riseChart.z>0.)detail=mix(detail,knitDetail(riseChart.xy),riseChart.z);
 float knit=detail.x,loops=detail.y,slub=detail.z,wale=detail.w;
 float base=.246+.0060*denier;
 float density=1.-pow(1.-base,1./max(.20,pow(facing,.71)));
 float pull=clamp(elongation,0.,5.),retained=fiberRetention(pull);
 density+=.039*knit+.083*slub+.115*loops;
 density=mix(density,.93,lip*(.50+.13*knit));
 vec3 dye=mix(mix(vec3(.092,.091,.098),vec3(.94,.925,.891),ivory),yarnDye,customDye);
 vec3 Nlight=faceforward(N,-V,N);
 vec3 dpdx=dFdx(vPoint),dpdy=dFdy(vPoint);
 vec2 du=dFdx(vUv),dv=dFdy(vUv);
 vec3 tangent=du.x*dpdy-dv.x*dpdx;
 tangent*=sign(du.x*dv.y-du.y*dv.x);
 tangent-=Nlight*dot(tangent,Nlight);
 vec3 W=tangent/max(length(tangent),1.e-12);
 vec3 restAxis=yarnAxis-Nlight*dot(yarnAxis,Nlight);
 float relaxed=smoothstep(2.85,3.12,vLocal.y)*(1.-smoothstep(.03,.30,elongation));
 if(length(restAxis)>.1)W=normalize(mix(W,normalize(restAxis)*(dot(restAxis,W)<0.?-1.:1.),relaxed));
 vec3 T=cross(W,Nlight);
 vec3 softbox=normalize(mix(vec3(-.57+.29*sin(silkPhase),.44,.96),keyLight(),inspectionLight));
 vec3 rimBox=normalize(vec3(.92,.24,-.58));
 float soft=stripReflection(softbox,V,Nlight,W,T,.48,.86);
 float silk=stripReflection(softbox,V,Nlight,W,T,.215,.72);
 float rim=stripReflection(rimBox,V,Nlight,W,T,.24,.76);
 float grazing=pow(1.-facing,2.3);
 vec3 C=dye*(.75+.25*max(dot(Nlight,keyLight()),0.));
 C+=mix(vec3(.105,.10,.115),vec3(.074,.07,.068),ivory)*grazing;
 C+=vec3(.053,.086,.106)*pow(max(dot(Nlight,edgeLight()),0.),3.6);
 vec3 B=cross(Nlight,T);
 float litLip=(cutR-cutL)*dot(T,keyLight())+(cutU-cutD)*dot(B,keyLight());
 C+=vec3(.074,.070,.067)*lip*clamp(litLip,-.46,1.);
 C+=.059*loops+knit*.045+slub*.063+min(pull,1.)*vec3(.050,.056,.055)*wale;
 C+=vec3(.023,.023,.026)*pow(1.-facing,3.6);
 C+=vec3(.032,.049,.050)*min(pull,1.4);
 if(patterned>.5){
  float yarnCover=openCoverage(vUv);
  // The centimetre-scale repeat has a sub-millimetre thread relief. Screen derivatives
  // of its filtered coverage keep that relief stable when the fabric recedes.
  vec3 across=cross(dFdy(vPoint),Nlight),along=cross(Nlight,dFdx(vPoint));
  float area=dot(dFdx(vPoint),across);
  vec3 slope=(across*dFdx(yarnCover)+along*dFdy(yarnCover))*sign(area)/max(abs(area),1.e-10);
  slope*=.0014/max(1.,length(slope)*.0035);
  vec3 fiberN=normalize(Nlight-slope);
  float fill=mix(.013,.034,ivory)+.008*denier/60.;
  density=mix(fill,.97,yarnCover);
  density=mix(density,max(density,.70),lip*.48);
  C=mix(mix(vec3(.080,.076,.085),vec3(.942,.925,.902),ivory),yarnDye,customDye)*(.65+.34*max(dot(fiberN,keyLight()),0.));
  C+=.032*grazing+.032*loops+.025*knit;
 }
 vec2 finishUV=vUv;
 if(riseChart.z>0.)finishUV=mix(finishUV,riseChart.xy,riseChart.z);
 if(construction>4.5 && construction<5.5){
  vec2 warp=finishUV*vec2(294.,713.);
  float fleck=smoothstep(.70,.97,noise(warp))*(1.-smoothstep(.35,1.9,max(fwidth(warp.x),fwidth(warp.y))));
  float foil=max(soft*.45,silk)+.56*rim;
  C+=vec3(.50,.49,.53)*foil*(.25+.24*knit+1.9*fleck);density+=.067;
 }else if(construction>5.5){
  float column=.5+.5*band(finishUV.x*69.+.045*sin(finishUV.y*78.));
  C=mix(C,dye*(.61+.36*max(0.,dot(Nlight,keyLight())))*(.79+.22*column)+.025*loops,.79);
  density=mix(density,.78+.14*column,.74);
 }
 if(customDye>.5 && patterned<.5)density+=(1.-density)*.14;
 // Thin the membrane and its contact shadow together; surviving yarn still catches the light.
 float rib=band(vUv.x*189.+.13*cos(tau*vUv.y*82.));
 if(riseChart.z>0.)rib=mix(rib,band(riseChart.x*189.+.13*cos(tau*riseChart.y*82.)),riseChart.z);
 float stretchedKnit=mix(.53*knit+.47*rib,rib,.55*smoothstep(.65,1.8,pull));
 float thinSheet=1.-pow(1.-clamp(density,.001,.992),retained);
 float thinPattern=density*mix(retained,sqrt(retained),.40);
 density=mix(thinSheet,thinPattern,patterned);
 density+=.094*stretchedKnit*(1.-retained)*sqrt(retained)*(1.-patterned);
 C+=.090*stretchedKnit*(1.-retained);
 float glints=clamp(1.+.40*knit+.85*loops+.34*slub,.52,1.55);
 float fray=(1.-damage.b)*intact;
 float gloss=mix(1.,.48,ivory)*(1.-.26*patterned);
 C+=gloss*((1.-.48*smoothstep(2.77,3.26,vLocal.y)*smoothstep(.18,.80,N.z))*(vec3(.213,.201,.207)*soft+vec3(.154,.147,.148)*silk)*glints+vec3(.10,.26,.29)*rim);
 C+=fray*(vec3(.072,.069,.071)+vec3(.24,.22,.21)*(soft+rim+.40*grazing)*glints);
 C*=hemLight(vLocal)*seatContact(vLocal,N);
 gl_FragColor=vec4(C,clamp(density*intact,0.,.98));
}`;
function surfaceMaterial(fragmentShader,uniforms,extra={}){
 return new THREE.ShaderMaterial({vertexShader,fragmentShader,uniforms:{...uniforms,inspectionLight},...extra});
}
// Sagittal landmarks specify the complete anterior and posterior contours.
// The kneecap is already included in the front contour. All layers share this profile.
const profile=[
 // height, half width, front, horizontal centre, back
 [0,.150,.095,.540,-.245],[.22,.154,.101,.538,-.258],[.48,.184,.142,.528,-.273],
 [.69,.228,.195,.502,-.307],[.87,.253,.222,.466,-.326],[1.08,.250,.241,.422,-.313],
 [1.37,.227,.265,.375,-.258],[1.50,.224,.291,.353,-.220],[1.62,.232,.311,.343,-.202],
 [1.71,.236,.313,.345,-.202],[1.83,.241,.311,.350,-.212],[2.00,.260,.328,.363,-.234],
 [2.26,.298,.367,.382,-.261],[2.54,.346,.396,.401,-.315],[2.79,.389,.409,.421,-.390],
 [3.03,.424,.413,.427,-.453],[3.24,.435,.410,.425,-.498],[3.42,.424,.401,.422,-.508],
 [3.65,.405,.386,.414,-.468],[3.92,.380,.350,.400,-.450]
];
// Shape-preserving Hermite slopes keep the silhouette inside neighbouring landmarks.
function curveSlopes(rows){return rows.map((row,i)=>row.map((_,k)=>{
 if(k===0)return 0;
 const left=rows[Math.max(0,i-1)],right=rows[Math.min(rows.length-1,i+1)];
 const h0=row[0]-left[0],h1=right[0]-row[0];
 if(!h0)return (right[k]-row[k])/h1;
 if(!h1)return (row[k]-left[k])/h0;
 const a=(row[k]-left[k])/h0,b=(right[k]-row[k])/h1;
 if(a*b<=0)return 0;
 const w0=2*h1+h0,w1=h1+2*h0;
 return (w0+w1)/(w0/a+w1/b);
}));}
function sampleCurve(rows,slopes,y,k){
 let i=0;while(i<rows.length-2&&y>rows[i+1][0])i++;
 const a=rows[i],b=rows[i+1],h=b[0]-a[0],t=clamp((y-a[0])/h,0,1),q=t*t;
 return (2*q*t-3*q+1)*a[k]+(q*t-2*q+t)*h*slopes[i][k]+(-2*q*t+3*q)*b[k]+(q*t-q)*h*slopes[i+1][k];
}
const slopes=curveSlopes(profile);
function calfWeight(y){
 return smooth(.18,.76,y)*(1-smooth(1.02,1.47,y));
}
function sampleProfile(y,k){const v=sampleCurve(profile,slopes,y,k);return k===1?v*(1-.062*calfWeight(y)):v;}
const smooth=(low,high,value)=>{const t=clamp((value-low)/(high-low),0,1);return t*t*(3-2*t);};
// In the front reference the navel and the top of the thigh gap are
// 172 pixels apart at a hip width of 295 pixels. Fit the waist around that
// landmark, keeping the lower pelvis, thigh roots and knees in place.
const navelHeight=4.187,lowerAbdomenY=4.004,dressCenterZ=-.048;
// The reference frame contains about one tenth of a hip width above the
// navel. The final ring provides a small allowance at tilted camera angles.
const torsoFrameTop=navelHeight+.170,torsoMeshTop=torsoFrameTop+.038;
const skirtFrontWaist=navelHeight-.149,skirtSeamY=skirtFrontWaist-.145;
// Continuous front and back contours from the gluteal fold to the abdomen.
// The skin, garment and collision fit share these landmarks and tangents.
const torsoSections=[
 [2.86,.852,.409,-.450],[2.98,.867,.411,-.507],[3.12,.878,.411,-.567],
 [3.26,.876,.410,-.612],[3.39,.861,.407,-.633],[3.51,.839,.407,-.632],
 [3.65,.798,.413,-.597],[3.80,.745,.427,-.545],[3.92,.700,.436,-.456],
 [4.01,.652,.432,-.365],[4.115,.602,.417,-.308],[navelHeight,.566,.405,-.291],
 [4.32,.521,.389,-.286],[torsoMeshTop,.515,.385,-.290]
];
const torsoSlopes=curveSlopes(torsoSections);
function torsoSection(y){
 return {width:sampleCurve(torsoSections,torsoSlopes,y,1),front:sampleCurve(torsoSections,torsoSlopes,y,2),back:sampleCurve(torsoSections,torsoSlopes,y,3)};
}
function glutealFold(ax){return 3.008+.72*(ax-.275)**2+.035*gauss(ax,0,.11);}
function pelvicSurface(y,sn,cs,section){
 const x=section.width*sn,ax=Math.abs(x),mid=.5*(section.front+section.back);
 const depth=.5*(section.front-section.back);
 const front=Math.max(0,cs),back=Math.max(0,-cs);
 const shaped=1-smooth(3.80,3.975,y);
 // Two broad volumes flow down and out from the sacrum, then turn under
 // towards the hamstrings. Their medial border fades before the lumbar curve.
 const height=glutealFold(ax);
 const seat=gauss(y,3.38,.52)*smooth(height-.18,height+.14,y);
 const cheek=.048*gauss(ax,.34,.32)*seat;
 const groove=(.148*gauss(y,3.31,.36)+.041*gauss(y,3.65,.33))*gauss(x,0,.096+.055*smooth(3.30,3.87,y));
 const sacrum=.023*gauss(y,3.99,.24)*gauss(x,0,.091)+.008*gauss(y,3.91,.18)*gauss(ax,.245,.11);
 const backArc=Math.pow(back,1-.27*shaped);
 // A shallow lower belly meets the hip along two soft oblique planes.
 const belly=.030*gauss(x,0,.39)*gauss(y,3.86,.33)+.012*gauss(x,0,.30)*gauss(y,3.54,.25);
 const iliac=.023*gauss(ax,.55,.155)*gauss(y,4.00,.25);

 return new THREE.Vector3(x,y,mid+depth*(front-backArc)
  +shaped*((groove+sacrum-cheek)*back+(belly+iliac)*front));
}
// Exterior thigh charts turn into the left and right halves of the pelvis.
// The interior sector of each tube ends at the seam of the common saddle.
const mergedPelvis=3.68;
const legColumns=128,legRows=140;
const saddleStartRow=Math.round(3.18/torsoHeight*legRows),saddleEndRow=Math.ceil(3.42/torsoHeight*legRows);
const weldedHeight=saddleEndRow*torsoHeight/legRows;
function halfPelvis(y,side,s,c){
 const section=torsoSection(y),theta=Math.atan2(c,side*s);
 if(Math.abs(theta)<=.75*Math.PI+1e-8){
  const phi=theta*2/3;return pelvicSurface(y,side*Math.cos(phi),Math.sin(phi),section);
 }
 const z=pelvicSurface(y,0,-1,section).z;
 const anterior=pelvicSurface(y,0,1,section).z;
 return new THREE.Vector3(0,y,z+(anterior-z)*clamp(.5+c/Math.SQRT2,0,1));
}
const gauss=(x,c,w)=>Math.exp(-Math.pow((x-c)/w,2));
// Increase the length of the tibial and femoral sections separately. The offset tapers to zero before the sewn pelvic join.
function stanceHeight(y,side){
 const d=Math.max(0,2.92-y),taper=d<.20?d*d/.40:d-.10;
 const length=-.183*taper-.070*(1-smooth(1.32,2.78,y));
 return length-.14*smooth(.12,1.56,y)*(1-smooth(1.67,3.24,y));
}
const heightInverse=[-1,1].map(side=>{
 const y0=stanceHeight(0,side),rows=new Float32Array(513);let low=0;
 for(let i=0;i<rows.length;i++){
  const y=y0+(torsoHeight-y0)*i/512;let high=torsoHeight;
  for(let j=0;j<20;j++){const m=(low+high)*.5;if(m+stanceHeight(m,side)<y)low=m;else high=m;}
  rows[i]=(low+high)*.5;
 }return {y0,rows};
});
function restHeight(y,side){
 const {y0,rows}=heightInverse[side<0?0:1],t=clamp((y-y0)*512/(torsoHeight-y0),0,511.99999),j=Math.floor(t);
 return rows[j]+(rows[j+1]-rows[j])*(t-j);
}

// Rest-space inguinal crease. Follow the curved junction from the inner
// thigh toward the iliac crest and die away before the lateral silhouette.
function inguinalRecess(x,y){
 const ax=Math.abs(x),height=3.14+1.34*ax-.52*ax*ax;
 const reach=smooth(.042,.17,ax)*(1-smooth(.53,.76,ax));
 const width=.080+.044*ax;
 return .048*reach*gauss(y,height,width)*(1-smooth(3.83,3.916,y));
}
// Inner-thigh sections from the front and rear views. The adductors
// come closest below the gusset. Behind it the seat wraps further inward.
const thighArch=[
 [2.48,.082,.177,.175],[2.70,.057,.153,.146],[2.87,.045,.137,.122],
 [2.99,.044,.124,.096],[3.09,.048,.111,.068],[3.145,.054,.103,.049],
 [3.185,.055,.091,.037],[3.23,.045,.078,.033],[3.27,.031,.066,.027],
 [3.32,.016,.049,.020],[3.37,.005,.029,.013],[3.42,0,0,0]
];
const archSlopes=curveSlopes(thighArch);
function adductorWidth(y,medial,c){
 const gap=sampleCurve(thighArch,archSlopes,y,1);
 const rail=sampleCurve(thighArch,archSlopes,y,c>=0?2:3);
 const q=(1-medial)/(1-Math.SQRT1_2);
 return gap+(rail-gap)*q+.075*Math.max(0,q-1)**2;
}
function legCenter(y,side){
 const support=.407+.063*(1-smooth(.32,1.64,y))-.044*gauss(y,1.63,.56)+.022*smooth(2.10,3.23,y);
 return {x:side*support,z:.5*(sampleProfile(y,2)+sampleProfile(y,4))};
}
function halfDepth(y){return .5*(sampleProfile(y,2)-sampleProfile(y,4))*(1-.048*calfWeight(y));}
function thighSurface(u,v,side){
 const y=v*torsoHeight,a=(u-.5)*TAU,s=Math.sin(a),c=Math.cos(a),medial=-s*side;
 const rx=sampleProfile(y,1),rz=halfDepth(y),center=legCenter(y,side);
 // Shape the surfaces beside the patella, preserving the measured centre silhouette.
 const anterior=Math.max(0,c),posterior=Math.max(0,-c);
 const joint=kneeLandmark;
 // A broad superior face narrows to the inferior pole. Hollowing its flanks
 // defines the bone in three-quarter view with only a small silhouette change.
 const height=(y-joint)/.147;
 const halfFace=.32+.18*clamp((height+1)*.5,0,1);
 const capRadius=Math.hypot((medial-.055)/halfFace,height+.074*medial);
 const facet=.023*Math.exp(-Math.pow(capRadius,2.65));
 const recess=.023*gauss(y,joint-.10,.10)*gauss(medial,-.50,.25)
             +.015*gauss(y,joint-.05,.12)*gauss(medial,.56,.22)
             +.007*gauss(y,joint-.15,.065)*gauss(medial,.12,.36);
 const quad=.032*gauss(y,joint+.24,.18)*gauss(medial,.58,.34);
 const tibialRidge=.008*gauss(y,joint-.245,.145)*gauss(medial,.065,.24);
 const thighPlane=.014*gauss(y,2.39,.39)*gauss(medial,-.25,.44);
 const tendon=.010*gauss(y,1.44,.17)*s*s;
 const calfHeads=.026*gauss(y,.97,.24)*gauss(medial,.44,.27)+.016*gauss(y,1.05,.23)*gauss(medial,-.40,.27);
 const hamstrings=.016*gauss(y,joint+.10,.25)*(gauss(medial,-.58,.21)+.78*gauss(medial,.58,.19));
 const popliteal=.020*gauss(y,joint-.025+.024*medial,.15)*gauss(medial,.03,.58);
 const calf=.022*gauss(y,.87,.30)*Math.max(0,medial)+.014*gauss(y,1.07,.24)*Math.max(0,-medial);
 const condyle=(.010+.005*medial)*gauss(y,joint+.02,.13)*medial*medial;
 const point=new THREE.Vector3(center.x+(rx+calf+condyle)*s,y+stanceHeight(y,side),
  center.z+rz*c+(facet+quad+tibialRidge+thighPlane-recess-tendon)*anterior+(popliteal-hamstrings-calfHeads)*posterior);
 if(y>2.86){
  const upper=halfPelvis(y,side,s,c);
  const blend=smooth(2.86,mergedPelvis,y);
  // The medial wall first joins at the saddle between the thighs. The
  // anterior and posterior ends of that join rise into the pelvis.
  const saddle=3.255+.016*Math.min(1,Math.abs(c)/Math.SQRT1_2)-(.036+.033*posterior)*smooth(.50,.71,medial)*smooth(.12,.65,Math.abs(c));
  const medialJoin=smooth(saddle-.139,saddle,y)*smooth(.51,.705,medial);
  point.y+=(y-point.y)*medialJoin;
  point.x+=(upper.x-point.x)*blend;
  const toSeat=smooth(2.87,3.44,y),toBelly=smooth(2.86,3.57,y);
  const depthBlend=THREE.MathUtils.lerp(toBelly,toSeat,posterior);
  point.z+=(upper.z-point.z)*(depthBlend+(1-depthBlend)*medialJoin);
  // The underside turns forward into the back of the thigh, rounding off
  // laterally before the gluteal fold reaches the silhouette.
  point.z-=.023*gauss(y,3.16,.161)*posterior;
  // The upper quadriceps forms a single broad plane beneath the inguinal line.
  const upperVolume=smooth(2.74,3.14,y)*(1-smooth(3.31,3.67,y));
  point.z+=.009*upperVolume*gauss(medial,.10,.82)*anterior;
  if(y<3.918){
   const front=smooth(.015,.24,point.z);
   const apron=.018*gauss(point.x,0,.29)*gauss(y,3.64,.21);
   const underturn=.029*gauss(point.x,0,.23)*gauss(y,3.255,.119);
   point.z+=front*(.62*apron-underturn)*(1-smooth(3.81,3.916,y));
  }
 }
 if(medial>.42&&y>2.48&&y<mergedPelvis){
  const influence=smooth(2.48,2.71,y)*smooth(.42,Math.SQRT1_2-1e-8,medial);
  const inner=side*adductorWidth(y,medial,c);
  const upperX=halfPelvis(y,side,s,c).x;
  const target=THREE.MathUtils.lerp(inner,upperX,smooth(3.27,weldedHeight,y));
  point.x+=influence*(target-point.x);
 }

 if(y>2.96&&y<3.62){
  // Recess the junction behind the adductors in front and the rounded seat
  // in back. The outer hip and the sagittal side silhouette stay on their rails.
  const turn=smooth(2.96,3.13,y)*(1-smooth(3.15,3.61,y));
  const inner=gauss(point.x,0,.19);
  point.z-=(point.z+.034)*turn*inner*.33;
 }

 return point;
}
const saddleAngle=.75*Math.PI;
// The leg opening is a single periodic spline. Sharing the endpoint slopes
// lets the lower front roll under and up the back without a crease at either join.
const legOpening=[
 [-180,3.154],[-163,3.158],[-151,3.168],[-142,3.186],[-135,3.211],
 [-132.5,3.244],[-132.36,3.32],[-131.75,3.428],[-131.3,3.485],[-130.25,3.532],[-128.7,3.57],
 [-125.3,3.64],[-120.5,3.70],[-114.5,3.75],[-103.8,3.80],[-90,3.84],[-76.6,3.86],
 [-48,3.881],[-22,3.887],[0,3.879],[24,3.862],[42.5,3.838],[53.6,3.80],
 [70.1,3.75],[83,3.70],[93.8,3.64],[105.3,3.55],[115,3.44],[120.2,3.345],
 [123.9,3.29],[128,3.245],[135,3.211],[143,3.178],[154,3.162],[168,3.155],[180,3.154]
];
const openingSlopes=curveSlopes(legOpening);
openingSlopes[0][1]=openingSlopes.at(-1)[1]=0;
function cutHeight(theta){
 return sampleCurve(legOpening,openingSlopes,THREE.MathUtils.radToDeg(Math.atan2(Math.sin(theta),Math.cos(theta))),1);
}
function saddleFloor(f){return cutHeight(saddleAngle+(TAU-2*saddleAngle)*f);}
// One grid course follows the actual U-shaped join. This allows the
// invisible medial faces above it to be removed with an exact shared edge.
const saddleCourse=saddleStartRow*torsoHeight/legRows;
function courseOffset(theta){
 const angle=Math.abs(theta),end=Math.sign(theta)*saddleAngle;
 return smooth(saddleAngle-.30,saddleAngle,angle)*(cutHeight(angle<saddleAngle?end:theta)-saddleCourse);
}
function courseHeight(h,offset){
 return h+offset*(1-smooth(0,.19,Math.abs(h-saddleCourse)));
}
function courseAtHeight(y,offset){
 if(!offset||Math.abs(y-saddleCourse)>=.19)return y/torsoHeight;
 let h=y;
 for(let i=0;i<5;i++)h+=y-courseHeight(h,offset);
 return h/torsoHeight;
}
function legAzimuth(u,side){
 const a=(u-.5)*TAU;return Math.atan2(Math.cos(a),side*Math.sin(a));
}

// Fair the junction in sagittal sections. A ray from inside the pelvis
// meets the old construction rail once; its offset to an elliptic arc
// gives a shared displacement for the skin, hosiery and sewing surface.
// Carry it into neighbouring vertices so the flanks keep their volume.
const archCenterY=3.55,archCenterZ=-.035,archSamples=256;
const archOffsets=(()=>{
 const contour=[];
 function record(theta,y){
  const u=.5+Math.atan2(Math.cos(theta),Math.sin(theta))/TAU;
  const p=thighSurface(u,y/torsoHeight,1),z=p.z-archCenterZ,h=archCenterY-p.y;
  contour.push([Math.atan2(z,h),Math.hypot(z,h)]);
 }
 for(let i=0;i<=80;i++)record(-saddleAngle,THREE.MathUtils.lerp(3.63,saddleFloor(1),i/80));
 for(let i=1;i<=160;i++){const f=1-i/160;record(saddleAngle+(TAU-2*saddleAngle)*f,saddleFloor(f));}
 for(let i=1;i<=80;i++)record(saddleAngle,THREE.MathUtils.lerp(saddleFloor(0),3.63,i/80));
 const offsets=new Float64Array(archSamples+1);
 let k=0;
 for(let i=0;i<=archSamples;i++){
  const a=Math.PI*(i/archSamples-.5);
  while(k<contour.length-2&&a>contour[k+1][0])k++;
  const l=contour[k],r=contour[k+1];
  const old=THREE.MathUtils.lerp(l[1],r[1],clamp((a-l[0])/(r[0]-l[0]),0,1));
  const depth=a>=0?.454:.496;
  const radius=1/Math.hypot(Math.cos(a)/.396,Math.sin(a)/depth);
  offsets[i]=radius-old;
 }
 return offsets;
})();
// Posterior cross-sections registered to the waist, widest hip and thigh
// root in the reference. The first two depths describe the lateral seat
// and how far it turns in at the centre. All values are in model space.
const seatSections=[
 [2.94,.441,.214,.159],[3.00,.456,.236,.156],[3.065,.508,.267,.151],[3.16,.568,.279,.146],
 [3.28,.620,.242,.136],[3.40,.650,.202,.123],[3.47,.654,.180,.119],
 [3.56,.644,.152,.122],[3.68,.605,.112,.133],[3.81,.536,.078,.148],
 [3.92,.476,.052,.159]
];
const seatSlopes=curveSlopes(seatSections);
// Neutral upper-thigh sections sampled from the adult MakeHuman CC0 surface, registered
// at the knee and crotch and fitted to this figure's width, depth and enclosed area.
// Coordinates run around the right thigh (x,z) in 1/10000 model units.
const thighStations=new Int16Array([
 3855,-2441,3499,-2401,3150,-2325,2808,-2215,2476,-2065,2162,-1868,1875,-1622,1625,-1332,1419,-1002,1263,-641,1163,-260,1117,130,1119,521,1162,904,1240,1279,1352,1643,1504,1990,1695,2315,1925,2609,2190,2869,2484,3091,2804,3268,3143,3396,3496,3470,3855,3488,4211,3451,4558,3361,4888,3223,5196,3037,5476,2808,5721,2542,5931,2245,6105,1928,6250,1595,6370,1250,6471,894,6548,521,6588,131,6571,-267,6483,-658,6323,-1022,6103,-1347,5842,-1631,5555,-1879,5248,-2091,4919,-2262,4572,-2379,4214,-2438,
 3889,-2490,3523,-2451,3164,-2372,2812,-2256,2474,-2096,2156,-1888,1868,-1632,1617,-1333,1407,-999,1244,-635,1133,-250,1077,147,1074,547,1119,940,1202,1323,1321,1693,1477,2048,1671,2381,1906,2685,2176,2953,2479,3179,2809,3359,3158,3488,3520,3564,3889,3585,4256,3552,4614,3466,4957,3326,5275,3135,5561,2896,5810,2618,6022,2311,6199,1985,6348,1645,6474,1293,6579,928,6659,547,6699,148,6682,-260,6592,-661,6428,-1034,6201,-1367,5931,-1655,5633,-1905,5316,-2119,4979,-2292,4625,-2416,4258,-2481,
 3924,-2542,3547,-2504,3177,-2423,2816,-2301,2470,-2134,2147,-1918,1854,-1653,1598,-1347,1384,-1006,1214,-636,1095,-245,1034,160,1029,569,1075,972,1162,1363,1286,1742,1445,2105,1643,2448,1881,2762,2159,3038,2471,3270,2811,3452,3172,3581,3545,3657,3924,3679,4301,3649,4671,3564,5024,3422,5351,3223,5642,2973,5894,2685,6108,2369,6290,2036,6445,1690,6578,1333,6689,960,6772,569,6814,160,6796,-258,6705,-668,6537,-1051,6304,-1392,6024,-1686,5716,-1939,5388,-2154,5042,-2331,4679,-2459,4303,-2530,
 3957,-2605,3570,-2567,3189,-2483,2819,-2356,2464,-2183,2132,-1961,1832,-1691,1570,-1378,1348,-1030,1172,-652,1050,-252,986,162,982,580,1030,992,1122,1392,1250,1778,1413,2150,1614,2502,1856,2825,2140,3111,2461,3349,2812,3534,3184,3664,3568,3739,3957,3762,4346,3732,4726,3645,5089,3498,5422,3291,5719,3033,5975,2736,6193,2413,6381,2075,6544,1725,6684,1361,6800,980,6886,580,6929,162,6912,-266,6819,-687,6649,-1080,6409,-1430,6121,-1731,5802,-1988,5463,-2206,5107,-2385,4734,-2515,4348,-2590,
 3989,-2680,3591,-2642,3199,-2557,2818,-2427,2453,-2251,2110,-2025,1800,-1749,1529,-1429,1300,-1073,1120,-686,995,-275,932,149,930,577,984,998,1082,1405,1215,1799,1382,2177,1586,2537,1832,2870,2122,3164,2451,3409,2811,3600,3194,3733,3589,3810,3989,3833,4389,3801,4779,3710,5150,3556,5491,3341,5793,3075,6054,2771,6278,2444,6473,2101,6643,1745,6791,1375,6913,986,7002,577,7046,150,7029,-288,6936,-720,6763,-1125,6519,-1485,6222,-1795,5891,-2057,5540,-2277,5172,-2457,4788,-2589,4391,-2664,
 4020,-2769,3610,-2731,3206,-2646,2813,-2516,2434,-2339,2079,-2110,1757,-1828,1476,-1499,1242,-1131,1059,-732,935,-309,873,127,876,565,936,994,1040,1409,1180,1809,1352,2194,1561,2560,1811,2901,2105,3203,2441,3457,2810,3655,3202,3794,3608,3875,4020,3898,4431,3864,4831,3768,5212,3607,5560,3385,5867,3111,6134,2801,6365,2468,6567,2120,6746,1759,6900,1381,7027,984,7119,565,7165,127,7149,-321,7057,-765,6883,-1183,6634,-1556,6327,-1875,5985,-2143,5620,-2365,5238,-2545,4841,-2677,4433,-2752,
 4050,-2868,3628,-2832,3212,-2749,2805,-2620,2411,-2443,2041,-2211,1706,-1923,1416,-1584,1176,-1203,992,-789,869,-353,812,95,821,544,887,982,998,1404,1145,1810,1323,2201,1537,2573,1792,2920,2091,3230,2433,3492,2809,3697,3210,3843,3626,3929,4050,3956,4472,3921,4884,3820,5274,3653,5629,3423,5944,3142,6217,2825,6454,2486,6664,2132,6850,1764,7011,1379,7142,972,7237,544,7285,96,7270,-364,7180,-821,7005,-1252,6751,-1637,6435,-1967,6080,-2240,5700,-2465,5305,-2644,4895,-2775,4475,-2851,
 4080,-2977,3646,-2943,3217,-2862,2795,-2737,2386,-2560,2001,-2325,1653,-2030,1352,-1680,1106,-1286,920,-859,799,-408,748,53,765,513,840,960,959,1389,1111,1801,1295,2198,1514,2576,1774,2929,2079,3246,2426,3514,2809,3727,3219,3881,3645,3973,4080,4004,4514,3969,4937,3866,5337,3693,5701,3455,6022,3166,6301,2841,6545,2495,6762,2135,6954,1761,7121,1367,7257,951,7354,513,7403,54,7391,-417,7302,-886,7126,-1330,6867,-1728,6542,-2067,6174,-2348,5781,-2576,5372,-2756,4949,-2886,4516,-2960,
 4109,-3094,3664,-3061,3222,-2983,2787,-2859,2365,-2682,1966,-2443,1605,-2142,1293,-1783,1040,-1377,851,-936,733,-471,689,3,714,474,797,929,923,1365,1083,1783,1272,2184,1496,2567,1761,2926,2070,3248,2423,3524,2812,3744,3229,3905,3664,4004,4109,4041,4555,4009,4990,3906,5400,3728,5773,3483,6101,3184,6386,2851,6637,2499,6860,2132,7059,1749,7231,1347,7370,922,7469,474,7520,5,7509,-478,7420,-958,7243,-1415,6980,-1827,6649,-2178,6271,-2468,5864,-2700,5440,-2880,5002,-3007,4557,-3078,
 4146,-3220,3690,-3189,3237,-3113,2791,-2989,2357,-2809,1946,-2567,1573,-2261,1249,-1895,988,-1478,798,-1023,685,-544,649,-57,682,424,771,887,903,1330,1067,1754,1262,2161,1491,2549,1760,2912,2074,3241,2431,3523,2825,3750,3249,3917,3691,4023,4146,4067,4602,4041,5049,3939,5469,3758,5851,3505,6186,3197,6477,2856,6734,2496,6964,2121,7168,1730,7342,1317,7483,882,7582,424,7634,-55,7623,-548,7534,-1041,7357,-1511,7093,-1936,6758,-2302,6372,-2603,5952,-2841,5513,-3019,5061,-3140,4604,-3206,
 4186,-3370,3721,-3339,3259,-3264,2802,-3138,2357,-2956,1935,-2712,1548,-2402,1212,-2029,943,-1600,752,-1129,645,-634,617,-132,656,360,749,833,884,1286,1053,1718,1254,2132,1488,2526,1762,2897,2080,3233,2442,3521,2843,3753,3273,3925,3724,4037,4186,4088,4653,4070,5110,3971,5542,3786,5932,3525,6274,3208,6573,2858,6837,2489,7073,2104,7280,1701,7456,1277,7596,829,7696,360,7748,-131,7737,-636,7648,-1142,7472,-1626,7208,-2068,6871,-2450,6476,-2764,6044,-3008,5588,-3184,5122,-3298,4654,-3357,
 4227,-3534,3752,-3502,3281,-3426,2815,-3299,2359,-3116,1923,-2871,1521,-2559,1172,-2178,896,-1735,708,-1246,608,-733,587,-216,630,288,724,773,860,1237,1033,1680,1239,2103,1480,2505,1760,2884,2084,3226,2453,3520,2862,3755,3299,3929,3756,4047,4227,4105,4703,4093,5171,3996,5612,3808,6011,3540,6362,3215,6669,2858,6941,2480,7183,2084,7393,1668,7568,1230,7707,770,7807,288,7860,-216,7850,-734,7762,-1253,7586,-1753,7322,-2212,6982,-2611,6580,-2939,6134,-3189,5664,-3363,5184,-3471,4704,-3524,
 4261,-3701,3777,-3667,3296,-3589,2821,-3461,2354,-3276,1905,-3031,1488,-2718,1125,-2331,842,-1874,655,-1367,563,-836,549,-306,594,210,687,707,821,1183,995,1638,1207,2071,1454,2483,1741,2870,2073,3219,2452,3517,2870,3754,3316,3931,3781,4053,4261,4117,4747,4110,5226,4013,5677,3820,6084,3544,6443,3212,6759,2848,7042,2463,7291,2057,7504,1628,7679,1177,7817,704,7916,210,7969,-306,7958,-836,7868,-1368,7690,-1881,7425,-2354,7082,-2769,6673,-3110,6217,-3368,5733,-3543,5239,-3646,4747,-3695,
 4288,-3860,3795,-3823,3305,-3741,2821,-3608,2345,-3422,1883,-3179,1449,-2866,1072,-2474,781,-2006,596,-1483,510,-936,502,-393,550,133,640,641,772,1129,946,1596,1161,2041,1414,2464,1708,2860,2049,3216,2439,3518,2868,3755,3324,3933,3799,4057,4288,4124,4784,4119,5273,4020,5733,3822,6149,3541,6517,3204,6844,2835,7136,2444,7393,2028,7610,1588,7786,1124,7924,639,8023,133,8073,-393,8058,-934,7963,-1475,7781,-1998,7513,-2483,7168,-2911,6754,-3264,6289,-3530,5793,-3708,5287,-3810,4785,-3856,
 4318,-4006,3817,-3964,3320,-3875,2829,-3738,2344,-3553,1869,-3313,1421,-3001,1032,-2603,737,-2124,552,-1587,470,-1028,465,-475,511,61,598,579,726,1079,898,1559,1113,2017,1369,2453,1670,2860,2021,3225,2423,3531,2865,3770,3333,3945,3819,4065,4318,4128,4823,4119,5321,4018,5790,3819,6216,3536,6594,3196,6930,2823,7231,2424,7494,2000,7716,1549,7896,1075,8035,579,8131,61,8174,-475,8150,-1024,8049,-1572,7863,-2102,7595,-2597,7248,-3036,6830,-3399,6357,-3672,5852,-3853,5337,-3958,4824,-4004,
 4361,-4159,3852,-4116,3347,-4027,2847,-3890,2353,-3702,1870,-3455,1418,-3132,1027,-2723,729,-2232,542,-1684,457,-1114,449,-550,492,-2,574,529,697,1043,864,1539,1075,2016,1333,2470,1640,2893,2001,3270,2415,3584,2871,3825,3354,3995,3853,4105,4361,4156,4873,4138,5378,4034,5855,3836,6291,3553,6678,3210,7023,2829,7330,2421,7600,1987,7831,1527,8016,1040,8155,530,8245,-2,8277,-550,8244,-1109,8137,-1665,7950,-2206,7681,-2712,7332,-3162,6909,-3534,6430,-3814,5918,-4001,5396,-4110,4875,-4158,
 4411,-4322,3892,-4297,3373,-4222,2859,-4087,2356,-3887,1873,-3619,1425,-3275,1037,-2850,738,-2349,546,-1793,455,-1215,443,-640,484,-81,564,461,680,988,838,1502,1041,2000,1294,2478,1602,2924,1972,3319,2401,3643,2877,3880,3379,4036,3893,4125,4411,4160,4929,4134,5441,4032,5929,3841,6377,3563,6777,3219,7132,2831,7448,2412,7725,1966,7959,1492,8144,989,8276,463,8355,-81,8379,-640,8341,-1207,8231,-1774,8042,-2324,7769,-2838,7415,-3295,6985,-3670,6500,-3952,5982,-4139,5455,-4250,4931,-4307,
 4458,-4450,3929,-4460,3395,-4408,2867,-4276,2356,-4060,1874,-3768,1429,-3405,1041,-2968,739,-2459,544,-1896,452,-1309,440,-725,480,-158,556,393,665,932,815,1460,1010,1977,1256,2477,1561,2948,1935,3367,2380,3701,2877,3933,3402,4067,3931,4129,4458,4144,4982,4115,5503,4023,6005,3849,6473,3585,6894,3247,7267,2855,7594,2423,7873,1956,8098,1459,8266,936,8382,396,8451,-158,8470,-724,8429,-1298,8314,-1870,8116,-2422,7834,-2935,7469,-3386,7032,-3754,6541,-4027,6023,-4209,5499,-4325,4979,-4401,
 4502,-4624,3968,-4670,3424,-4636,2887,-4503,2374,-4271,1893,-3962,1448,-3587,1055,-3144,743,-2629,541,-2056,452,-1454,451,-856,500,-278,579,282,686,830,832,1369,1026,1897,1273,2407,1579,2890,1952,3322,2397,3672,2899,3915,3431,4051,3969,4106,4502,4109,5030,4072,5555,3981,6065,3813,6545,3558,6980,3222,7364,2824,7697,2380,7977,1897,8199,1382,8363,843,8474,289,8535,-278,8542,-854,8479,-1433,8336,-1999,8109,-2535,7804,-3024,7431,-3452,7000,-3807,6527,-4079,6030,-4276,5526,-4419,5019,-4533,
 4548,-5104,4013,-5177,3464,-5157,2921,-5023,2403,-4783,1916,-4457,1465,-4063,1063,-3598,745,-3055,547,-2443,479,-1798,514,-1163,603,-559,707,15,816,577,946,1136,1120,1690,1355,2225,1657,2726,2027,3174,2462,3546,2953,3818,3477,3984,4013,4057,4548,4065,5079,4022,5606,3926,6122,3758,6611,3501,7056,3154,7446,2733,7780,2258,8058,1743,8282,1198,8449,628,8557,40,8603,-559,8580,-1163,8482,-1757,8305,-2327,8052,-2858,7733,-3336,7361,-3755,6946,-4110,6499,-4398,6031,-4627,5552,-4815,5060,-4975,
 4591,-5511,4055,-5594,3503,-5583,2953,-5457,2425,-5218,1928,-4884,1469,-4472,1065,-3979,750,-3401,560,-2753,506,-2072,560,-1405,671,-776,791,-184,905,393,1027,971,1188,1550,1410,2113,1706,2639,2074,3107,2509,3493,2997,3778,3520,3956,4055,4039,4591,4051,5124,4012,5654,3920,6177,3755,6675,3497,7129,3140,7525,2697,7859,2192,8134,1645,8354,1069,8516,469,8616,-149,8651,-776,8616,-1404,8506,-2018,8322,-2606,8068,-3153,7751,-3647,7382,-4080,6970,-4447,6528,-4748,6066,-4992,5591,-5195,5102,-5369,
 4525,-5795,3977,-5874,3416,-5847,2863,-5695,2337,-5431,1845,-5079,1387,-4657,976,-4163,646,-3588,436,-2939,362,-2252,402,-1570,510,-925,638,-317,767,272,909,856,1088,1435,1323,1996,1624,2524,1991,3001,2422,3406,2908,3716,3433,3920,3977,4022,4525,4041,5069,3995,5608,3883,6133,3693,6629,3410,7079,3034,7474,2583,7814,2076,8103,1532,8342,955,8525,350,8641,-281,8682,-925,8641,-1569,8515,-2197,8310,-2790,8036,-3336,7705,-3827,7330,-4261,6919,-4636,6480,-4954,6021,-5221,5544,-5449,5047,-5644,
 4512,-5995,3960,-6079,3393,-6061,2831,-5920,2292,-5662,1787,-5310,1319,-4879,904,-4368,576,-3771,374,-3100,311,-2393,361,-1696,472,-1039,598,-419,721,183,854,783,1025,1382,1257,1964,1561,2510,1936,2998,2379,3405,2876,3710,3411,3904,3961,3998,4512,4014,5061,3971,5605,3867,6140,3686,6648,3409,7110,3032,7513,2570,7857,2047,8143,1482,8375,885,8549,261,8658,-383,8696,-1039,8657,-1695,8539,-2337,8343,-2947,8075,-3513,7746,-4023,7366,-4471,6947,-4855,6497,-5173,6026,-5435,5541,-5655,5038,-5844,
 4466,-6156,3909,-6246,3333,-6242,2758,-6116,2203,-5869,1681,-5519,1200,-5081,779,-4553,454,-3933,263,-3239,214,-2512,275,-1802,392,-1136,515,-508,628,106,750,723,911,1343,1140,1947,1447,2510,1834,3007,2291,3414,2804,3710,3351,3890,3909,3972,4466,3983,5020,3944,5573,3852,6119,3685,6643,3418,7121,3043,7536,2572,7884,2032,8167,1445,8390,827,8552,186,8651,-470,8686,-1136,8651,-1801,8542,-2455,8357,-3083,8098,-3668,7770,-4198,7385,-4662,6954,-5052,6489,-5368,6004,-5621,5507,-5829,4997,-6008
]);
function cubicSection(a,b,c,d,t){
 return b+.5*t*(c-a+t*(2*a-5*b+4*c-d+t*(3*(b-c)+d-a)));
}
function fitUpperThigh(point,u,y,side){
 if(y<=2.12||y>=3.28)return;
 const h=(y-2.10)/.052,row=Math.floor(h),t=h-row;
 const turn=(side<0?1-u:u)*48,column=Math.floor(turn),s=turn-column;
 function around(j,k){
  const at=offset=>thighStations[(clamp(j,0,23)*48+(column+offset+48)%48)*2+k];
  return cubicSection(at(-1),at(0),at(1),at(2),s);
 }
 const w=smooth(2.12,2.46,y)*(1-smooth(3.055,3.28,y));
 const at=k=>.0001*cubicSection(around(row-1,k),around(row,k),around(row+1,k),around(row+2,k),t);
 point.x+=w*(side*at(0)-point.x);point.z+=w*(at(1)-point.z);
}

function legPoint(u,v,side,gap=0){
 const point=thighSurface(u,v,side),y=v*torsoHeight;
 if(Math.abs(point.x)<.33&&y>2.96&&y<archCenterY){
  const h=archCenterY-point.y,z=point.z-archCenterZ,r=Math.hypot(h,z);
  const coord=clamp((Math.atan2(z,h)/Math.PI+.5)*archSamples,0,archSamples-.00001);
  const i=Math.floor(coord),offset=THREE.MathUtils.lerp(archOffsets[i],archOffsets[i+1],coord-i);
  const influence=(1-smooth(.085,.33,Math.abs(point.x)))*smooth(2.96,3.12,y)*(1-smooth(3.43,archCenterY,y));
  point.y-=offset*influence*h/r;point.z+=offset*influence*z/r;
 }
 if(y>2.94&&y<torsoHeight){
  const cosine=Math.cos((u-.5)*TAU),ax=Math.abs(point.x),h=point.y;
  // Fair the anterior junction between the gently convex lower abdomen
  // and the adductor belly before cutting the shallow oblique crease.
  const front=smooth(.20,.68,cosine)*smooth(.043,.12,ax)*(1-smooth(.34,.55,ax))
   *smooth(3.04,3.18,h)*(1-smooth(3.38,3.60,h));
  if(front>0){
   const center=legCenter(y,side),dx=(point.x-center.x)/sampleProfile(y,1),dh=(h-archCenterY)/.396;
   const thigh=center.z+halfDepth(y)*Math.sqrt(Math.max(0,1-dx*dx));
   const belly=archCenterZ+.454*Math.sqrt(Math.max(0,1-dh*dh))-.13*ax*ax;
   const overlap=Math.max(0,.072-Math.abs(thigh-belly));
   const skin=Math.max(thigh,belly)+overlap*overlap/(4*.072);
   point.z+=.82*front*(skin-point.z);
  }
  point.z-=smooth(.045,.27,point.z)*inguinalRecess(point.x,h);
  // The rounded medial saddle already describes the turn underneath.
  // Introduce the posterior volume towards its flanks and above that turn.
  const underSeam=(1-smooth(.060,.205,ax))*(1-smooth(3.28,3.50,h));
  const rear=(1-underSeam)*smooth(.23,.68,-cosine)*smooth(2.99,3.19,h)
   *(1-smooth(3.79,torsoHeight,h))*(1-smooth(.47,.69,ax));
  if(rear>0){
   const sectionY=h-(glutealFold(ax)-3.008)*(1-smooth(3.18,3.49,h));
   const peak=sampleCurve(seatSections,seatSlopes,sectionY,1),inset=sampleCurve(seatSections,seatSlopes,sectionY,2);
   const breadth=sampleCurve(seatSections,seatSlopes,sectionY,3);
   const medial=.60*Math.exp(-Math.pow(ax/(.64*breadth),1.55))+.40*Math.max(0,1-ax/.33)**2;
   const target=-peak+inset*medial+.91*Math.max(0,ax-.30)**2;
   point.z+=rear*(target-point.z);
  }
 }
 if(y>2.84&&y<3.42&&point.z<-.12){
  // The lower border of each rounded seat is lowest over the upper
  // hamstring. It rises towards the inner crease and fades at the outer hip.
  const ax=Math.abs(point.x),foldY=glutealFold(ax);
  const span=smooth(.004,.08,ax)*(1-smooth(.44,.72,ax));
  const back=smooth(.18,.76,-Math.cos((u-.5)*TAU));
  const turn=.016*gauss(point.y,foldY-.007,.050)-.009*gauss(point.y,foldY+.095,.112);
  point.z+=span*back*turn*smooth(2.84,2.96,y)*(1-smooth(3.23,3.42,y));
 }
 fitUpperThigh(point,u,y,side);
 if(gap){
  const center=legCenter(y,side),medial=-Math.sin((u-.5)*TAU)*side;
  const sewn=Math.max(smooth(3.18,mergedPelvis,y),smooth(3.03,3.31,y)*smooth(.70,.96,medial));
  const dx=point.x-center.x*(1-sewn),dz=point.z-center.z,r=Math.hypot(dx,dz)||1;
  point.x+=gap*dx/r;point.z+=gap*dz/r;
 }
 return posePoint(point,side);
}
// Collisions are queried at a world-height slice; the curved sewn courses
// cross that plane at slightly different parameter heights on each flank.
function legSectionPoint(u,y,side,gap=0){
 let h=restHeight(y,side),p=legPoint(u,h/torsoHeight,side,gap);
 for(let i=0;i<6&&Math.abs(y-p.y)>.0001;i++){
  const next=clamp(h+y-p.y,0,torsoHeight);
  if(next===h)break;
  h=next;p=legPoint(u,h/torsoHeight,side,gap);
 }
 return p;
}
function closeNormalSeam(geometry,columns,rows){
 const normals=geometry.attributes.normal;
 if(geometry.userData.ankleNormals)normals.array.set(geometry.userData.ankleNormals);
 for(let j=0;j<=rows;j++){
  const i=j*(columns+1),k=i+columns;
  const x=normals.getX(i)+normals.getX(k),y=normals.getY(i)+normals.getY(k),z=normals.getZ(i)+normals.getZ(k);
  const inv=1/Math.max(1e-8,Math.hypot(x,y,z));
  normals.setXYZ(i,x*inv,y*inv,z*inv);normals.setXYZ(k,x*inv,y*inv,z*inv);
 }
 if(geometry.userData.legSide){
  const cols=geometry.userData.legSide>0?[columns/8,3*columns/8]:[5*columns/8,7*columns/8];
  for(let j=saddleEndRow;j<=rows;j++)for(const col of cols){
   const i=j*(columns+1)+col,y=normals.getY(i),z=normals.getZ(i),n=Math.hypot(y,z)||1;
   normals.setXYZ(i,0,y/n,z/n);
  }
 }
 normals.needsUpdate=true;
}
function grid(U,V,point,side=0){
 const positions=[],uv=[],indices=[];
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
  const p=point(i/U,j/V);positions.push(p.x,p.y,p.z);uv.push(i/U,j/V);
 }
 for(let j=0;j<V;j++)for(let i=0;i<U;i++){
  const a=j*(U+1)+i,b=a+U+1;
  if(side&&j>=saddleStartRow&&side*Math.sin(((i+.5)/U-.5)*TAU)<-Math.SQRT1_2)continue;
  indices.push(a,a+1,b+1,a,b+1,b);
 }
 const geometry=new THREE.BufferGeometry();
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
 geometry.userData.legSide=side;geometry.setIndex(indices);geometry.computeVertexNormals();closeNormalSeam(geometry,U,V);geometry.computeBoundingSphere();return geometry;
}
function briefWaist(theta){
 const f=Math.sin(clamp(theta,-.75*Math.PI,.75*Math.PI)*2/3);
 const front=Math.max(f,0),back=Math.max(-f,0);
 return 3.914-.302*front*front-.092*back**3+.015*(4*back*back*(1-back*back));
}
const tightsTop=skirtFrontWaist-.023;
function riseHeight(h){return h+(tightsTop-torsoHeight)*smooth(3.49,torsoHeight,h);}
function tightsForm(theta,side,y){
 if(y<=torsoHeight)return saddleRail(theta,side,y);
 const phi=clamp(theta,-saddleAngle,saddleAngle)*2/3;
 return pelvicSurface(y,side*Math.cos(phi),Math.sin(phi),torsoSection(y));
}
function tightsSupport(theta,side,y){
 const p=tightsForm(theta,side,y);
 const across=tightsForm(theta+.002,side,y).sub(tightsForm(theta-.002,side,y));
 const up=tightsForm(theta,side,y+.001).sub(tightsForm(theta,side,y-.001));
 const normal=across.cross(up).multiplyScalar(-side).normalize();
 // At the bifurcation the compressed legs turn away from one another,
 // whereas the elastic outer knit has a shared, rounded anterior/rear face.
 const medial=-Math.cos(theta),ax=Math.abs(p.x);
 const seam=smooth(.48,Math.SQRT1_2,medial)*smooth(cutHeight(theta)-.10,cutHeight(theta),y);
 if(seam>0&&y<weldedHeight+.05){
  const [ny,nz]=saddleNormal(theta,y);
  normal.lerp(new THREE.Vector3(0,ny,nz),seam*.87).normalize();
 }
 normal.x*=smooth(.0001,.073,ax);normal.normalize();
 const anterior=smooth(.06,.29,p.z)*(1-smooth(.46,.68,ax))*smooth(2.97,3.17,p.y);
 // A stretched sheet bridges the diagonal hip crease on both sides of
 // the binding. Offsetting along the steep skin normal here folds the
 // sheet back towards itself when seen from the opposite three-quarter view.
 normal.lerp(new THREE.Vector3(0,0,1),.82*anterior).normalize();
 const overBrief=smooth(-.16,.012,y-cutHeight(theta))*(1-smooth(-.020,.075,y-briefWaist(theta)));
 p.addScaledVector(normal,.004+.019*overBrief);
 // Allow the fine knit to span embroidery and the shallow depressions
 // beneath it without embossing every edge of the opaque inner garment.
 p.z+=anterior*inguinalRecess(p.x,p.y)
  -overBrief*.039*gauss(p.x,0,.13)*gauss(p.y,3.48,.30)*smooth(.17,.43,-p.z);
 return p;
}
// Knit a structured strip across each half of the rise. Every transverse
// course has a single station on the front-to-back arc; even where the
// arch narrows to zero, adjacent triangles cannot fold back over that arc.
function tightsGeometry(U,V,side){
 const stride=U+1;
 const g=grid(U,V,(u,v)=>{
  const theta=legAzimuth(u,side),y=riseHeight(courseHeight(v*torsoHeight,courseOffset(theta)));
  if(y<2.94)return legPoint(u,y/torsoHeight,side,.004);
  if(Math.abs(theta)>saddleAngle+.00001&&v*V>saddleStartRow+.001)return new THREE.Vector3();
  return tightsSupport(theta,side,y);
 },side);
 const {position,uv}=g.attributes,indices=Array.from(g.index.array),stations=[];
 function station(theta,row){
  const u=.5+Math.atan2(side*Math.cos(theta),Math.sin(theta))/TAU,col=Math.round(U*u);
  const h=courseHeight(row*torsoHeight/V,courseOffset(legAzimuth(col/U,side)));
  stations.push({edge:row*stride+col,u:col/U,v:row/V,section:saddleSection(theta,riseHeight(h))});
 }
 for(let j=saddleEndRow;j>saddleStartRow;j--)station(saddleAngle,j);
 for(let i=0;i<=U/4;i++)station(saddleAngle+(TAU-2*saddleAngle)*i/(U/4),saddleStartRow);
 for(let j=saddleStartRow+1;j<=saddleEndRow;j++)station(-saddleAngle,j);
 const bands=8,spareColumns=U/4-1,frontCol=Math.round(stations[0].u*U);
 let previous=stations.map(s=>s.edge),slot=0;
 for(let k=1;k<=bands;k++){
  const f=k/bands,row=[];
  for(let j=0;j<stations.length;j++){
   const s=stations[j],col=frontCol-side*(1+slot%spareColumns);
   const id=(saddleStartRow+1+Math.floor(slot/spareColumns))*stride+col;slot++;
   const p=new THREE.Vector3().fromBufferAttribute(position,s.edge);
   const bend=.20*s.section.bow*f*(2-f);
   p.x*=1-f;p.y+=s.section.ny*bend;p.z+=s.section.nz*bend;
   position.setXYZ(id,p.x,p.y,p.z);
   const seamU=THREE.MathUtils.lerp(stations[0].u,stations.at(-1).u,j/(stations.length-1));
   uv.setXY(id,THREE.MathUtils.lerp(s.u,seamU,f),THREE.MathUtils.lerp(s.v,1,f));
   row.push(id);
   if(j){
    const a=previous[j-1],b=previous[j],c=row[j-1],d=id;
    if(side>0)indices.push(a,c,b,b,c,d);else indices.push(a,b,c,b,d,c);
   }
  }
  previous=row;
 }
 g.setIndex(indices);g.computeVertexNormals();closeNormalSeam(g,U,V);g.computeBoundingSphere();
 return g;
}
function createLeg(side){
 const U=legColumns,V=legRows;
 const offsets=Array.from({length:U+1},(_,i)=>courseOffset(legAzimuth(i/U,side)));
 const at=(u,v)=>courseHeight(v*torsoHeight,offsets[Math.round(u*U)]);
 const skin=new THREE.Mesh(grid(U,V,(u,v)=>legPoint(u,at(u,v)/torsoHeight,side),side),surfaceMaterial(skinShader,{...skinUniforms(3,side<0 ? .23 : .78,side<0 ? .64 : .17),edgeTexture:{value:edgeTexture},photo:{value:photo},showYarn:{value:1},side:{value:side<0?1:-1}}));
 body.add(skin);
 const mask=document.createElement('canvas');mask.width=1024;mask.height=1536;
 const pen=mask.getContext('2d',{willReadFrequently:true});pen.fillStyle='white';pen.fillRect(0,0,mask.width,mask.height);
 const texture=new THREE.CanvasTexture(mask);texture.wrapS=THREE.RepeatWrapping;texture.anisotropy=Math.min(renderer.capabilities.getMaxAnisotropy(),4);
 const uniforms={edgeTexture:{value:edgeTexture},integrity:{value:texture},ivory:{value:0},silkPhase:silkLightPhase,patterned:{value:0},
  construction:{value:0},customDye:{value:0},yarnDye:{value:new THREE.Vector3()},yarnTile:{value:wardrobe.stockings[2].map},yarnRepeat:{value:new THREE.Vector2(1,1)},denier:{value:fabric.denier}};
 const mat=surfaceMaterial(stockingShader,uniforms,{transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:false});
 const geometry=tightsGeometry(U,V,side);
 const restWale=new Float32Array(geometry.attributes.position.count*3);
 const verts=geometry.attributes.position,lo=new THREE.Vector3(),hi=new THREE.Vector3();
 for(let j=0;j<=V;j++)for(let i=0;i<=U;i++){
  lo.fromBufferAttribute(verts,Math.max(0,j-1)*(U+1)+i);
  hi.fromBufferAttribute(verts,Math.min(V,j+1)*(U+1)+i);
  hi.sub(lo).normalize().toArray(restWale,3*(j*(U+1)+i));
 }
 geometry.setAttribute('restWale',new THREE.BufferAttribute(restWale,3));
 mat.vertexShader=clothVertex;
 geometry.setAttribute('stretch',new THREE.BufferAttribute(new Float32Array((U+1)*(V+1)),1));
 const cloth=new THREE.Mesh(geometry,mat);cloth.frustumCulled=false;cloth.renderOrder=side<0?1:2;body.add(cloth);
 const leg={U,V,cloth,skin,side,uniforms,mask,pen,texture,rest:geometry.attributes.position.array.slice(),baseSkin:skin.geometry.attributes.position.array.slice(),baseCloth:geometry.attributes.position.array.slice(),holes:[]};
 cloth.userData.leg=leg;return leg;
}
const legs=[createLeg(-1),createLeg(1)];
// The rise is sewn from two UV charts. Coincident corners represent a single
// physical stitch, including the ends of the strip under the pelvis.
const riseStitches=(()=>{
 const byPosition=new Map(),stitches=[];
 for(const leg of legs){
  const g=leg.cloth.geometry,p=g.attributes.position,faces=g.index.array;
  const lookup=new Int32Array(p.count).fill(-1);leg.riseIds=lookup;
  function stitch(i){
   if(p.getY(i)<2.0)return -1;
   if(lookup[i]>=0)return lookup[i];
   const key=[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e5)).join(',');
   let id=byPosition.get(key);
   if(id===undefined){id=stitches.length;byPosition.set(key,id);stitches.push({copies:[],adjacent:new Set()});}
   stitches[id].copies.push({leg,index:i});lookup[i]=id;return id;
  }
  for(let f=0;f<faces.length;f+=3){
   if(p.getY(faces[f])<1.95)continue;
   const a=stitch(faces[f]),b=stitch(faces[f+1]),c=stitch(faces[f+2]);
   for(const [i,j] of [[a,b],[b,c],[c,a]])if(i>=0&&j>=0&&i!==j){stitches[i].adjacent.add(j);stitches[j].adjacent.add(i);}
  }
 }
 return stitches;
})();
const joinedStitches=riseStitches.filter(s=>s.copies.length>1);
for(const stitch of joinedStitches)stitch.faces=[];
for(const leg of legs){
 const g=leg.cloth.geometry,indices=g.index.array;
 for(let f=0;f<indices.length;f+=3){
  for(let k=0;k<3;k++){
   const stitch=riseStitches[leg.riseIds[indices[f+k]]];
   if(stitch?.faces)stitch.faces.push({geometry:g,face:f});
  }
 }
}
function joinKnitNormals(stitches){
 for(const {copies,faces} of stitches){
  let x=0,y=0,z=0;
  for(const {geometry,face} of faces){
   const p=geometry.attributes.position.array,ix=geometry.index.array,a=3*ix[face],b=3*ix[face+1],c=3*ix[face+2];
   const ux=p[b]-p[a],uy=p[b+1]-p[a+1],uz=p[b+2]-p[a+2];
   const vx=p[c]-p[a],vy=p[c+1]-p[a+1],vz=p[c+2]-p[a+2];
   x+=uy*vz-uz*vy;y+=uz*vx-ux*vz;z+=ux*vy-uy*vx;
  }
  const inv=1/(Math.hypot(x,y,z)||1);
  for(const {leg,index} of copies)leg.cloth.geometry.attributes.normal.setXYZ(index,x*inv,y*inv,z*inv);
 }
 for(const leg of legs)leg.cloth.geometry.attributes.normal.needsUpdate=true;
}
joinKnitNormals(joinedStitches);
// Keep the yarn direction tangent to the continuous rise, including where
// the original cylindrical UV rows no longer follow the same piece of cloth.
for(const leg of legs){
 const {position,normal,restWale}=leg.cloth.geometry.attributes;
 const chart=new Float32Array(position.count*3);
 const bind=new THREE.Vector3(),axis=new THREE.Vector3(),n=new THREE.Vector3();
 for(let i=0;i<position.count;i++){
  const blend=smooth(2.96,3.15,position.getY(i));if(!blend)continue;
  // A common material chart follows the sagittal arc across the underside.
  // It is independent of the UV islands used to store holes in each leg.
  const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
  chart[3*i]=.5+.43*x;chart[3*i+1]=.84+.13*Math.atan2(z+.055,3.65-y);
  chart[3*i+2]=blend*(1-smooth(.13,.31,Math.abs(x)));
  n.fromBufferAttribute(normal,i);bind.fromBufferAttribute(restWale,i);
  axis.set(0,n.z,-n.y);
  if(axis.lengthSq()<.05)axis.set(0,1,0).addScaledVector(n,-n.y);
  axis.normalize();if(axis.dot(bind)<0)axis.negate();
  bind.lerp(axis,blend).normalize();restWale.setXYZ(i,bind.x,bind.y,bind.z);
 }
 leg.cloth.geometry.setAttribute('riseWeave',new THREE.BufferAttribute(chart,3));
}
function abdomenAzimuth(u){
 const signed=u*2-1,abs=Math.abs(signed);
 return Math.sign(signed)*(abs<.32?abs/.32*.26:.26+(abs-.32)/.68*(Math.PI-.26));
}
// End on precisely the first abdominal ring, with a continuous material and no overlapping faces.
const yoke=new THREE.Mesh(grid(168,22,(u,v)=>{
 const y=torsoHeight+(lowerAbdomenY-torsoHeight)*v;
 const a=THREE.MathUtils.lerp((u-.5)*TAU,abdomenAzimuth(u),v);
 return pelvicSurface(y,Math.sin(a),Math.cos(a),torsoSection(y));
}),surfaceMaterial(common+skinLayers+torsoLight+`
void main(){
 vec3 N=normalize(vNormal);
 SkinLayer skin=pelvicSkin(N);
 vec3 color=lightTorso(illuminateSkin(skin,0.,1.),skin.normal);
 if(vLocal.y>3.93){
  SkinLayer waist=sampleSkin(N,.04,.22,0.);
  color=mix(color,lightTorso(illuminateSkin(waist,0.,1.),waist.normal),smoothstep(3.93,4.00,vLocal.y));
 }
 gl_FragColor=vec4(color*hemLight(vLocal),1.);
}`,{...skinUniforms(5,.51,.31),edgeTexture:{value:edgeTexture}}));
for(let j=0;j<=22;j++)for(let i=0;i<=168;i++){
 const u=i/168,v=j/22,a=THREE.MathUtils.lerp((u-.5)*TAU,abdomenAzimuth(u),v);
 yoke.geometry.attributes.uv.setX(j*169+i,.5+a/TAU);
}
body.add(yoke);

// Close the bifurcation between the two thigh charts with a continuous
// anterior arch, saddle and posterior join. The outer rail of each patch
// lies on the matching inner thigh; the central arc supplies the missing volume.
function saddleRail(theta,side,y){
 const u=.5+Math.atan2(side*Math.cos(theta),Math.sin(theta))/TAU;
 return legPoint(u,y/torsoHeight,side);
}
// The transverse section of the underside arches up between the inner thighs.
function saddleCrown(theta,y,width,ny,nz){
 const u=.5+Math.atan2(Math.cos(theta),Math.sin(theta))/TAU,d=.001;
 const across=legPoint(u+d,y/torsoHeight,1).sub(legPoint(u-d,y/torsoHeight,1));
 const up=legPoint(u,(y+d)/torsoHeight,1).sub(legPoint(u,(y-d)/torsoHeight,1));
 const normal=across.cross(up).normalize();
 // Match the tangent of the inner thigh at the stitch; round off the
 // steepest slopes as the patch turns underneath the pelvis.
 const slope=normal.x/Math.max(.20,normal.y*ny+normal.z*nz);
 // The fabric bridges the two soft inner slopes. A deep V here would
 // cause the near half to occlude the far half in a three-quarter view.
 const limit=THREE.MathUtils.lerp(.62,.24,smooth(-.58,.48,nz))+.56*gauss(nz,0,.43);
 return .25*width*limit*Math.tanh(slope/limit);
}
function saddleNormal(theta,y){
 const front=Math.sin(theta)>0?1:-1,angle=Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)));
 const station=(t,h)=>saddleRail(t,1,h);
 const d=.0015;
 let along;
 if(angle>=saddleAngle-.00001&&Math.abs(y-cutHeight(theta))<.0002){
  const at=t=>station(t,cutHeight(t));
  along=at(theta+d).sub(at(theta-d));
 }else{
  along=station(theta,y-d*front).sub(station(theta,y+d*front));
 }
 const len=Math.hypot(along.y,along.z)||1;
 return [along.z/len,-along.y/len];
}
function saddleSection(theta,y){
 const [ny,nz]=saddleNormal(theta,y);
 const a=saddleRail(theta,-1,y),b=saddleRail(theta,1,y),width=b.x-a.x;
 const bow=saddleCrown(theta,y,width,ny,nz);
 // The narrow front of the gusset follows a shallow central depression.
 // It fades into the belly above and into the flatter bridge underneath.
 const relief=.008*smooth(.022,.087,width)*smooth(-.17,-.030,a.z)*(1-smooth(3.29,3.51,a.y));
 return {a,b,ny,nz,bow,relief,width};
}
function acrossSaddle(section,f){
 const arch=4*f*(1-f),x=(f-.5)*section.width;
 return arch*(section.bow-section.relief*arch*gauss(x,0,.029));
}
const saddleColumns=16,saddleIntervals=legColumns/4,saddleSides=saddleEndRow-saddleStartRow;
const saddleRows=saddleIntervals+2*saddleSides;
const pelvicSaddle=(()=>{
 const sections=[];
 for(let j=saddleEndRow;j>saddleStartRow;j--){
  sections.push(saddleSection(saddleAngle,courseHeight(j*torsoHeight/legRows,courseOffset(saddleAngle))));
 }
 for(let j=0;j<=saddleIntervals;j++){
  const f=j/saddleIntervals;
  sections.push(saddleSection(saddleAngle+(TAU-2*saddleAngle)*f,saddleFloor(f)));
 }
 for(let j=saddleStartRow+1;j<=saddleEndRow;j++){
  sections.push(saddleSection(-saddleAngle,courseHeight(j*torsoHeight/legRows,courseOffset(-saddleAngle))));
 }
 const g=grid(saddleColumns,saddleRows,(u,v)=>{
  const s=sections[Math.round(v*(sections.length-1))],p=s.a.clone().lerp(s.b,u),h=acrossSaddle(s,u);
  p.y+=s.ny*h;p.z+=s.nz*h;return p;
 });
 // Along this chart increasing v runs from the front towards the underside.
 const idx=g.index.array;
 for(let k=0;k<idx.length;k+=3){const i=idx[k+1];idx[k+1]=idx[k+2];idx[k+2]=i;}
 g.computeVertexNormals();
 return new THREE.Mesh(g,yoke.material);
})();
body.add(pelvicSaddle);

// Sew an opaque fitted brief from the two hip panels, centre joins and a curved gusset.
// Its lowest binding sits above the reflex joint weights. Both sides sample the same
// posed-neutral body surface used by the skin and stocking collision meshes.
const modalBriefs=(()=>{
 const rows=64,positions=[],uv=[],indices=[],sides=[],edgeLoops=[[],[]];
 const edgeAngle=saddleAngle;
 // Equal azimuth steps leave very long diagonals in the narrow back panel.
 // Resolve each section in both angle and height along its curved boundary.
 const angles=[-edgeAngle],stations=legOpening.filter(([degrees])=>Math.abs(degrees)<=135);
 for(let i=1;i<stations.length;i++){
  const [from,lo]=stations[i-1],[to,hi]=stations[i];
  const steps=Math.ceil(Math.max((to-from)/1.6,Math.abs(hi-lo)/.009));
  for(let k=1;k<=steps;k++)angles.push(THREE.MathUtils.degToRad(THREE.MathUtils.lerp(from,to,k/steps)));
 }
 const columns=angles.length-1;
 function vertex(point,course,binding){
  const id=positions.length/3;positions.push(point.x,point.y,point.z);uv.push(course,binding);return id;
 }
 function quad(a,b,c,d,flip){
  if(flip)indices.push(a,d,b,a,c,d);else indices.push(a,b,d,a,d,c);
 }
 // Use the rendered triangles as the sewing form. Interpolate the two
 // triangles of each UV cell using exactly the same diagonal as grid().
 function fittedTriangle(geometry,U,V,u,v,ease,welded=false){
  const col=Math.min(U-1,Math.floor(u*U)),row=Math.min(V-1,Math.floor(v*V));
  const du=u*U-col,dv=v*V-row,stride=U+1,k=row*stride+col;
  const tri=du>=dv?[k,k+1,k+stride+1]:[k,k+stride,k+stride+1];
  const weights=[1-Math.max(du,dv),Math.abs(du-dv),Math.min(du,dv)];
  const attrs=geometry.attributes,p=new THREE.Vector3(),n=new THREE.Vector3(),q=new THREE.Vector3();
  for(let i=0;i<3;i++){
   p.addScaledVector(q.fromBufferAttribute(attrs.position,tri[i]),weights[i]);
   n.addScaledVector(q.fromBufferAttribute(attrs.normal,tri[i]),weights[i]);
  }
  // At a welded centre the two garment panels must share the sagittal plane.
  if(welded)n.x*=smooth(.0001,.026,Math.abs(p.x));
  return p.addScaledVector(n.normalize(),ease);
 }
 function surface(theta,side,t){
  const lower=cutHeight(theta),upper=briefWaist(theta);
  const y=lower+(upper-lower)*t,distance=Math.min(t,1-t)*(upper-lower);
  // Short tension folds radiate from the elastic. In the middle of the
  // panels the jersey takes its curvature directly from the sewing form.
  const arc=Math.abs(theta)/edgeAngle;
  const underBand=upper-y;
  const stress=gauss(arc,.73,.22)*smooth(.015,.065,distance);
  const course=.036+.235*arc**2+.013*side+.013*Math.sin(4.5*arc+side);
  const ribs=gauss(underBand,course,.029)+.41*gauss(underBand,course+.070,.031);
  const spine=gauss(1-arc,0,.039)*smooth(.022,.080,distance);
  const backSeam=theta<0?spine*(.0018+.0009*Math.cos(underBand*66.)*gauss(underBand,.17,.11)):0;
  // The top return comes down onto bare skin above the last nylon course.
  const edgeEase=.009+.0012*gauss(distance,0,.011)-.0062*gauss(underBand,0,.011);
  const ease=edgeEase+.0026*(side>0?1:.73)*stress*ribs+backSeam;
  if(y<=torsoHeight){
   const u=.5+Math.atan2(side*Math.cos(theta),Math.sin(theta))/TAU;
   const signed=Math.atan2(Math.sin(theta),Math.cos(theta));
   const leg=legs[side<0?0:1];
   const p=fittedTriangle(leg.skin.geometry,leg.U,leg.V,u,courseAtHeight(y,courseOffset(signed)),ease,true);
   // The stitch line stays in contact. Between the elastics, the stretched
   // jersey spans a small part of the underlying hollow.
   p.z+=.105*inguinalRecess(p.x,p.y)*smooth(.02,.24,p.z)*smooth(.006,.055,distance);
   return p;
  }
  const a=side*(Math.PI/2-theta*2/3);
  const sample=(az,h)=>pelvicSurface(h,Math.sin(az),Math.cos(az),torsoSection(h));
  const p=sample(a,y),around=sample(a+.001,y).sub(sample(a-.001,y));
  const up=sample(a,y+.001).sub(sample(a,y-.001));
  return p.addScaledVector(around.cross(up).normalize(),ease);
 }
 const pos=id=>new THREE.Vector3().fromArray(positions,id*3);
 for(const side of [-1,1]){
  const panel=[];sides.push(panel);
  for(let j=0;j<=rows;j++){
   const row=[],t=j/rows;panel.push(row);
   for(let i=0;i<=columns;i++){
    const theta=angles[i],p=surface(theta,side,t);
    const h=briefWaist(theta)-cutHeight(theta);
    row.push(vertex(p,i/columns,Math.min(t,1-t)*h));
    if(j&&i)quad(panel[j-1][i-1],panel[j-1][i],row[i-1],row[i],side>0);
   }
  }
 }
 // Sew over the same transverse arch as the body. The seam allowance
 // follows its normal at the centre and blends into the two fitted rails.
 const across=saddleColumns;
 function saddleRow(l,r,theta,y,binding){
  const a=pos(l),b=pos(r),width=a.distanceTo(b),row=[l];
  let station;
  if(theta>edgeAngle){
   station=saddleSides+saddleIntervals*(theta-edgeAngle)/(TAU-2*edgeAngle);
  }else{
   const course=courseAtHeight(y,courseOffset(theta))*legRows;
   station=theta>0?saddleEndRow-course:saddleSides+saddleIntervals+course-saddleStartRow;
  }
  const v=clamp(station/saddleRows,0,1),active=smooth(.0003,.022,width);
  const sample=f=>fittedTriangle(pelvicSaddle.geometry,saddleColumns,saddleRows,f,v,.010);
  const left=a.clone().sub(sample(0)),right=b.clone().sub(sample(1));
  for(let k=1;k<across;k++){
   const f=k/across,p=a.clone().lerp(b,f);
   if(active){
    const skin=sample(f).addScaledVector(left,1-smooth(0,.32,f)).addScaledVector(right,smooth(.68,1,f));
    p.lerp(skin,active);
   }
   row.push(vertex(p,f,binding+Math.min(f,1-f)*width));
  }
  row.push(r);return row;
 }
 function sew(previous,row,flip){
  for(let k=0;k<across;k++)quad(previous[k],previous[k+1],row[k],row[k+1],flip);
 }
 const joins=[];
 for(const col of [columns,0]){
  const strip=[];joins.push(strip);
  for(let j=0;j<=rows;j++){
   const l=sides[0][j][col],r=sides[1][j][col];
   const theta=col?edgeAngle:-edgeAngle;
   const y=THREE.MathUtils.lerp(cutHeight(theta),briefWaist(theta),j/rows);
   const row=saddleRow(l,r,theta,y,uv[2*l+1]);strip.push(row);
   if(j)sew(strip[j-1],row,!col);
  }
 }
 let previous=joins[0][0];
 const underRows=2*saddleIntervals;
 for(let j=1;j<=underRows;j++){
  const f=j/underRows,theta=edgeAngle+(TAU-2*edgeAngle)*f;
  let row=joins[1][0];
  if(j<underRows){
   const l=vertex(surface(theta,-1,0),0,0),r=vertex(surface(theta,1,0),1,0);
   row=saddleRow(l,r,theta,saddleFloor(f),0);
   edgeLoops[0].push([row[0],row[1]]);
   edgeLoops[1].push([row[across],row[across-1]]);
  }
  sew(previous,row,true);previous=row;
 }

 const g=new THREE.BufferGeometry();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
 const normals=g.attributes.normal,nl=new THREE.Vector3(),nr=new THREE.Vector3();
 // At the bifurcation the centre strip tapers to zero. Transfer its
 // tangent frame from the two neighbouring panels to avoid a pinched normal
 // where triangles of very different areas share the stitch.
 const n=new THREE.Vector3();
 for(let k=0;k<joins.length;k++)for(let j=0;j<=rows;j++){
  const row=joins[k][j],col=k?2:columns-2;
  nl.fromBufferAttribute(normals,sides[0][j][col]);
  nr.fromBufferAttribute(normals,sides[1][j][col]);
  const spread=smooth(.0001,.072,pos(row[0]).distanceTo(pos(row[across])));
  for(let i=0;i<=across;i++){
   n.copy(nl).lerp(nr,.5+(i/across-.5)*spread).normalize();
   const local=new THREE.Vector3().fromBufferAttribute(normals,row[i]);
   n.lerp(local,spread).normalize();normals.setXYZ(row[i],n.x,n.y,n.z);
  }
 }
 // The knit spans the join as one piece. Average triangle normals by
 // area over a physical neighbourhood, including across chart seams.
 // UV rows become very narrow here and would otherwise stamp a line across
 // the curved cloth where the two charts have different vertex densities.
 const cells=new Map(),radius=.054,faces=g.index.array;
 const key=(x,y,z)=>(x+22)*65536+(y+12)*256+z+32;
 const cell=x=>Math.floor(x/radius);
 for(let i=0;i<faces.length;i+=3){
  const a=pos(faces[i]),b=pos(faces[i+1]),c=pos(faces[i+2]);
  const center=a.clone().add(b).add(c).multiplyScalar(1/3);
  if(Math.abs(center.x)>.32||center.y>3.66)continue;
  const normal=b.sub(a).cross(c.sub(a));
  if(normal.lengthSq()<1e-16)continue;
  const id=key(cell(center.x),cell(center.y),cell(center.z));
  if(!cells.has(id))cells.set(id,[]);
  cells.get(id).push({center,normal});
 }
 for(let i=0;i<normals.count;i++){
  const p=pos(i),weight=(1-smooth(.19,.27,Math.abs(p.x)))*(1-smooth(3.52,3.60,p.y));
  if(!weight)continue;
  const x=cell(p.x),y=cell(p.y),z=cell(p.z),mean=new THREE.Vector3();
  for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)for(let dz=-1;dz<=1;dz++){
   const bin=cells.get(key(x+dx,y+dy,z+dz));if(!bin)continue;
   for(const face of bin){
    const w=1-p.distanceToSquared(face.center)/(radius*radius);
    if(w>0)mean.addScaledVector(face.normal,w*w);
   }
  }
  if(mean.lengthSq()>1e-16){
   n.fromBufferAttribute(normals,i).lerp(mean.normalize(),weight).normalize();normals.setXYZ(i,n.x,n.y,n.z);
  }
 }
 // Each opening has a turned edge with a rounded outside and an inset
 // return. The cross section is in model units, independent of panel width.
 function bind(route,width,legOpening=false){
  const ring=[];
  for(const item of route){
   if(!ring.length||pos(item[0]).distanceToSquared(pos(ring.at(-1)[0]))>1e-7)ring.push(item);
  }
  if(pos(ring.at(-1)[0]).distanceToSquared(pos(ring[0][0]))<1e-7)ring.pop();
  const profile=[[-.10,-.12],[-.15,.03],[-.05,.19],[.14,.26],[.57,.21],[.89,.13],[1.03,-.05]];
  const first=positions.length/3;
  // The entire turn follows one winding. Near a vertical leg opening the
  // next grid row is almost tangent to the edge and cannot define its side.
  let orientation=0;
  const frames=ring.map(([id,inside],i)=>{
   const p=pos(id),N=new THREE.Vector3().fromBufferAttribute(normals,id).normalize();
   const chord=pos(ring[(i+1)%ring.length][0]).sub(pos(ring[(i+ring.length-1)%ring.length][0]));
   const inward=N.clone().cross(chord);
   orientation+=inward.dot(pos(inside).sub(p).normalize());
   return {p,N,inward:inward.normalize()};
  });
  const flip=orientation<0;
  for(let i=0;i<ring.length;i++){
   const id=ring[i][0],{p,N,inward}=frames[i];
   if(flip)inward.negate();
   const w=legOpening?width*(.35+.65*smooth(3.20,3.46,p.y)):width;
   for(let j=0;j<profile.length;j++){
    const [u,h]=profile[j];
    vertex(p.clone().addScaledVector(inward,w*u).addScaledVector(N,w*h),uv[id*2],Math.max(0,u)*w);
    if(j){
     const k=first+i*profile.length+j-1,next=first+((i+1)%ring.length)*profile.length+j-1;
     quad(k,next,k+1,next+1,flip);
    }
   }
  }
 }
 const waistEdge=panel=>panel[rows].map((id,i)=>[id,panel[rows-1][i]]);
 const centerTop=strip=>strip[rows].map((id,i)=>[id,strip[rows-1][i]]);
 bind([...waistEdge(sides[0]),...centerTop(joins[0]),...waistEdge(sides[1]).reverse(),...centerTop(joins[1]).reverse()],.021);
 for(let i=0;i<sides.length;i++){
  const panel=sides[i],legEdge=panel[0].map((id,k)=>[id,panel[1][k]]);
  bind(legEdge.concat(edgeLoops[i]),.012,true);
 }
 const clothNormals=normals.array.slice();
 g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(indices);g.deleteAttribute('normal');g.computeVertexNormals();
 g.attributes.normal.array.set(clothNormals);
 return new THREE.Mesh(g,surfaceMaterial(common+`
 void main(){
  vec3 N=normalize(vNormal),V=sightLine();
  if(dot(N,V)<0.)N=-N;
  // Follow the knitting courses around the pelvis, including at the side
  // straps. Filter individual loops as soon as they shrink below a pixel.
  float az=atan(vLocal.x,vLocal.z+.052)/tau;
  vec2 yarn=vec2(az*708.,vLocal.y*297.);
  float wale=band(yarn.x+.19*cos(tau*yarn.y));
  float course=band(yarn.y+.23*cos(tau*yarn.x));
  float fiber=.60*wale+.40*course;
  vec2 tex=vec2(az*150.,vLocal.y*46.);
  float marl=.55*(noise(tex*vec2(2.,4.))-.5)+.45*(noise(tex*vec2(1.5,11.))-.5);
  vec3 T=normalize(vec3(N.z,0.,-N.x)+vec3(.0001)),B=normalize(cross(N,T));
  N=normalize(N+.048*wale*T+.030*course*B);
  float binding=1.-smoothstep(.010,.019,vUv.y);
  float stitch=bell(vUv.y,.0125,.0017)*(.5+.5*band(az*390.+vLocal.y*210.));
  // Dusty lilac sampled on the diffusely lit front panel of the reference.
  vec3 dye=vec3(.794,.676,.819)*(.98+.038*marl+.021*fiber-.031*binding);
  dye+=binding*vec3(.013,.010,.022);
  vec3 K=normalize(vec3(-.81,.70,.65)),S=normalize(vec3(.67,.58,-.84));
  float key=smoothstep(-.35,.90,dot(N,K));
  float fill=smoothstep(-.18,.94,dot(N,S));
  // Modal has a broad diffuse response. The leg openings turn into the
  // occluded underside over a longer arc than the small elastic highlight.
  vec3 color=dye*(.47+.54*key+.34*fill);
  float nv=clamp(dot(N,V),0.,1.);
  float silk=.60*pow(max(dot(N,normalize(K+V)),0.),18.)+.35*pow(max(dot(N,normalize(S+V)),0.),13.);
  color+=vec3(.116,.113,.109)*silk+.033*pow(1.-nv,2.5)*(.28+.72*max(key,fill));
  color+=(.023*fiber+.017*marl)*(.55+.45*key)+.032*stitch;
  float enclosure=bell(vLocal.x,0.,.16)*(1.-smoothstep(3.12,3.46,vLocal.y));
  color*=1.-.25*enclosure*(.33+.67*smoothstep(-.2,.87,-N.y));
  color*=1.-.30*seatCavity(vLocal);
  gl_FragColor=vec4(color*hemLight(vLocal),1.);
 }`,{edgeTexture:{value:edgeTexture}},{side:THREE.DoubleSide,transparent:false,depthWrite:true}));
})();
body.add(modalBriefs);

const skirtFabric=`
uniform float skirtStyle,cutStyle; uniform vec3 panelDye,panelTint; uniform float tintReference;
uniform sampler2D tartanTile;
uniform sampler2D woolTile;
vec3 panelBase(vec2 uv,vec3 original){
 if(skirtStyle<.5)return original;
 if(skirtStyle>3.5){
  if(abs(skirtStyle-6.)<.45){float line=.5+.5*band(uv.x*5.);return mix(panelDye,panelDye+vec3(.27,.26,.24),smoothstep(.89,.997,line)*.72);}
  return panelDye;
 }
 if(skirtStyle>2.5)return vec3(.854,.849,.831);
 return texture2D(tartanTile,uv).rgb;
}
vec3 tailoredDye(vec2 uv,vec3 original){
 vec3 base=panelBase(uv,original);if(tintReference<=0.)return base;
 float value=dot(base,vec3(.24,.63,.13));
 vec3 tinted=panelTint*clamp(pow((value+.07)/(tintReference+.07),.80),.35,1.65);
 if(skirtStyle<.5)tinted=mix(tinted,vec3(.85,.83,.77),smoothstep(.40,.64,value));
 return tinted;
}
vec2 pileUV(vec2 cloth){
 return cloth*vec2(14.,2.6)+.058*vec2(sin(tau*(cloth.x*3.+cloth.y*.71)),cos(tau*(cloth.x*4.-cloth.y*.67)));
}
// Diffuse light within the dyed yarn, plus soft grazing light from the raised nap.
vec3 flannel(vec3 dye,vec2 chart,vec3 N,float pile,float occlusion){
 vec2 uv=pileUV(chart);
 vec3 fibres=texture2D(woolTile,uv).rgb;
 vec2 slope=vec2(textureOffset(woolTile,uv,ivec2(1,0)).g,textureOffset(woolTile,uv,ivec2(0,1)).g)-fibres.gg;
 vec3 across=normalize(cross(vec3(0.,1.,0.),N)+vec3(.00001)),along=normalize(cross(N,across));
 N=normalize(N-pile*.46*(slope.x*across+slope.y*along));
 float loft=texture2D(woolTile,uv*vec2(.5,.53)+vec2(.37,.21)).r-.45;
 float marl=(fibres.r-.45)*1.60+loft*.68;
 float az=tau*chart.x;
 float tufts=noise(vec2(cos(az)*32.+sin(az)*8.,sin(az)*30.+chart.y*22.))-.5;
 float lambert=dot(N,keyLight()),facing=abs(dot(N,sightLine()));
 float light=.48+.49*max((lambert+.18)/1.18,0.)+.11*max(dot(N,normalize(vec3(.71,.48,.42))),0.);
 float grazing=pow(1.-clamp(facing,0.,1.),2.)*(.27+.73*max(lambert,0.));
 // Undyed, pale yarn shows its nap mainly through relief and occlusion.
 // Dark mélange yarn also scatters lighter individual fibres into the dye.
 float pale=smoothstep(.18,.80,dot(dye,vec3(.24,.63,.13)));
 vec3 wool=dye*(1.+pile*(marl*mix(.70,.23,pale)+tufts*mix(.13,.047,pale)));
 wool+=vec3(.063,.061,.057)*pile*(marl+.82*fibres.b)*(1.-.65*pale);
 if(abs(skirtStyle-4.)<.45 || skirtStyle>6.5){
  vec3 halfV=normalize(keyLight()+sightLine()),acrossThread=normalize(cross(vec3(0,1,0),N)+vec3(.00001));
  float satin=pow(max(dot(N,halfV),0.),10.)*exp(-6.*pow(dot(halfV,acrossThread),2.));
  if(skirtStyle<4.5)return (dye*(.49+.52*light)+(.40*dye+vec3(.20,.15,.16))*satin+.045*grazing)*occlusion;
  float brocade=.5+.5*band(chart.x*83.+.65*sin(tau*chart.y*18.));
  return (dye*(.41+.41*light)+vec3(.63,.66,.72)*(satin*(.53+.34*brocade)+.16*grazing)+.031*marl)*occlusion;
 }
 return (wool*light+pile*grazing*(.64+dye*.35)*(.050+.13*fibres.b+.033*tufts))*occlusion;
}`;
const skirtFragment=common+skirtFabric+`
void main(){
 vec3 N=normalize(vNormal);if(!gl_FrontFacing)N=-N;
 float d=vUv.y*1.36, p=fract(vUv.x*18.);
 float w=fwidth(d)*.8;
 float ribbon=(smoothstep(.034-w,.034+w,d)-smoothstep(.058-w,.058+w,d))+(smoothstep(.078-w,.078+w,d)-smoothstep(.111-w,.111+w,d));
 float selvage=bell(d,.012,.004)+bell(d,.119,.0025);
 float groove=(bell(p,.27,.128)+.24*bell(p,.43,.14))*(cutStyle<.5?1.:.14);
 float ao=1.-.36*groove*(1.-smoothstep(.78,1.,vUv.y));
 vec3 base=mix(vec3(.163,.170,.189),vec3(.75,.735,.700),ribbon);
 // The sett is laid out in the cut panel, so both yarn directions bend with each pleat.
 base=tailoredDye(vUv*vec2(12.,3.3),base);
 float trim=skirtStyle<.5?ribbon:0.;
 vec3 C=flannel(base,vUv,N,(1.-.40*trim)*(1.-.24*groove),ao);
 if(skirtStyle<.5){
  float ribbonEdge=bell(d,.034,.003)+bell(d,.079,.003);
  C+=.019*ribbonEdge;
  C*=1.-.09*(bell(d,.060,.0035)+bell(d,.114,.0035));
 }
 C+=selvage*(.021+.013*band(vUv.x*460.));
 C*=1.-.075*bell(d,.018,.0055);
 gl_FragColor=vec4(C,1.);
}`;
const folds=[[0,0,.035],[.065,.061,.027],[.14,.108,.002],[.24,.151,-.095],[.30,.196,-.109],[.40,.29,-.045],[.50,.40,-.012],[.67,.56,.008],[.86,.82,.021],[1,1,.035]];
const foldSlopes=curveSlopes(folds);
function foldDepth(phase){return (sampleCurve(folds,foldSlopes,phase,2)+.109)/.144;}
function pleating(v){return (.99-.42*smooth(.36,1,v))*(1-smooth(.82,1,v));}
// A closed horizontal collision envelope includes both thighs and their stockings.
// Support planes enclose the space between the legs, so a pleat cannot slip between them.
const skirtColumns=18*32,skirtRows=36,seamThickness=.006;
function waistFit(y){return smooth(skirtSeamY-.267,skirtSeamY-.018,y);}
function makeDressHull(){
 const Y=144,A=128,minY=2.39,maxY=4.39,centerZ=dressCenterZ;
 const radii=new Float32Array((Y+1)*(A+1)),contact=new Float32Array(radii.length);
 const sine=Array.from({length:A},(_,a)=>Math.sin(a/A*TAU)),cosine=Array.from({length:A},(_,a)=>Math.cos(a/A*TAU));
 // Include the actual stocking and bindings at every height reached by the lining.
 const liners=new Float32Array(radii.length);
 for(const mesh of [modalBriefs,...legs.map(l=>l.cloth)]){
  const g=mesh.geometry,p=g.attributes.position,ix=g.index.array;
  for(let i=0;i<p.count;i++){
   const x=p.getX(i),y=p.getY(i),z=p.getZ(i)-centerZ;
   if(y<minY||y>maxY)continue;
   const j=Math.floor((y-minY)*Y/(maxY-minY)),c=Math.floor(Math.atan2(x,z)*A/TAU),r=Math.hypot(x,z);
   for(let h=j;h<=Math.min(Y,j+1);h++)for(let u=c;u<=c+1;u++){
    const k=h*(A+1)+(u+A)%A;liners[k]=Math.max(liners[k],r);
   }
  }
  for(let k=0;k<ix.length;k+=3){
   const ids=[ix[k],ix[k+1],ix[k+2]],heights=ids.map(i=>p.getY(i));
   const low=Math.max(minY,Math.min(...heights)),high=Math.max(...heights);
   // The narrow knit binding can peak between two sampled heights. A triangle's
   // furthest vertex bounds its radius throughout every polar cell it touches.
   if(low>3.64){
    const az=ids.map(id=>Math.atan2(p.getX(id),p.getZ(id)-centerZ)*A/TAU);
    for(let k=1;k<3;k++)az[k]+=A*Math.round((az[0]-az[k])/A);
    const far=Math.max(...ids.map(id=>Math.hypot(p.getX(id),p.getZ(id)-centerZ)));
    for(let h=Math.floor((low-minY)*Y/(maxY-minY));h<=Math.min(Y,Math.ceil((high-minY)*Y/(maxY-minY)));h++)
     for(let u=Math.floor(Math.min(...az));u<=Math.ceil(Math.max(...az));u++){
      const k=h*(A+1)+(u+A)%A;liners[k]=Math.max(liners[k],far);
     }
   }
   for(let j=Math.ceil((low-minY)*Y/(maxY-minY));j<=Math.min(Y,(high-minY)*Y/(maxY-minY));j++){
    const y=minY+(maxY-minY)*j/Y,section=[];
    for(let e=0;e<3;e++){
     const f=(e+1)%3;if((heights[e]>y)===(heights[f]>y))continue;
     const t=(y-heights[e])/(heights[f]-heights[e]),a=ids[e],b=ids[f];
     section.push([THREE.MathUtils.lerp(p.getX(a),p.getX(b),t),THREE.MathUtils.lerp(p.getZ(a),p.getZ(b),t)-centerZ]);
    }
    if(section.length!==2)continue;
    const [[x,z],[qx,qz]]=section,dx=qx-x,dz=qz-z,cross=x*dz-z*dx;
    const angle=Math.atan2(x,z)*A/TAU,end=angle+Math.atan2(-cross,x*qx+z*qz)*A/TAU;
    for(let c=Math.ceil(Math.min(angle,end));c<=Math.floor(Math.max(angle,end));c++){
     const a=(c+A)%A,det=sine[a]*dz-cosine[a]*dx;if(Math.abs(det)<1e-9)continue;
     const id=j*(A+1)+a;liners[id]=Math.max(liners[id],cross/det);
    }
   }
  }
 }
 for(let j=0;j<=Y;j++){
  const y=minY+(maxY-minY)*j/Y;
  const rings=y<=torsoHeight?[-1,1].map(side=>sine.map((sn,i)=>{
   const p=legSectionPoint(i/A,y,side,.006);
   return [p.x,p.z-centerZ];
  })):[sine.map((sn,i)=>{
   const p=pelvicSurface(y,sn,cosine[i],torsoSection(y));return [p.x,p.z-centerZ];
  })];
  const points=rings.flat();
  const support=sine.map((nx,k)=>points.reduce((m,p)=>Math.max(m,nx*p[0]+cosine[k]*p[1]),0));
  for(let a=0;a<A;a++){
   const sx=sine[a],sz=cosine[a];let hull=Infinity,surface=0;
   for(let k=0;k<A;k++){
    const dot=sx*sine[k]+sz*cosine[k];if(dot>.05)hull=Math.min(hull,support[k]/dot);
   }
   for(const ring of rings)for(let k=0;k<ring.length;k++){
    const p=ring[k],q=ring[(k+1)%ring.length],dx=q[0]-p[0],dz=q[1]-p[1];
    const det=sx*dz-sz*dx;if(Math.abs(det)<1e-8)continue;
    const t=(p[0]*sz-p[1]*sx)/det;
    if(t>=0&&t<=1)surface=Math.max(surface,(p[0]*dz-p[1]*dx)/det);
   }
   // Broadcloth bridges the central hollow, but can still curve over each hip.
   const bridge=.046*Math.max(-sz,0)*smooth(3.01,3.31,y)*(1-smooth(3.77,4.18,y));
   const padding=.012-.011*waistFit(y);
   const id=j*(A+1)+a;
   radii[id]=Math.max(surface,hull-bridge,liners[id])+padding;
  }
  radii[j*(A+1)+A]=radii[j*(A+1)];
 }
 // A hanging panel clears the widest support above it. Continue its drop
 // below that contact instead of tracing the crease under the buttock.
 const hanging=radii.slice(),dy=(maxY-minY)/Y;
 for(let j=Y-1;j>=0;j--)for(let a=0;a<=A;a++){
  const k=j*(A+1)+a;
  const slope=.052+.036*Math.abs(sine[a%A]);
  hanging[k]=Math.max(radii[k],hanging[k+A+1]+slope*dy);
 }
 function sample(x,y,z,pattern=false){
  const fy=clamp((y-minY)/(maxY-minY)*Y,0,Y-.00001);
  const az=Math.atan2(x,z-centerZ)/TAU,fa=(az-Math.floor(az))*A;
  const j=Math.floor(fy),i=Math.floor(fa),o=j*(A+1)+i,k=o+A+1;
  const u=fa-i,v=fy-j;
  if(pattern){
   const lo=hanging[o]*(1-u)+hanging[o+1]*u,hi=hanging[k]*(1-u)+hanging[k+1]*u;
   return lo+(hi-lo)*v;
  }
  const r00=Math.max(radii[o],contact[o]),r10=Math.max(radii[o+1],contact[o+1]);
  const r01=Math.max(radii[k],contact[k]),r11=Math.max(radii[k+1],contact[k+1]);
  return (r00+(r10-r00)*u)*(1-v)+(r01+(r11-r01)*u)*v;
 }
 function deposit(x,y,z){
  if(y<minY||y>maxY)return;
  const r=Math.hypot(x,z-centerZ),az=Math.atan2(x,z-centerZ)/TAU;
  const ix=Math.round((az-Math.floor(az))*A),jy=Math.round((y-minY)/(maxY-minY)*Y);
  const norm=jy*(A+1)+(ix%A);
  if(r<radii[norm]-.015)return;
  for(let j=Math.max(0,jy-2);j<=Math.min(Y,jy+2);j++)for(let i=-2;i<=2;i++){
   const a=(ix+i+A)%A,k=j*(A+1)+a;
   const radius=r+.013-.010*Math.max(0,Math.abs(i)-1)-.012*Math.max(0,Math.abs(j-jy)-1);
   contact[k]=Math.max(contact[k],radius);
   if(a===0)contact[k+A]=contact[k];
  }
 }
 return {centerZ,sample,deposit,clear:()=>contact.fill(0)};
}
let dressHull=makeDressHull();
const standingHulls=[dressHull];
// Trace the cut on the body ellipse, with a dipped front and a higher side waist.
function waistbandTop(nx,nz){
 const front=nz/Math.hypot(.55*nx,nz);
 return skirtFrontWaist+.066*(1-front*front)+.023*(1-front);
}
function waistSeamHeight(nx,nz){return skirtSeamY+.86*(waistbandTop(nx,nz)-skirtFrontWaist);}
function waistbandEase(nx,nz){
 const front=Math.max(0,nz);
 return .003+.008*front*front+.004*nx*nx;
}
function waistRadius(y,nx,nz){
 const {width,front,back}=torsoSection(y),depth=(front-back)/2,offset=dressCenterZ-(front+back)/2;
 const a=(nx/width)**2+(nz/depth)**2,b=nz*offset/(depth*depth);
 return (-b+Math.sqrt(b*b+a*(1-(offset/depth)**2)))/a;
}
function waistSupport(y,nx,nz){
 const skin=waistRadius(y,nx,nz);
 const layers=dressHull.sample(nx,y,dressCenterZ+nz);
 return skin+Math.max(0,layers-skin)*(1-smooth(tightsTop+.006,tightsTop+.065,y));
}
function fittedWaistRadius(y,nx,nz){
 // The sewn twill spans the abrupt change in slope at the knit binding.
 // Fair both sides of the join over the same short length of the pattern.
 const r=waistSupport(y,nx,nz),span=.021;
 const chord=(waistSupport(y-span,nx,nz)+waistSupport(y+span,nx,nz))*.5;
 return r+clamp((chord-r)*.82,-.001,.0028);
}
function fittedPleat(u,v){
 const sector=Math.min(17,Math.floor(u*18)),f=u*18-sector,cut=fabric.cut;
 const amount=pleating(v)*[1,.075,.20,.23][cut];
 const phase=f+amount*(sampleCurve(folds,foldSlopes,f,1)-f);
 const base=(sector+phase)/18*TAU,drop=1-v,layer=foldDepth(f);
 const a=base+.130+.050*v+.030*drop*Math.sin(3*base+.62)+.017*drop*Math.cos(5*base+v);
 const sx=Math.sin(a),cz=Math.cos(a);
 const arc=.047*Math.sin(3*a+.45)+.024*Math.sin(5*a-1.1)+.013*Math.cos(8*a);
 const panelSag=-.032*Math.pow(Math.sin(Math.PI*clamp((f-.29)/.71,0,1)),2);
 // Shape the cut over the hips, then let the lower panel flare away from them.
 const hipCurve=Math.sin(Math.PI*v);
 const bloom=cut===2?.205*Math.sin(Math.PI*Math.pow(v,.72))-.103*(1-v)**3:0;
 const taper=cut===1?-.080*drop:cut===3?-.045*drop:0;
 const width=1.123-.353*v-.077*v*v+.032*hipCurve+bloom+taper;
 const depth=.700-.272*v-.071*v*v+.053*hipCurve+.82*bloom+.72*taper;
 const radius=Math.hypot(width*sx,depth*cz),nx=width*sx/radius,nz=depth*cz/radius;
 const seamY=waistSeamHeight(nx,nz);
 // Balance the free hem around the seat while keeping the centre-front length.
 // The fitted waist and radial collision support still follow the hips.
 const hemBalance=-.054+.015*(1-cz)+.008*sx*sx;
 const hemShift=cut===1?.065:cut===2?.13+.024*Math.cos(a*9):cut===3?-.09+.235*Math.sin(a-.37):0;
 const y=2.978+(seamY-2.978)*v+hemShift*drop**1.25+Math.pow(drop,1.35)*(.56*arc+.68*panelSag+.012*(1-layer)+hemBalance);
 const support=dressHull.sample(nx,y,dressHull.centerZ+nz,true)+.023;
 const lip=.128*amount*(.94+.06*Math.sin(base*3+.4));
 const gutter=radius-.099*amount;
 const valley=.5*(gutter+support+Math.hypot(gutter-support,.035));
 // Compress the stacked layers near a support, retaining their radial order.
 const available=radius+.023*amount-valley;
 const separation=clamp(available,.034*amount,lip);
 let r=valley+separation*layer;
 const fitted=waistFit(y);
 if(fitted>0)r+=(fittedWaistRadius(y,nx,nz)+seamThickness-r)*fitted;
 return new THREE.Vector3(nx*r,y,dressHull.centerZ+nz*r);
}
const skirt=new THREE.Mesh(grid(skirtColumns,skirtRows,fittedPleat),new THREE.ShaderMaterial({
 vertexShader,fragmentShader:skirtFragment,uniforms:skirtUniforms,side:THREE.FrontSide
}));
body.add(skirt);
// A sparse raised layer follows the live pleat positions and normals. At
// grazing angles the tallest fibre tips can break the silhouette of the hem.
const skirtPile=new THREE.Mesh(skirt.geometry,new THREE.ShaderMaterial({
 uniforms:skirtUniforms,transparent:true,depthWrite:false,
 vertexShader:vertexShader.replace('vec4(position,1.)','vec4(position+.0048*normal,1.)'),
 fragmentShader:common+skirtFabric+`
 void main(){
  vec2 uv=pileUV(vUv);
  vec3 fibre=texture2D(woolTile,uv).rgb;
  float width=max(fwidth(uv.x),fwidth(uv.y))*512.;
  float edge=1.-abs(dot(normalize(vNormal),sightLine()));
  float alpha=smoothstep(.10,.72,fibre.b)*(.23+.65*edge*edge)*(1.-smoothstep(2.0,5.5,width));
  if(alpha<.015)discard;
  float d=vUv.y*1.36;
  float ribbon=step(.034,d)*(1.-step(.058,d))+step(.078,d)*(1.-step(.111,d));
  vec3 dye=tailoredDye(vUv*vec2(12.,3.3),mix(vec3(.163,.170,.189),vec3(.75,.735,.70),ribbon));
  float diffuse=.62+.34*max(dot(normalize(vNormal),keyLight()),0.);
  gl_FragColor=vec4(dye*diffuse+vec3(.070,.068,.064)*(.35+fibre.r),alpha);
 }`
}));
skirt.add(skirtPile);
// A closed shell, from the outer lip around the rolled hem, up the reverse
// of every pleat and back to the waist seam. Offsets follow
// the radial section so the return stays nested inside a moving pleat.
const hemTurn=[[0,0,0],[0,.003,.0055],[0,.009,.0095],[0,.016,.0105],
 [0,.023,.0078],[0,.026,.002],[.009,.025,0],[.034,.023,0],[.057,.021,0],[.069,.012,0]];
for(let row=Math.ceil(.07*skirtRows);row<=skirtRows;row++){
 const v=row/skirtRows;
 hemTurn.push([v,.009-.0065*smooth(.68,1,v),0]);
}
hemTurn.push([1,0,0]);
const hemGeometry=grid(skirtColumns,hemTurn.length-1,(u,v)=>new THREE.Vector3(u,v,0));
const hemPositions=hemGeometry.attributes.position,hemUvs=hemGeometry.attributes.uv;
const hemRows=hemTurn.length;
for(let j=0;j<hemRows;j++)for(let i=0;i<=skirtColumns;i++){
 hemUvs.setXY(j*(skirtColumns+1)+i,i/skirtColumns,hemTurn[j][0]);
}
// The lining faces the inside of the skirt.
const hemIndex=hemGeometry.index.array;
for(let i=0;i<hemIndex.length;i+=3){const b=hemIndex[i+1];hemIndex[i+1]=hemIndex[i+2];hemIndex[i+2]=b;}
hemPositions.setUsage(THREE.DynamicDrawUsage);
const hemFacing=new THREE.Mesh(hemGeometry,surfaceMaterial(common+skirtFabric+`
void main(){
 vec3 N=normalize(vNormal);if(!gl_FrontFacing)N=-N;
 vec3 dye=tailoredDye(vUv*vec2(12.,3.3),vec3(.147,.155,.181));
 float bound=bell(vUv.y,.056,.0023)*(.63+.37*band(vUv.x*340.));
 float turn=1.-smoothstep(.008,.074,vUv.y);
 vec3 color=flannel(dye,vUv,N,.55,.78+.13*turn)+.022*bound;
 gl_FragColor=vec4(color,1.);
}`,skirtUniforms,{side:THREE.FrontSide}));
body.add(hemFacing);
function updateHemFacing(shell){
 const stride=skirtColumns+1;
 for(let j=0;j<hemRows;j++){
  const [v,inset,drop]=hemTurn[j],row=v*skirtRows,lo=Math.min(skirtRows-1,Math.floor(row)),f=row-lo;
  for(let i=0;i<stride;i++){
   const a=lo*stride+i,b=a+stride,dx=shell.getX(b)-shell.getX(a),dy=shell.getY(b)-shell.getY(a),dz=shell.getZ(b)-shell.getZ(a);
   const x=shell.getX(a)+f*dx,y=shell.getY(a)+f*dy,z=shell.getZ(a)+f*dz;
   const rz=z-dressCenterZ,r=Math.hypot(x,rz),hy=y-drop;
   const support=Math.max(dressHull.sample(x,y,z),dressHull.sample(x,y-.0105,z));
   const radius=r-inset*clamp((r-support-.002)/.026,0,1);
   hemPositions.setXYZ(j*stride+i,x*radius/r,hy,dressCenterZ+rz*radius/r);
  }
 }
 hemPositions.needsUpdate=true;hemGeometry.computeVertexNormals();closeNormalSeam(hemGeometry,skirtColumns,hemRows-1);
 hemGeometry.computeBoundingSphere();
}
// Map a pinch on the folded return to the driving triangle of the outer fabric.
function hemAttachment(hit){
 const u=clamp(hit.uv.x,0,1)*skirtColumns,v=clamp(hit.uv.y,0,1)*skirtRows;
 const col=Math.min(skirtColumns-1,Math.floor(u)),row=Math.min(skirtRows-1,Math.floor(v));
 const fx=u-col,fy=v-row,stride=skirtColumns+1,a=row*stride+col,b=a+stride;
 const ids=fx>=fy?[a,a+1,b+1]:[a,b+1,b],weights=fx>=fy?[1-fx,fx-fy,fy]:[1-fy,fx,fy-fx];
 const point=new THREE.Vector3(),vertex=new THREE.Vector3(),positions=skirt.geometry.attributes.position;
 for(let k=0;k<3;k++)point.addScaledVector(vertex.fromBufferAttribute(positions,ids[k]),weights[k]);
 return {...hit,object:skirt,point:skirt.localToWorld(point),face:{a:ids[0],b:ids[1],c:ids[2]}};
}
// Both panels use the exact same cut edge; no overlapping skirt or projecting lip.
const waistband=new THREE.Mesh(grid(skirtColumns,16,(u,row)=>{
 const panel=skirt.geometry.attributes.position,index=panel.count-1-skirtColumns+Math.round(u*skirtColumns);
 const p=new THREE.Vector3().fromBufferAttribute(panel,index);
 if(row===0)return p;
 const t=row*16,v=Math.min(1,t/13),turn=Math.min(1,Math.max(0,t-13));
 const inside=Math.max(0,(t-14)/2);
 const z=p.z-dressHull.centerZ,r=Math.hypot(p.x,z),nx=p.x/r,nz=z/r;
 const y=THREE.MathUtils.lerp(p.y,waistbandTop(nx,nz),v)+.0025*turn;
 // The stitched band leaves the last course of the pleat on its tangent.
 // It then curves over the hip and gradually takes up its wearing ease.
 const cut=r-seamThickness,below=fittedWaistRadius(p.y-.026,nx,nz);
 const continued=cut+(cut-below)*(y-p.y)/.026;
 const support=fittedWaistRadius(y,nx,nz);
 const alongSeam=THREE.MathUtils.lerp(Math.max(waistSupport(y,nx,nz)-.003,continued),support,smooth(.010,.051,y-p.y));
 // The bound top rolls back into its own facing. Keep the air gap where the cut stands off the skin.
 const ease=waistbandEase(nx,nz)*smooth(0,1,v);
 const thickness=seamThickness+.005*Math.sin(Math.PI*v)**2;
 const outer=alongSeam+ease+thickness-.006*turn;
 return new THREE.Vector3(nx*outer,y-.032*inside,dressHull.centerZ+nz*outer);
}),surfaceMaterial(common+skirtFabric+`
void main(){
 float y=min(1.,vUv.y*16./13.);
 float stitch=bell(y,.09,.013)+.58*bell(y,.92,.014);
 vec3 N=normalize(vNormal);
 vec3 dye=tailoredDye(vec2(vUv.x*12.,3.3+y*.38),vec3(.139,.145,.162));
 vec3 cloth=flannel(dye,vec2(vUv.x,1.+y*.15),N,.69,1.);
 cloth+=.018*stitch*(.65+.35*band(vUv.x*420.));
 cloth*=1.-.18*smoothstep(14./16.,1.,vUv.y);
 gl_FragColor=vec4(cloth,1.);
}`,skirtUniforms,{side:THREE.DoubleSide}));
body.add(waistband);
// Concentrate the front topology around the navel within the cropped torso.
function abdomenChart(u,v){
 const az=abdomenAzimuth(u);
 const below=navelHeight-.095,above=navelHeight+.115;
 let y;
 if(v<.23)y=THREE.MathUtils.lerp(lowerAbdomenY,below,v/.23);
 else if(v<.64)y=THREE.MathUtils.lerp(below,above,(v-.23)/.41);
 else y=THREE.MathUtils.lerp(above,torsoMeshTop,(v-.64)/.36);
 return [az,y];
}
const abdomenColumns=168,abdomenRows=100;
const abdomenGeometry=grid(abdomenColumns,abdomenRows,(u,v)=>{
 const [a,y]=abdomenChart(u,v),sn=Math.sin(a),cs=Math.cos(a);
 const {width,front:anterior,back}=torsoSection(y);
 const x=width*sn,pz=.5*((anterior+back)+(anterior-back)*cs),dy=y-navelHeight,dx=x-.085*dy;
 const front=smooth(.06,.89,cs),relief=smooth(lowerAbdomenY,navelHeight+.06,y);
 const ax=Math.abs(x),rise=smooth(-.115,.755,dy),belly=gauss(dy,.315,.48);
 const rectus=.025*gauss(ax,.12+.052*rise,.125+.030*rise)*belly;
 const midline=.0065*gauss(x,.004*Math.sin(5*y),.043)*gauss(dy,.365,.37);
 const tendinous=.007*gauss(dy,.475+.13*ax,.040)*gauss(ax,.16,.12);
 const oblique=.021*gauss(ax,.34+.12*rise,.128)*gauss(dy,.275,.39);
 const furrow=.009*gauss(ax,.265+.074*rise,.060)*gauss(dy,.325,.35);
 const abdominalPlane=.016*gauss(dy,.025,.29)*gauss(x,0,.28)+rectus-midline-tendinous+oblique-furrow;
 const pocketWidth=.015+.008*smooth(-.026,.021,dy);
 const hollow=.026*gauss(dx,0,.032)*gauss(dy,0,.049)
             +.023*gauss(dx,0,pocketWidth)*Math.exp(-Math.pow((dy-.005)/.029,4));
 const lidY=.026-.009*(dx/.030)**2+.07*dx;
 const hood=.010*gauss(dx,.001,.031)*gauss(dy,lidY,.0085);
 const lowerFold=.010*gauss(dx,-.002,.012)*gauss(dy,-.014,.014);
 return new THREE.Vector3(x,y,pz+front*(relief*abdominalPlane-hollow+hood+lowerFold));
});
// Retain metric texture density through the locally refined navel topology.
const bellyUv=abdomenGeometry.attributes.uv,bellyPosition=abdomenGeometry.attributes.position;
const contactDistance=new Float32Array(bellyUv.count);
for(let j=0;j<=abdomenRows;j++)for(let i=0;i<=abdomenColumns;i++){
 const [az,y]=abdomenChart(i/abdomenColumns,j/abdomenRows);
 const id=j*(abdomenColumns+1)+i,x=bellyPosition.getX(id),z=bellyPosition.getZ(id)-dressHull.centerZ;
 const radius=Math.hypot(x,z),nx=x/radius,nz=z/radius,top=waistbandTop(nx,nz);
 contactDistance[id]=bellyPosition.getY(id)-top;
 bellyUv.setXY(id,.5+az/TAU,(y-lowerAbdomenY)/1.72);
}
abdomenGeometry.setAttribute('heightAboveBand',new THREE.BufferAttribute(contactDistance,1));
const upperBody=new THREE.Mesh(abdomenGeometry,surfaceMaterial(common+skinLayers+torsoLight+`
uniform float navelY;
varying float beltDistance;
void main(){
 vec3 N=normalize(vNormal);
 float angle=(vUv.x-.5)*tau,front=smoothstep(.20,.90,cos(angle));
 float dy=vLocal.y-navelY,dx=vLocal.x-.085*dy;
 float hollow=bell(dx,0.,.021)*bell(dy,.004,.031)*front;
 float lidY=.026-.009*(dx/.030)*(dx/.030)+.07*dx;
 float innerFold=bell(dx,.001,.022)*bell(dy,lidY-.010,.0065)*front;
 float warmth=.13*front*bell(dy,.005,.27)+.26*hollow-.15*(1.-front);
 float golden=.15+.32*abs(sin(angle))+.16*bell(dy,-.115,.12);
 SkinLayer skin=sampleSkin(N,warmth,golden,-.016);
 skin.color-=vec3(.034,.056,.049)*hollow;
 vec3 color=illuminateSkin(skin,0.,1.-.26*hollow-.18*innerFold);
 float underCloth=mix(hemLight(vLocal),1.,smoothstep(-.072,-.008,beltDistance));
 gl_FragColor=vec4(lightTorso(color,skin.normal)*underCloth,1.);
}`,{...skinUniforms(5,.51,.31),edgeTexture:{value:edgeTexture},navelY:{value:navelHeight}}));
upperBody.material.vertexShader='attribute float heightAboveBand; varying float beltDistance;\n'+
 vertexShader.replace('vUv=uv;','vUv=uv; beltDistance=heightAboveBand;');
body.add(upperBody);
let standYaw=0;
function makeDrape(){
 // One simulation column per pleat landmark, joined across the back seam.
 const phases=folds.slice(0,-1).map(row=>row[0]),N=phases.length*18,M=18,count=N*(M+1);
 const rest=new Float32Array(count*3),pos=new Float32Array(rest.length),prev=new Float32Array(rest.length);
 const mobility=new Float32Array(count),hem=new Float32Array(count),clearance=new Float32Array(count);
 const airSpeed=new Float32Array(N),flowDelay=new Float32Array(N),exposure=new Float32Array(N);
 const leftNode=new Uint16Array(count),rightNode=new Uint16Array(count),upNode=new Uint16Array(count),downNode=new Uint16Array(count);
 const node=(i,j)=>j*N+(i+N)%N;
 for(let j=0;j<=M;j++)for(let i=0;i<N;i++){
  const id=node(i,j),u=(Math.floor(i/phases.length)+phases[i%phases.length])/18,v=j/M;
  fittedPleat(u,v).toArray(rest,3*id);
  mobility[id]=clamp((.97-v)*7,0,1);hem[id]=Math.pow(1-v,1.27);
  clearance[id]=.016*foldDepth(phases[i%phases.length])*pleating(v);
  leftNode[id]=3*node(i-1,j);rightNode[id]=3*node(i+1,j);
  upNode[id]=3*node(i,Math.min(M,j+1));downNode[id]=3*node(i,Math.max(0,j-1));

 }
 // Unequal panel widths carry different cloth masses. The folded, stitched hem
 // carries extra weight per unit area, which also reduces its response to air pressure.
 const area=new Float32Array(count),airResponse=new Float32Array(count);
 let totalArea=0;
 for(let a=0;a<count;a++){
  const l=leftNode[a],r=rightNode[a],u=upNode[a],d=downNode[a];
  const tx=rest[r]-rest[l],ty=rest[r+1]-rest[l+1],tz=rest[r+2]-rest[l+2];
  const sx=rest[u]-rest[d],sy=rest[u+1]-rest[d+1],sz=rest[u+2]-rest[d+2];
  area[a]=.25*Math.hypot(ty*sz-tz*sy,tz*sx-tx*sz,tx*sy-ty*sx);
  totalArea+=area[a];
 }
 const meanArea=totalArea/count;
 for(let a=0;a<count;a++){
  const row=Math.floor(a/N);
  airResponse[a]=1/(1.22+.93*Math.exp(-row/1.35));
  mobility[a]*=clamp(meanArea/Math.max(.00001,area[a]),.55,1.32)*airResponse[a];
 }
 pos.set(rest);prev.set(rest);
 const pairs=[],lengths=[],strengths=[];
 function link(a,b,strength){
  pairs.push(a,b);strengths.push(strength);
  const i=3*a,j=3*b;lengths.push(Math.hypot(rest[i]-rest[j],rest[i+1]-rest[j+1],rest[i+2]-rest[j+2]));
 }
 for(let j=0;j<=M;j++)for(let i=0;i<N;i++){
  const a=node(i,j);
  link(a,node(i+1,j),.86);link(a,node(i+2,j),.21);
  // Pleat-memory ties across a whole fold are deliberately softer than the yarn.
  link(a,node(i+phases.length,j),.042);
  if(j<M){
   link(a,node(i,j+1),.95);link(a,node(i+1,j+1),.38);link(a,node(i-1,j+1),.38);
  }
  if(j<M-1)link(a,node(i,j+2),.35);
 }
 const edges=new Uint16Array(pairs),restLength=new Float32Array(lengths),stiffness=new Float32Array(strengths);
 const diagonal=new Uint8Array(restLength.length);
 for(let e=0;e<diagonal.length;e++){
  const a=edges[2*e],b=edges[2*e+1];diagonal[e]=a%N!==b%N&&Math.floor(a/N)!==Math.floor(b/N)?1:0;
 }
 const geom=skirt.geometry,attr=geom.attributes.position,renderRest=attr.array.slice(),uv=geom.attributes.uv;
 const ids=new Uint16Array(attr.count*4),weights=new Float32Array(ids.length),renderClearance=new Float32Array(attr.count);
 for(let id=0;id<attr.count;id++){
  const across=uv.getX(id)*18,sector=Math.min(17,Math.floor(across)),phase=across-sector;
  renderClearance[id]=.016*foldDepth(phase)*pleating(uv.getY(id));
  let k=0;while(k+1<phases.length&&phases[k+1]<phase)k++;
  const fx=(phase-phases[k])/((phases[k+1]??1)-phases[k]);
  const fy=uv.getY(id)*M,j=Math.min(M-1,Math.floor(fy)),t=fy-j,col=sector*phases.length+k;
  ids.set([node(col,j),node(col+1,j),node(col,j+1),node(col+1,j+1)],id*4);
  weights.set([(1-fx)*(1-t),fx*(1-t),(1-fx)*t,fx*t],id*4);
 }
 attr.setUsage(THREE.DynamicDrawUsage);
 let pinch=null,awake=3.1,dirty=true,calmPose=null,sampleLoad=false;
 const gustPeriod=2;
 let lastGust=-1,lastWindYaw=NaN;
 const windLocal=new THREE.Vector3(),worldToBody=body.quaternion.clone().invert();
 // Compact gust envelope. Its front reaches successive pleats at different times;
 // outside this interval the air is still and moving cloth still experiences drag.
 function updateAir(time,strength){
  const phase=time%gustPeriod;
  if(!strength||phase>1.24)return false;
  const cycle=Math.floor(time/gustPeriod);
  if(cycle!==lastGust||standYaw!==lastWindYaw){
   lastGust=cycle;lastWindYaw=standYaw;
   const heading=.43+.49*Math.sin(cycle*2.39)+.14*Math.sin(cycle*.81);
   const direction=heading-standYaw;
   windLocal.set(Math.cos(direction),0,Math.sin(direction)).applyQuaternion(worldToBody);
   for(let i=0;i<N;i++){
    const x=rest[i*3],z=rest[i*3+2]-dressHull.centerZ,along=windLocal.x*x+windLocal.z*z;
    flowDelay[i]=.09*(along+1.25);
    exposure[i]=.81-.19*along/Math.hypot(x,z);
   }
  }
  let peak=0;
  for(let i=0;i<N;i++){
   const t=phase-flowDelay[i];
   const envelope=smooth(0,.20,t)*(1-smooth(.51,.94,t));
   const variation=1+.115*Math.sin(4.9*t+.65*Math.cos(i/N*TAU))+.055*Math.sin(8.3*t+i/N*TAU*2);
   airSpeed[i]=(4.58+.12*Math.sin(cycle*1.37))*strength*envelope*variation*exposure[i];peak=Math.max(peak,airSpeed[i]);
  }
  return peak>.00001;
 }
 function begin(hit,testing=false){
  const point=body.worldToLocal(hit.point.clone());
  const anchor=new THREE.Vector3(),pins=[];
  const tri=[hit.face.a,hit.face.b,hit.face.c];
  const corners=tri.map(id=>new THREE.Vector3().fromBufferAttribute(attr,id));
  const bary=new THREE.Vector3();THREE.Triangle.getBarycoord(point,...corners,bary);
  const attachment=new Map();
  tri.forEach((id,k)=>{for(let q=0;q<4;q++){
   const n=ids[4*id+q],w=bary.getComponent(k)*weights[4*id+q];
   attachment.set(n,(attachment.get(n)||0)+w);
  }});
  for(const [a,w] of attachment)anchor.addScaledVector(new THREE.Vector3().fromArray(pos,3*a),w);
  let nearest=0,best=Infinity;
  for(let a=0;a<count;a++){
   const k=a*3,dx=pos[k]-anchor.x,dy=pos[k+1]-anchor.y,dz=pos[k+2]-anchor.z;
   const dist=dx*dx+dy*dy+dz*dz;
   if(dist<best){best=dist;nearest=a;}
   if(dist<.11*.11&&mobility[a]>0)pins.push({a,x:pos[k],y:pos[k+1],z:pos[k+2],w:.62*Math.exp(-dist/.0048)});
  }
  if(!pins.length){const a=nearest,k=a*3;pins.push({a,x:pos[k],y:pos[k+1],z:pos[k+2],w:.7});}
  pinch={tri,bary,point,pins,delta:new THREE.Vector3(),world:hit.point.clone()};
  if(testing){
   const uv=geom.attributes.uv,du=uv.getX(tri[1])-uv.getX(tri[0]),dv=uv.getX(tri[2])-uv.getX(tri[0]);
   const e1=corners[1].clone().sub(corners[0]),e2=corners[2].clone().sub(corners[0]);
   const normal=e1.clone().cross(e2).normalize();
   const warp=e2.clone().multiplyScalar(du).addScaledVector(e1,-dv).normalize();
   if(normal.dot(new THREE.Vector3(point.x,0,point.z-dressHull.centerZ))<0)normal.negate();
   pinch.weave={warp,weft:warp.clone().cross(normal).normalize(),normal,free:Math.pow(1-clamp(hit.uv.y,0,1),.73)};
  }
  sampleLoad=testing;awake=2.5;return pinch;
 }
 function pinPosition(out){
  out.set(0,0,0);
  for(let k=0;k<3;k++){
   const i=pinch.tri[k],w=pinch.bary.getComponent(k);
   out.x+=attr.getX(i)*w;out.y+=attr.getY(i)*w;out.z+=attr.getZ(i)*w;
  }
  return body.localToWorld(out);
 }
 function collide(buf,i,pad){
  const x=buf[i],z=buf[i+2]-dressHull.centerZ,r=Math.sqrt(x*x+z*z);
  const y=buf[i+1],padding=pad+(seamThickness-pad)*waistFit(y);
  const radius=dressHull.sample(x,y,buf[i+2])+padding;
  if(r<radius&&r>1e-6){const s=radius/r;buf[i]=x*s;buf[i+2]=dressHull.centerZ+z*s;}
 }
 // In the body frame a manual horizontal orbit turns the support beneath the cloth.
 // Re-express both Verlet samples in the new frame: their difference is the
 // inertial velocity, including when the turn stops or reverses.
 const vertical=new THREE.Vector3(0,1,0).applyQuaternion(worldToBody);
 const turnMatrix=new THREE.Matrix4(),axisPoint=new THREE.Vector3(0,hipLandmark,dressCenterZ);
 function rotateSample(a,i,m){
  const x=a[i]-axisPoint.x,y=a[i+1]-axisPoint.y,z=a[i+2]-axisPoint.z;
  a[i]=axisPoint.x+m[0]*x+m[4]*y+m[8]*z;
  a[i+1]=axisPoint.y+m[1]*x+m[5]*y+m[9]*z;
  a[i+2]=axisPoint.z+m[2]*x+m[6]*y+m[10]*z;
 }
 function step(dt,stocking,windTime,windStrength,turn=0){
  standYaw+=turn;
  const windy=updateAir(windTime,windStrength),rotating=Math.abs(turn)>1e-9,forced=windy||rotating||pinch||stocking;
  if(rotating){
   turnMatrix.makeRotationAxis(vertical,turn);
   for(let a=0;a<count;a++)if(mobility[a]){
    rotateSample(pos,3*a,turnMatrix.elements);rotateSample(prev,3*a,turnMatrix.elements);
   }
  }
  if(pinch||stocking||rotating)awake=3.10;
  else if(windy)awake=Math.max(awake,.80);
  if(awake<=0){sampleLoad=false;return;}
  awake-=dt;dirty=true;
  const clothProfile=skirtResponse[fabric.skirt];
  // Model coordinates are scaled to 0.20 m per unit. Air load divided by
  // panel mass gives acceleration independently of triangle tessellation.
  const metres=.20,gravity=-9.80665/metres,pressureScale=.5*1.225*1.15*metres/(clothProfile.gsm*.001);
  const shearYield=sampleLoad ? .25*clothProfile.stretch/clothProfile.coupling:0;
  const damping=Math.exp(-dt*(pinch?4.3:3.85)*clothProfile.damp/.87);
  for(let a=0;a<count;a++){
   if(!mobility[a])continue;
   const i=a*3,h=hem[a],memory=(3.8+12.2*(1-h)*(1-h))*clothProfile.coupling;
   let fx=gravity*vertical.x,fy=gravity*vertical.y,fz=gravity*vertical.z;
   const speed=windy?airSpeed[a%N]:0;
   {
    const l=leftNode[a],r=rightNode[a],u=upNode[a],d=downNode[a];
    const tx=pos[r]-pos[l],ty=pos[r+1]-pos[l+1],tz=pos[r+2]-pos[l+2];
    const sx=pos[u]-pos[d],sy=pos[u+1]-pos[d+1],sz=pos[u+2]-pos[d+2];
    let nx=ty*sz-tz*sy,ny=tz*sx-tx*sz,nz=tx*sy-ty*sx;
    const inv=1/Math.max(.00001,Math.hypot(nx,ny,nz));nx*=inv;ny*=inv;nz*=inv;
    const updraft=.20+.56*h;
    const ax=(windLocal.x+updraft*vertical.x)*speed-(pos[i]-prev[i])/dt;
    const ay=(windLocal.y+updraft*vertical.y)*speed-(pos[i+1]-prev[i+1])/dt;
    const az=(windLocal.z+updraft*vertical.z)*speed-(pos[i+2]-prev[i+2])/dt;
    const normalSpeed=ax*nx+ay*ny+az*nz;
    const massFactor=airResponse[a]*pressureScale;
    const normalDrag=massFactor*Math.abs(normalSpeed),skinDrag=.035*massFactor*Math.hypot(ax,ay,az);
    const pressure=normalDrag*normalSpeed/(1+dt*normalDrag),friction=skinDrag/(1+dt*skinDrag);
    fx+=pressure*nx+friction*(ax-normalSpeed*nx);
    fy+=pressure*ny+friction*(ay-normalSpeed*ny);
    fz+=pressure*nz+friction*(az-normalSpeed*nz);
   }
   if(stocking?.held){
    const d=stocking.target,o=stocking.origin,dx=rest[i]-o.x,dz=rest[i+2]-o.z;
    const reach=smooth(2.08,Math.max(2.45,rest[i+1]-.12),o.y);
    const influence=reach*h*Math.exp(-(dx*dx+dz*dz)/.52);
    fx+=40*influence*d.x;fz+=40*influence*d.z;
    fy+=influence*(24*d.y+9*Math.hypot(d.x,d.z));
   }
   for(let k=0;k<3;k++){
    const index=i+k,current=pos[index],velocity=(current-prev[index])*damping;
    const crease=calmPose?(calmPose[index]-current)*(4.5+2.5*(1-h)):0;
    const accel=(rest[index]-current)*memory+crease+(k===0?fx:k===1?fy:fz);
    pos[index]=current+velocity+accel*dt*dt;prev[index]=current;
   }
  }
  // Position-based length, shear and bend solves. Reverse traversal to avoid a seam bias.
  for(let iteration=0;iteration<3;iteration++){
   const reverse=iteration%2===1;
   for(let q=0;q<restLength.length;q++){
    const e=reverse?restLength.length-1-q:q,a=edges[2*e],b=edges[2*e+1],w=mobility[a]+mobility[b];if(w===0)continue;
    const i=3*a,k=3*b,dx=pos[k]-pos[i],dy=pos[k+1]-pos[i+1],dz=pos[k+2]-pos[i+2];
    const len=Math.sqrt(dx*dx+dy*dy+dz*dz);if(len<1e-6)continue;
    const corr=(len-restLength[e])/len*Math.min(.99,stiffness[e]*clothProfile.coupling*(1-diagonal[e]*shearYield))/w,wa=corr*mobility[a],wb=corr*mobility[b];
    pos[i]+=wa*dx;pos[i+1]+=wa*dy;pos[i+2]+=wa*dz;
    pos[k]-=wb*dx;pos[k+1]-=wb*dy;pos[k+2]-=wb*dz;
   }
   if(pinch){const d=pinch.delta;for(const p of pinch.pins){
    const i=3*p.a,w=p.w*mobility[p.a];
    pos[i]+=(p.x+d.x-pos[i])*w;pos[i+1]+=(p.y+d.y-pos[i+1])*w;pos[i+2]+=(p.z+d.z-pos[i+2])*w;
   }}
   for(let a=0;a<count;a++)if(mobility[a])collide(pos,a*3,.021+clearance[a]);
  }
  // In the quiet tail, the pressed pleats recover their gravity-loaded equilibrium.
  // Blend the previous positions as well, preserving the remaining swing velocity.
  if(calmPose&&!forced&&awake<.24){
   const remaining=smooth(0,.24,awake),previous=smooth(0,.24,awake+dt);
   const mix=1-remaining/Math.max(1e-9,previous);
   for(let i=0;i<pos.length;i++){
    pos[i]+=(calmPose[i]-pos[i])*mix;
    prev[i]+=(calmPose[i]-prev[i])*mix;
   }
  }
 }
 // Keep successive pleat faces in circumferential order. A common height-dependent
 // twist carries the hem motion up the panel without flipping its folded edges.
 const hemSegments=skirtColumns,rowWidth=hemSegments+1;
 const hemAngles=new Float64Array(rowWidth),waistAngles=new Float64Array(rowWidth);
 const panelAngles=new Float64Array(attr.count);
 const azimuth=(x,z)=>Math.atan2(x,z-dressHull.centerZ);
 function unwrap(value,near){return value+TAU*Math.round((near-value)/TAU);}
 for(let col=0;col<=hemSegments;col++){
  const k=(attr.count-rowWidth+col)*3;
  waistAngles[col]=unwrap(azimuth(renderRest[k],renderRest[k+2]),col/hemSegments*TAU);
 }
 function separatePanels(arr){
  for(let col=0;col<hemSegments;col++){
   const k=3*col;hemAngles[col]=unwrap(azimuth(arr[k],arr[k+2]),waistAngles[col]);
  }
  // Pairwise contacts wrap across the back seam just like the yarn constraints.
  for(let pass=0;pass<6;pass++)for(let col=0;col<hemSegments;col++){
   const next=(col+1)%hemSegments,turn=next===0?TAU:0;
   const space=Math.max(.0035,.32*(waistAngles[col+1]-waistAngles[col]));
   const overlap=space-(hemAngles[next]+turn-hemAngles[col]);
   if(overlap>0){hemAngles[col]-=overlap*.5;hemAngles[next]+=overlap*.5;}
  }
  const end=hemAngles[0]+TAU;
  for(let col=1;col<hemSegments;col++)
   hemAngles[col]=clamp(hemAngles[col],hemAngles[col-1]+.0035,end-(hemSegments-col)*.0035);
  hemAngles[hemSegments]=end;
  const waist=attr.count-rowWidth;
  for(let col=0;col<=hemSegments;col++){
   const top=waist+col,seam=3*top,seamY=renderRest[seam+1];
   arr[seam]=renderRest[seam];arr[seam+1]=seamY;arr[seam+2]=renderRest[seam+2];
   panelAngles[top]=waistAngles[col];let ceiling=seamY-.003;
   for(let v=top-rowWidth;v>=0;v-=rowWidth){
    const y=Math.min(arr[3*v+1],ceiling);arr[3*v+1]=y;ceiling=y-.003;
    panelAngles[v]=hemAngles[col]+(waistAngles[col]-hemAngles[col])*smooth(2.96,seamY,y);
   }
  }
  // Under a rapid reversal, a pleat can run out of clearance. Limit the common
  // twist by each panel's angular gap and signed area in (azimuth, height).
  // These constraints vary linearly with twist, so their exact admissible
  // fraction preserves the winding and distributes contact across the fold.
  let fraction=1;
  function allow(rest,solved){
   if(solved<.12*rest)fraction=Math.min(fraction,.88*rest/(rest-solved));
  }
  for(let row=0;row<waist;row+=rowWidth)for(let col=0;col<hemSegments;col++){
   const a=row+col,b=a+1,d=a+rowWidth,c=d+1,gap=waistAngles[col+1]-waistAngles[col];
   const ab=panelAngles[b]-panelAngles[a],ac=panelAngles[c]-panelAngles[a],ad=panelAngles[d]-panelAngles[a];
   const ya=arr[3*a+1],yb=arr[3*b+1],yc=arr[3*c+1],yd=arr[3*d+1];
   allow(gap,ab);
   allow(gap*(yc-yb),ab*(yc-ya)-ac*(yb-ya));
   allow(gap*(yd-ya),ac*(yd-ya)-ad*(yc-ya));
  }
  for(let row=0;row<waist;row+=rowWidth)for(let col=0;col<=hemSegments;col++){
   const v=row+col,k=3*v,angle=waistAngles[col]+fraction*(panelAngles[v]-waistAngles[col]);
   const radius=Math.hypot(arr[k],arr[k+2]-dressHull.centerZ);
   arr[k]=Math.sin(angle)*radius;arr[k+2]=dressHull.centerZ+Math.cos(angle)*radius;
   collide(arr,k,.016+renderClearance[v]);
  }
 }
 function flush(){
  if(!dirty)return;dirty=false;
  const arr=attr.array;
  for(let a=0;a<attr.count;a++){
   const i=3*a;let x=renderRest[i],y=renderRest[i+1],z=renderRest[i+2];
   for(let q=0;q<4;q++){const j=ids[4*a+q]*3,w=weights[4*a+q];
    x+=(pos[j]-rest[j])*w;y+=(pos[j+1]-rest[j+1])*w;z+=(pos[j+2]-rest[j+2])*w;
   }
   arr[i]=x;arr[i+1]=y;arr[i+2]=z;
  }
  separatePanels(arr);
  attr.needsUpdate=true;geom.computeVertexNormals();closeNormalSeam(geom,skirtColumns,skirtRows);
  geom.computeBoundingSphere();updateHemFacing(attr);updateEdgeShadow(attr,skirtColumns);
 }
 // Pre-drape under gravity once. The first displayed frame and subsequent calm
 // periods share that weighted shape, including the hem's sag between supports.
 for(let i=0;i<208;i++)step(1/90,null,0,0);
 calmPose=pos.slice();awake=0;dirty=true;
 function reset(){pinch=null;sampleLoad=false;pos.set(calmPose);prev.set(calmPose);awake=0;dirty=true;}
 flush();
 return {begin,step,flush,reset,pinPosition,get pinch(){return pinch;},get active(){return awake>0;},release(){if(pinch)awake=3.10;pinch=null;}};
}
let drape=makeDrape();
function refitSkirt(){
 const g=skirt.geometry,p=g.attributes.position;
 for(let j=0;j<=skirtRows;j++)for(let i=0;i<=skirtColumns;i++){
  fittedPleat(i/skirtColumns,j/skirtRows).toArray(p.array,3*(j*(skirtColumns+1)+i));
 }
 drape=makeDrape();
}

// Unloaded skin relaxes a little inside an opening. The stretched stitches at its
// perimeter sit higher, on their own mesh, so a grazing view has real parallax.
const reliefWidth=256,reliefHeight=384;
const reliefCanvas=document.createElement('canvas');
reliefCanvas.width=reliefWidth;reliefCanvas.height=reliefHeight;
const reliefContext=reliefCanvas.getContext('2d',{willReadFrequently:true});
function openingField(mask){
 const W=reliefWidth,H=reliefHeight;
 reliefContext.drawImage(mask,0,0,W,H);
 const pixels=reliefContext.getImageData(0,0,W,H).data,field=new Float32Array(W*H);
 for(let i=0;i<field.length;i++){
  const lost=1-pixels[4*i+1]/255;field[i]=lost*lost;
 }
 // The stocking wraps at the rear seam. Filter horizontally with periodic boundaries.
 const temp=new Float32Array(field.length);
 for(const radius of [2,3,3]){
  const n=2*radius+1;
  for(let y=0;y<H;y++){
   const row=y*W;let sum=0;
   for(let j=-radius;j<=radius;j++)sum+=field[row+(j+W)%W];
   for(let x=0;x<W;x++){
    temp[row+x]=sum/n;sum+=field[row+(x+radius+1)%W]-field[row+(x-radius+W)%W];
   }
  }
  for(let x=0;x<W;x++){
   let sum=0;
   for(let j=-radius;j<=radius;j++)sum+=temp[Math.max(0,j)*W+x];
   for(let y=0;y<H;y++){
    field[y*W+x]=sum/n;
    sum+=temp[Math.min(H-1,y+radius+1)*W+x]-temp[Math.max(0,y-radius)*W+x];
   }
  }
 }
 return field;
}
function openAt(field,u,v){
 if(!field)return 0;
 const W=reliefWidth,H=reliefHeight;
 const x=(u-Math.floor(u))*W-.5,y=clamp((1-v)*H-.5,0,H-1);
 const col=Math.floor(x),row=Math.floor(y),i=(col+W)%W,k=(i+1)%W;
 const fx=x-col,fy=y-row,a=row*W,b=Math.min(row+1,H-1)*W;
 const top=field[a+i]+(field[a+k]-field[a+i])*fx;
 return clamp(top+(field[b+i]+(field[b+k]-field[b+i])*fx-top)*fy,0,1);
}
function updateTearRelief(leg){
 const field=leg.holes.length?openingField(leg.mask):null;
 const skin=leg.skin.geometry,cloth=leg.cloth.geometry,visible=cloth.attributes.position.array;
 const p=skin.attributes.position.array,uv=cloth.attributes.uv;
 for(let row=0;row<=leg.V;row++){
  const v=row/leg.V;
  for(let col=0;col<=leg.U;col++){
   const id=row*(leg.U+1)+col,k=3*id;
   // Only the fitted leg has a matching skin vertex. The sewn rise spans
   // the briefs and must not emboss its damage into the inner garment.
   const contact=smooth(0,.16,v*torsoHeight)*(1-smooth(2.94,3.10,v*torsoHeight));
   const open=contact*openAt(field,uv.getX(id),uv.getY(id));
   const rx=leg.baseCloth[k]-leg.baseSkin[k],rz=leg.baseCloth[k+2]-leg.baseSkin[k+2];
   const radius=Math.hypot(rx,rz)||1,skinRise=.010*open;
   const looseEdge=.012*4*open*(1-open);
   leg.calmSkin[k]=leg.baseSkin[k]+skinRise*rx/radius;leg.calmSkin[k+2]=leg.baseSkin[k+2]+skinRise*rz/radius;
   const travel=leg.poseRows[row],dx=travel[0]*leg.poseAmount,dz=travel[1]*leg.poseAmount;
   p[k]=leg.calmSkin[k]+dx;p[k+2]=leg.calmSkin[k+2]+dz;
   for(const offset of [0,2]){
    const d=(offset===0?rx:rz)/radius;
    leg.calmRest[k+offset]=leg.baseCloth[k+offset]+d*(skinRise+looseEdge);
    const rest=leg.calmRest[k+offset]+(offset===0?dx:dz);
    visible[k+offset]+=rest-leg.rest[k+offset];leg.rest[k+offset]=rest;
   }
  }
 }
 for(const geom of [skin,cloth]){
  geom.attributes.position.needsUpdate=true;geom.computeVertexNormals();
  closeNormalSeam(geom,leg.U,leg.V);geom.computeBoundingSphere();
 }
 for(let j=0;j<leg.colliders.length;j++){
  const row=leg.colliders[j],v=j/(leg.colliders.length-1);
  const contact=smooth(0,.16,v*torsoHeight)*(1-smooth(2.94,3.10,v*torsoHeight));
  for(let k=0;k<row.radial.length;k++)row.radial[k]=row.base[k]+.010*contact*openAt(field,row.u[k],v);
 }
 joinKnitNormals(joinedStitches);
}
// Render the actual damaged yarn from the softbox's direction. Sampling the depth
// and coverage separately preserves partial transmission through fine surviving strands.
function makeYarnShadows(){
 const size=1024;
 const makeTarget=()=>new THREE.WebGLRenderTarget(size,size,{minFilter:THREE.NearestFilter,magFilter:THREE.NearestFilter,
  depthTexture:new THREE.DepthTexture(size,size,THREE.UnsignedIntType),generateMipmaps:false});
 const maps=[];
 const eye=new THREE.OrthographicCamera(-3.0,3.0,3.0,-3.0,.25,9);
 const matrix=new THREE.Matrix4(),direction=new THREE.Vector3(),last=new THREE.Vector3(0,0,0);
 const inverseBody=new THREE.Quaternion(),focus=new THREE.Vector3(0,1.38,0);
 const versions=legs.map(()=>[]);let lastContact=-1;
 for(const foot of footParts){
  const leg=foot.leg,target=makeTarget(),casters=new THREE.Scene();
  const {patterned,denier,yarnTile,yarnRepeat}=leg.uniforms;
  const m=new THREE.ShaderMaterial({uniforms:{...contactUniforms,coverage:{value:leg.texture},patterned,denier,yarnTile,yarnRepeat},side:THREE.DoubleSide,
   vertexShader:touchFunctions+'attribute float stretch; attribute vec3 riseWeave; varying float extension; varying vec3 riseChart; varying vec2 yarnUv,yarnCourse; void main(){extension=stretch; riseChart=riseWeave; yarnUv=yarnCourse=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position+displaced(position,normal,1.),1.);}',
   fragmentShader:openWeave+`varying float extension; varying vec2 yarnUv,yarnCourse; uniform sampler2D coverage;
   void main(){
    float a=texture2D(coverage,yarnUv).r;if(a<.018)discard;
    vec2 stepUv=vec2(5./1024.,5./1536.);
    float neighbor=min(min(texture2D(coverage,yarnUv+vec2(stepUv.x,0.)).g,texture2D(coverage,yarnUv-vec2(stepUv.x,0.)).g),
                       min(texture2D(coverage,yarnUv+vec2(0.,stepUv.y)).g,texture2D(coverage,yarnUv-vec2(0.,stepUv.y)).g));
    float frayed=a*(1.-smoothstep(.06,.76,neighbor));
    float retained=fiberRetention(extension);
    float fiber=patterned>.5?openCoverage(yarnCourse):1.;
    gl_FragColor=vec4(vec2(a*fiber,frayed*mix(fiber,1.,.24))*mix(retained,sqrt(retained),patterned*.40),0.,1.);
   }`});
  const caster=new THREE.Mesh(leg.cloth.geometry,m);caster.frustumCulled=false;casters.add(caster);
  const footMat=new THREE.ShaderMaterial({side:m.side,uniforms:{...m.uniforms,coverage:{value:foot.texture}},
   vertexShader:'attribute float footCourse;\n'+m.vertexShader.replace('yarnUv=yarnCourse=uv;', 'yarnUv=uv;yarnCourse=vec2(uv.x,footCourse);')
    .replace('extension=stretch;', 'extension=stretch+4.8*length(footLift(position,normal));').replace('displaced(position,normal,1.)','displaced(position,normal,3.)'),
   fragmentShader:m.fragmentShader.replace('5./1024.,5./1536.','5./768.,5./640.')});
  casters.add(new THREE.Mesh(foot.cloth.geometry,footMat));maps.push({target,casters,footMat});
  const shadow={yarnLightMatrix:{value:matrix},yarnDepth:{value:target.depthTexture},yarnCoverage:{value:target.texture}};
  for(const mesh of [leg.skin,foot.skin])Object.assign(mesh.material.uniforms,shadow);
 }
 return function renderShadow(){
  direction.set(-.73,.52,.87).normalize().applyQuaternion(inverseBody.copy(body.quaternion).invert());
  let changed=direction.distanceToSquared(last)>.000018||lastContact!==contactClock;lastContact=contactClock;
  for(let i=0;i<legs.length;i++){
   const foot=footParts[i],leg=foot.leg,stamp=[leg.cloth.geometry.attributes.position.version,leg.texture.version,foot.texture.version,fabric.color,fabric.denier];
   if(stamp.some((v,j)=>v!==versions[i][j])){changed=true;versions[i]=stamp;}
   maps[i].footMat.uniforms.toePull=foot.cloth.material.uniforms.toePull;
  }
  if(!changed)return;
  last.copy(direction);eye.position.copy(focus).addScaledVector(direction,5);eye.lookAt(focus);eye.updateMatrixWorld();
  matrix.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse);
  for(const {target,casters} of maps){renderer.setRenderTarget(target);renderer.render(casters,eye);}
  renderer.setRenderTarget(null);
 };
}
// Anatomical foot geometry and colour map adapted from the CC0 MakeHuman system assets.
 // footData lives in ./data/foot-data.js (loaded before this script).
function unpackFoot(s,Type){const bytes=Uint8Array.from(atob(s),c=>c.charCodeAt(0));return new Type(bytes.buffer);}
const rawFoot=unpackFoot(footData.skin,Int16Array),rawShoe=unpackFoot(footData.rings,Int16Array),rawFootUv=unpackFoot(footData.uv,Uint16Array),rawAO=unpackFoot(footData.ao,Uint8Array),footIndex=unpackFoot(footData.idx,Uint16Array);
const footPhoto=new THREE.TextureLoader().load(footData.photo);footPhoto.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
function ankleSample(attribute,u,row=0){
 const along=(u-Math.floor(u))*legColumns,col=Math.floor(along),i=row*(legColumns+1)+col;
 return new THREE.Vector3().fromBufferAttribute(attribute,i).lerp(new THREE.Vector3().fromBufferAttribute(attribute,i+1),along-col);
}
function footAzimuth(x,z,side){
 return .5+Math.atan2(side*(x-footData.center[0])/footData.axes[0],(z-footData.center[1])/footData.axes[1])/TAU;
}
function footPoint(x,y,z,side,cloth,courseU){
 const h=(y-footData.cut)*.53,dx=x-footData.center[0],dz=z-footData.center[1],c=legCenter(0,side);
 const a=side*.085*(1-smooth(-.56,-.04,h));
 const shapeZ=(z+.10)/2.12;const xx=side*dx*.55*(1.-.042*gauss(shapeZ,.44,.25)),zz=dz*.565*(1.+.023*smooth(.58,.90,shapeZ));
 const p=new THREE.Vector3(c.x+Math.cos(a)*xx+Math.sin(a)*zz,h+stanceHeight(0,side),c.z-Math.sin(a)*xx+Math.cos(a)*zz);
 const fz=(z+.10)/2.12,fx=(x-1.30)/.88;
 const soleZone=1.-smooth(-.51,-.33,h);
 p.y+=soleZone*(.078*gauss(fz,.40,.19)*gauss(fx,.10,.43)-.016*gauss(fz,.66,.12)*gauss(fx,.48,.42)-.018*gauss(fz,.14,.15)*gauss(fx,.40,.32));
 const blend=smooth(-.225,-.0003,h);
 if(blend>0){
  const u=courseU??footAzimuth(x,z,side);
  const leg=legs[side<0?0:1],pos=(cloth?leg.cloth:leg.skin).geometry.attributes.position;
  const collar=ankleSample(pos,u),up=ankleSample(pos,u,1).sub(collar);
  collar.addScaledVector(up,h/up.y);p.lerp(collar,blend);
 }
 return p;
}
// Sample both charts before crossfading them so microscopic skin detail does not stretch into bands at the ankle.
const plantarLayer=skinLayers.slice(skinLayers.indexOf('SkinLayer skinAtUV('),skinLayers.indexOf('SkinLayer sampleSkin('))
 .replace('SkinLayer skinAtUV(', 'SkinLayer skinAtFoot(')
 .replace('vec2 coord=vec2(u*tiles,vLocal.y*1.55)+offset;', 'vec2 planar=vec2(plantar.x*.74+.12*plantar.y,plantar.y*1.55);vec2 coord=planar+offset;')
 .replace('vec2 wide=vec2(u,vLocal.y*.61)+offset*.37;', 'vec2 wide=planar*.37+offset*.37;');
const footFragment=common+'uniform float ankleY; uniform vec2 footOrigin; varying vec3 footBind; varying vec4 plantar;\n'+skinLayers+plantarLayer+legSkinLight+`
uniform sampler2D footPhoto;
void nailBed(vec2 f,vec2 center,vec2 halfSize,float turn,inout vec2 nearest){
 vec2 q=f-center;q.x-=turn*q.y;q/=halfSize;float outline=pow(pow(abs(q.x),3.)+pow(abs(q.y),3.),1./3.);
 if(outline<nearest.x)nearest=vec2(outline,q.y);
}
void main(){
 vec3 N=normalize(vNormal);float sole=smoothstep(.02,.82,plantar.z);
 vec2 f=plantar.xy;
 float heel=exp(-dot((f-vec2(.41,.14))*vec2(3.0,6.2),(f-vec2(.41,.14))*vec2(3.0,6.2)));
 float ball=exp(-pow((f.y-.67)*6.8,2.));
 float pad=sole*clamp(.84*heel+.66*ball+.72*smoothstep(.76,.93,f.y),0.,1.);
 vec3 photograph=texture2D(footPhoto,vUv).rgb;
 float depth=1.-smoothstep(-.20,-.028,footBind.y-ankleY);
 float chart=.5+atan((footBind.x-footOrigin.x)/.15,(footBind.z-footOrigin.y)/.17)/tau;
 SkinLayer s=skinAtFoot(N,.10+.52*pad,.19,.04*pad,chart,3.,skinOffset);
 vec3 detail=photograph-vec3(.81,.63,.55);
 s.color+=depth*(.45*detail+.11*vec3(dot(detail,vec3(.28,.56,.16))));
 s.color=mix(s.color,s.color*vec3(1.014,.980,.955)+vec3(.012,.006,.004),pad);
 float medial=exp(-pow((f.x-.14)/.48,2.));
 float instep=exp(-pow((f.y-.43)/.23,2.))*medial;
 float heelPad=heel*sole,forePad=ball*sole;
 s.color+=sole*(vec3(.024,.024,.013)*instep+vec3(.026,-.018,-.013)*(heelPad+forePad*.70));
 float toeBase=.759+.058*(1.-f.x)+.020*sin(f.x*11.5);
 float folds=exp(-pow((f.y-toeBase)/.0085,2.))+.43*exp(-pow((f.y-toeBase+.023)/.010,2.));
 float archGrooves=0.;
 for(int k=0;k<7;k++){float j=float(k);float path=.36+.035*j+.031*sin(f.x*3.7+j*.33)+.07*(f.x-.30)*(f.x-.30);
  archGrooves+=exp(-pow((f.y-path)/.0036,2.))*exp(-pow((f.x-(.19+.032*j))/.30,2.));}
 s.color-=sole*(vec3(.040,.045,.041)*folds+vec3(.021,.024,.021)*archGrooves);
 float arch=sin(10.*f.y+1.2*f.x)+.42*sin(28.*f.y-4.*f.x)+.2*sin(58.*f.y+4.*f.x);
 float creases=pow(max(0.,arch*.59),7.)*sole*(1.-pad)*smoothstep(.10,.38,f.y)*(1.-smoothstep(.62,.81,f.y));
 s.color-=vec3(.048,.044,.039)*creases;
 vec2 whorl=(f-vec2(.43,.17))*vec2(.72,1.22);
 float phase=mix(137.*f.y+3.8*sin(5.3*f.x+3.*f.y),149.*sqrt(dot(whorl,whorl)+.0005),heel);
 float ridge=band(phase+1.2*sin(6.2*f.x+2.*f.y));
 s.color+=vec3(.012,.010,.009)*ridge*sole;
 vec2 nail=vec2(10.,0.);float dorsal=smoothstep(.13,.69,N.y);
 if(f.y>.70 && dorsal>0.){
  nailBed(f,vec2(.196,.942),vec2(.077,.041),.35,nail);nailBed(f,vec2(.427,.955),vec2(.048,.030),.13,nail);
  nailBed(f,vec2(.602,.911),vec2(.046,.026),.03,nail);nailBed(f,vec2(.774,.858),vec2(.039,.023),.12,nail);nailBed(f,vec2(.896,.789),vec2(.028,.019),.15,nail);
  float plate=(1.-smoothstep(.84,1.04,nail.x))*dorsal;float free=smoothstep(.58,.88,nail.y);
  vec3 bed=mix(s.color*vec3(1.02,.955,.957)+vec3(.009,.003,.004),s.color*.75+vec3(.23,.22,.21),free);
  s.color=mix(s.color,bed,plate);s.color-=vec3(.023,.023,.019)*exp(-pow((nail.x-1.03)/.17,2.))*dorsal;
  s.roughness=mix(s.roughness,.34,plate);
 }
 float contact=showYarn>.5?yarnShadow(N,normalize(vec3(-.73,.52,.87))):0.;
 vec3 C=illuminateSkin(s,contact,1.-.75*plantar.w);C+=vec3(.027,.015,.013)*sole;
 float ankle=smoothstep(-.24,-.012,footBind.y-ankleY);
 if(ankle>0.){
  vec3 collar=shadeLegSkin(N,chart,footBind.y-ankleY)*hemLight(vLocal)*seatContact(vLocal,N);
  C=mix(C,collar,ankle);
 }
 gl_FragColor=vec4(C,1.);
}`;
function damageSurface(w,h){
 const mask=document.createElement('canvas');mask.width=w;mask.height=h;
 const pen=mask.getContext('2d',{willReadFrequently:true});pen.fillStyle='white';pen.fillRect(0,0,w,h);
 const texture=new THREE.CanvasTexture(mask);texture.wrapS=THREE.RepeatWrapping;texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 return {mask,pen,texture,holes:[],saved:new Map()};
}
function stitchFootRim(leg,positions,uv,traits,angles){
 const idx=[],rim=leg.skin.geometry.attributes.position,cut=Math.round(footData.cut*3000);
 for(let face=0;face<footIndex.length;face+=3){
  const tri=[footIndex[face],footIndex[face+1],footIndex[face+2]];
  const edge=tri.findIndex((a,j)=>rawFoot[a*3+1]===cut&&rawFoot[tri[(j+1)%3]*3+1]===cut);
  if(edge<0){idx.push(...tri);continue;}
  const a=tri[edge],b=tri[(edge+1)%3],opposite=tri[(edge+2)%3];
  const start=angles[a]*leg.U,delta=angles[b]-angles[a];
  const end=start+(delta-Math.round(delta))*leg.U,step=end>=start?1:-1;
  let prev=a;
  for(let k=(step>0?Math.floor(start):Math.ceil(start))+step;(end-k)*step>1e-8;k+=step){
   const t=(k-start)/(end-start),id=positions.length/3;
   ankleSample(rim,k/leg.U).toArray(positions,id*3);angles.push(k/leg.U);
   for(let d=0;d<2;d++)uv.push(THREE.MathUtils.lerp(uv[2*a+d],uv[2*b+d],t));
   for(let d=0;d<4;d++)traits.push(THREE.MathUtils.lerp(traits[4*a+d],traits[4*b+d],t));
   idx.push(prev,id,opposite);prev=id;
  }
  idx.push(prev,b,opposite);
 }
 return idx;
}
const footParts=legs.map(leg=>{
 const side=leg.side,positions=[],traits=[],uv=[],angles=[],g=new THREE.BufferGeometry();
 for(let i=0;i<rawFoot.length;i+=3){
  const x=rawFoot[i]/3000,y=rawFoot[i+1]/3000,z=rawFoot[i+2]/3000;
  angles.push(footAzimuth(x,z,side));footPoint(x,y,z,side,false,angles[i/3]).toArray(positions,i);uv.push(rawFootUv[i/3*2]/65535,rawFootUv[i/3*2+1]/65535);
  traits.push((x-1.30)/.88,(z+.10)/2.12,0,rawAO[i/3]/255);
 }
 const idx=stitchFootRim(leg,positions,uv,traits,angles);
 if(side<0)for(let i=0;i<idx.length;i+=3)[idx[i+1],idx[i+2]]=[idx[i+2],idx[i+1]];
 g.setIndex(idx);g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.computeVertexNormals();
 // Coincident photo-UV edges share a single shading normal, including the cut ring at each ankle.
 const normals=g.attributes.normal,shared=new Map(),keys=[];
 for(let i=0;i<normals.count;i++){const k=positions.slice(i*3,i*3+3).map(v=>Math.round(v*24000)).join('/');keys.push(k);const v=shared.get(k)||new THREE.Vector3();v.x+=normals.getX(i);v.y+=normals.getY(i);v.z+=normals.getZ(i);shared.set(k,v);}
 const skinN=leg.skin.geometry.attributes.normal,ankleY=stanceHeight(0,side);
 for(let i=0;i<normals.count;i++){
  const n=shared.get(keys[i]).clone().normalize(),h=positions[3*i+1]-ankleY;
  if(h>-.12)n.lerp(ankleSample(skinN,angles[i]).normalize(),smooth(-.12,0,h)).normalize();
  normals.setXYZ(i,n.x,n.y,n.z);traits[i*4+2]=Math.max(0,-n.y);
 }
 g.setAttribute('plantarData',new THREE.Float32BufferAttribute(traits,4));g.computeBoundingSphere();
 const skin=new THREE.Mesh(g,surfaceMaterial(footFragment,{...leg.skin.material.uniforms,footPhoto:{value:footPhoto},ankleY:{value:stanceHeight(0,side)},footOrigin:{value:new THREE.Vector2(legCenter(0,side).x,legCenter(0,side).z)}}));
 g.setAttribute('footRest',g.attributes.position.clone());
 skin.material.vertexShader='attribute vec3 footRest; attribute vec4 plantarData; varying vec3 footBind; varying vec4 plantar;\n'+vertexShader.replace('vUv=uv;','vUv=uv; plantar=plantarData; footBind=footRest;');
 const {rows,cols}=footData;
 const geo=grid(cols,rows,(u,v)=>{
  const r=Math.round((1-v)*rows),j=Math.round(u*cols),col=((side>0?-j:j)+cols)%cols;
  if(r===0)return ankleSample(leg.cloth.geometry.attributes.position,u);
  if(r===rows){const start=(rows-1)*cols*3;let x=0,y=0,z=0;for(let k=0;k<cols;k++){x+=rawShoe[start+k*3];y+=rawShoe[start+k*3+1];z+=rawShoe[start+k*3+2];}return footPoint(x/(3000*cols),y/(3000*cols),z/(3000*cols)+.002,side,true);}
  const k=(r*cols+col)*3;return footPoint(rawShoe[k]/3000,rawShoe[k+1]/3000,rawShoe[k+2]/3000,side,true,u);
 });
 const sockN=geo.attributes.normal,legN=leg.cloth.geometry.attributes.normal;
 const legP=leg.cloth.geometry.attributes.position,courseScale=1/(leg.V*(legP.getY(leg.U+1)-legP.getY(0)));
 const courses=new Float32Array(geo.attributes.position.count);
 const attr=geo.attributes.position,stretch=new Float32Array(attr.count),wale=new Float32Array(attr.count*3),uvRise=new Float32Array(wale.length),a=new THREE.Vector3(),b=new THREE.Vector3();
 for(let row=0;row<=rows;row++)for(let i=0;i<=cols;i++){
  const id=row*(cols+1)+i,v=row/rows,h=attr.getY(id)-ankleY;
  courses[id]=THREE.MathUtils.lerp((v-1)*.39,h*courseScale,smooth(.69,.965,v));
  if(h>-.10){
   const n=a.fromBufferAttribute(sockN,id).lerp(ankleSample(legN,i/cols),smooth(-.10,0,h)).normalize();
   sockN.setXYZ(id,n.x,n.y,n.z);
  }
  a.fromBufferAttribute(attr,Math.max(0,row-1)*(cols+1)+i);b.fromBufferAttribute(attr,Math.min(rows,row+1)*(cols+1)+i);b.sub(a).normalize().toArray(wale,(row*(cols+1)+i)*3);
 }
 geo.setAttribute('footCourse',new THREE.BufferAttribute(courses,1));
 geo.setAttribute('stretch',new THREE.BufferAttribute(stretch,1));geo.setAttribute('restWale',new THREE.BufferAttribute(wale,3));geo.setAttribute('riseWeave',new THREE.BufferAttribute(uvRise,3));
 const footStocking='varying float knitCourse;\n'+stockingShader
  .replace('vec4 detail=knitDetail(vUv);','vec2 stockingUV=vec2(vUv.x,knitCourse); vec4 detail=knitDetail(stockingUV);')
  .replace('openCoverage(vUv)','openCoverage(stockingUV)')
  .replace('vec2 finishUV=vUv;','vec2 finishUV=stockingUV;')
  .replace('vec2 du=dFdx(vUv),dv=dFdy(vUv);','vec2 du=dFdx(stockingUV),dv=dFdy(stockingUV);')
  .replace('float rib=band(vUv.x*189.+.13*cos(tau*vUv.y*82.));','float rib=band(stockingUV.x*189.+.13*cos(tau*stockingUV.y*82.));')
  .replace('float base=.246','float toeReinforcement=(1.-smoothstep(.12,.19,vUv.y))*.092; float base=.246+toeReinforcement');
 const dmg=damageSurface(768,640),mat=surfaceMaterial(footStocking,{...leg.uniforms,integrity:{value:dmg.texture}},{transparent:true,depthWrite:false,side:THREE.DoubleSide,forceSinglePass:false});
 mat.vertexShader='attribute float footCourse; varying float knitCourse;\n'+clothVertex.replace('elongation=stretch;',`knitCourse=footCourse; elongation=stretch+4.8*length(footLift(position,normal));`);
 const cloth=new THREE.Mesh(geo,mat);body.add(skin,cloth);cloth.renderOrder=leg.cloth.renderOrder;
 const foot={...dmg,side,skin,cloth,leg};cloth.userData.foot=foot;skin.userData.footSkin=true;
 return foot;
});
// Close the existing specimen at its upper cut so the overhead view has a finished surface.
const torsoCap=(()=>{const border=abdomenGeometry.attributes.position,xyz=[],idx=[];const center=new THREE.Vector3();
 for(let i=0;i<abdomenColumns;i++)center.add(new THREE.Vector3().fromBufferAttribute(border,abdomenRows*(abdomenColumns+1)+i));center.divideScalar(abdomenColumns);
 for(const scale of [1,.985,.90,.56,0])for(let i=0;i<abdomenColumns;i++){
  const p=new THREE.Vector3().fromBufferAttribute(border,abdomenRows*(abdomenColumns+1)+i);p.lerp(center,1-scale);p.y+=.011*(1-scale)+.005*Math.sin(Math.PI*scale);xyz.push(p.x,p.y,p.z);
 }
 for(let r=0;r<4;r++)for(let i=0;i<abdomenColumns;i++){const a=r*abdomenColumns+i,b=r*abdomenColumns+(i+1)%abdomenColumns;idx.push(a,b,a+abdomenColumns,b,b+abdomenColumns,a+abdomenColumns);}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(xyz,3));g.setIndex(idx);g.computeVertexNormals();const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xb98f7d,side:THREE.DoubleSide}));body.add(m);return m;})();
const skirtDamage=damageSurface(1024,768);
for(const mesh of [skirt,hemFacing,skirtPile]){
 const m=mesh.material;m.uniforms.wovenIntegrity={value:skirtDamage.texture};m.fragmentShader='uniform sampler2D wovenIntegrity;\n'+m.fragmentShader.replace('void main(){',`void main(){
 vec3 integrity=texture2D(wovenIntegrity,vUv).rgb; if(integrity.r<.17)discard;`).replace(/gl_FragColor=vec4\(([^;]+)\);\s*}/,`gl_FragColor=vec4($1);gl_FragColor.rgb=mix(gl_FragColor.rgb,gl_FragColor.rgb*1.13+vec3(.035),1.-integrity.b);}`);
}
for(const m of [upperBody,yoke,...legs.map(l=>l.skin),...footParts.map(f=>f.skin)])contactMaterial(m,0);
for(const m of [modalBriefs,...legs.map(l=>l.cloth)])contactMaterial(m,1);
for(const m of [skirt,hemFacing,waistband,skirtPile])contactMaterial(m,2);
const idleToe={value:new THREE.Vector3()};
for(const f of footParts){
 contactMaterial(f.cloth,3);f.cloth.material.uniforms.toePull=idleToe;
}
const yarnShadows=makeYarnShadows();
// Project the actual heel and forefoot onto a transparent studio floor. The underside remains fully accessible.
function makeFootShadow(){
 const size=384,border=.33,world=new THREE.Vector3();
 let bottom=Infinity,x0=Infinity,x1=-Infinity,z0=Infinity,z1=-Infinity;
 const planes=footParts.map(f=>{
  const attr=f.cloth.geometry.attributes.position,rows=footData.rows,cols=footData.cols,quads=[];
  function corner(i,j){
   const {x,y,z}=world.fromBufferAttribute(attr,i*(cols+1)+j).applyMatrix4(body.matrixWorld);
   bottom=Math.min(bottom,y);x0=Math.min(x0,x);x1=Math.max(x1,x);z0=Math.min(z0,z);z1=Math.max(z1,z);return [x,y,z];
  }
  for(let i=0;i<rows;i+=3)for(let j=0;j<cols;j+=4){const hi=Math.min(rows,i+3),r=j+4;quads.push([corner(i,j),corner(i,r),corner(hi,r),corner(hi,j)]);}
  return quads;
 });
 x0-=border;x1+=border;z0-=border;z1+=border;const dx=x1-x0,dz=z1-z0;
 const canvas=document.createElement('canvas');canvas.width=canvas.height=size;const out=canvas.getContext('2d');
 const cut=document.createElement('canvas');cut.width=cut.height=size;const ctx=cut.getContext('2d');ctx.fillStyle='#15242b';
 for(const [above,blur,opacity] of [[.52,16,.20],[.16,7,.31],[.050,3,.44],[.023,1.4,.45]]){
  ctx.clearRect(0,0,size,size);ctx.beginPath();
  for(const quads of planes)for(const q of quads){if(Math.max(...q.map(p=>p[1]))>bottom+above)continue;const a=q[0],b=q[1],c=q[2];if((b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0])<0)continue;
   q.forEach(([x,y,z],i)=>{const u=(x-x0)*size/dx,v=(z-z0)*size/dz;if(i)ctx.lineTo(u,v);else ctx.moveTo(u,v);});ctx.closePath();}
  ctx.fill();out.filter=`blur(${blur}px)`;out.globalAlpha=opacity;out.drawImage(cut,0,0);
 }
 const shadow=new THREE.Mesh(new THREE.PlaneGeometry(dx,dz),new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(canvas),transparent:true,depthWrite:false,opacity:.65}));
 shadow.rotation.x=-Math.PI/2;shadow.position.set((x1+x0)/2,bottom-.006,(z1+z0)/2);shadow.renderOrder=-1;scene.add(shadow);return shadow;
}
let footShadow=makeFootShadow();
// Screen-space subsurface scattering. A half-resolution back-face depth pass measures
// how much tissue each pixel looks through, so the red translucency follows the actual
// anatomy (thin at the ankle, thick at the thigh) instead of a hand-tuned falloff.
const skinMeshes=[upperBody,yoke,...legs.map(l=>l.skin),...footParts.map(f=>f.skin)];
const skinScattering=(()=>{
 const skinLayer=1,scale=.4;
 const makeTarget=(depth)=>new THREE.WebGLRenderTarget(4,4,{type:THREE.HalfFloatType,minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter,depthBuffer:depth});
 const raw=makeTarget(true),blurred=makeTarget(false);
 const clipPlanes={value:new THREE.Vector2(camera.near,camera.far)};
 const depthFragment=`uniform vec2 clipPlanes;
void main(){
 float z=gl_FragCoord.z*2.-1.;
 gl_FragColor=vec4((2.*clipPlanes.x*clipPlanes.y)/(clipPlanes.y+clipPlanes.x-z*(clipPlanes.y-clipPlanes.x)),0.,0.,1.);
}`;
 const pairs=skinMeshes.map((mesh)=>{
  const source=mesh.material;
  mesh.layers.enable(skinLayer);
  return {mesh,source,depth:new THREE.ShaderMaterial({
   uniforms:{...source.uniforms,clipPlanes},
   vertexShader:source.vertexShader,
   fragmentShader:depthFragment,
   side:THREE.BackSide})};
 });
 const blurScene=new THREE.Scene();
 const blurCamera=new THREE.OrthographicCamera(-1,1,1,-1,0,1);
 const blurMaterial=new THREE.ShaderMaterial({
  uniforms:{source:{value:null},texel:{value:new THREE.Vector2(1,1)}},
  vertexShader:'varying vec2 vUv;void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 vUv;uniform sampler2D source;uniform vec2 texel;
void main(){
 float sum=0.,weight=0.;
 for(int i=0;i<12;i++){
  float a=float(i)*2.39996,r=sqrt(float(i)+.5);
  float w=1./(1.+r);
  sum+=texture2D(source,vUv+vec2(cos(a),sin(a))*r*texel*1.7).r*w;weight+=w;
 }
 gl_FragColor=vec4(sum/weight,0.,0.,1.);
}`,
  depthTest:false,depthWrite:false});
 const quad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),blurMaterial);
 quad.frustumCulled=false;blurScene.add(quad);
 const uniforms={ssThickness:{value:blurred.texture},ssTexel:{value:new THREE.Vector2(1,1)},ssClip:clipPlanes};
 for(const mesh of skinMeshes)Object.assign(mesh.material.uniforms,uniforms);
 let width=0,height=0;
 return function renderSkinScattering(){
  const canvas=renderer.domElement;
  const tw=Math.max(64,Math.round(canvas.width*scale)),th=Math.max(64,Math.round(canvas.height*scale));
  if(tw!==width||th!==height){
   width=tw;height=th;raw.setSize(width,height);blurred.setSize(width,height);
   uniforms.ssTexel.value.set(1/Math.max(1,canvas.width),1/Math.max(1,canvas.height));
  }
  for(const pair of pairs)pair.mesh.material=pair.depth;
  const background=scene.background;
  scene.background=null;
  camera.layers.set(skinLayer);
  renderer.setRenderTarget(raw);renderer.clear();renderer.render(scene,camera);
  camera.layers.set(0);
  scene.background=background;
  blurMaterial.uniforms.source.value=raw.texture;
  blurMaterial.uniforms.texel.value.set(1/width,1/height);
  renderer.setRenderTarget(blurred);renderer.render(blurScene,blurCamera);
  renderer.setRenderTarget(null);
  for(const pair of pairs)pair.mesh.material=pair.source;
 };
})();
