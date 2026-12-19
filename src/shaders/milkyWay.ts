export const skyVertex = `
varying vec3 vDirection;
void main() {
  // The sphere's local direction is the celestial ray sampled by the fragment shader.
  vDirection = normalize(position);
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}`;

export const skyFragment = `
precision highp float;
varying vec3 vDirection;
uniform float uTime, uClock, uLatitude, uLongitude, uIntensity, uBandWidth, uTilt, uDustOpacity, uBandVisible, uPreset;
uniform vec2 uResolution;

#define PI 3.14159265359

float hash31(vec3 p) {
  p = fract(p * 0.1031); p += dot(p, p.yxz + 33.33);
  return fract((p.x + p.y) * p.z);
}
float noise3(vec3 x) {
  vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash31(i),hash31(i+vec3(1,0,0)),f.x),
                 mix(hash31(i+vec3(0,1,0)),hash31(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash31(i+vec3(0,0,1)),hash31(i+vec3(1,0,1)),f.x),
                 mix(hash31(i+vec3(0,1,1)),hash31(i+vec3(1,1,1)),f.x),f.y),f.z);
}

// Seven particulate octaves: each layer is a field of granular cloudlets rather
// than a warped fluid field. High-frequency energy is attenuated by pixel footprint.
float particulate(vec3 p, float footprint) {
  float sum=0.0, amp=0.55, freq=2.2;
  for(int i=0;i<7;i++) {
    float aa=1.0-smoothstep(0.18,0.85,footprint*freq);
    sum += (noise3(p*freq)-0.48)*amp*aa;
    freq*=2.03; amp*=0.53;
  }
  return max(sum,0.0);
}
mat3 rotX(float a){float c=cos(a),s=sin(a);return mat3(1,0,0,0,c,-s,0,s,c);}
mat3 rotY(float a){float c=cos(a),s=sin(a);return mat3(c,0,s,0,1,0,-s,0,c);}
mat3 rotZ(float a){float c=cos(a),s=sin(a);return mat3(c,-s,0,s,c,0,0,0,1);}

void main() {
  vec2 uv=gl_FragCoord.xy/uResolution;
  float footprint=1.0/min(uResolution.x,uResolution.y);
  vec3 ray=normalize(vDirection);

  // Local sidereal rotation: the entire celestial sphere (stars + galactic plane)
  // rotates as one rigid body around the latitude-corrected pole. The latitude
  // determines the pole's horizon orientation; longitude supplies local phase.
  float sidereal=(uClock-22.0*60.0)*0.00007292115 + uLongitude;
  vec3 pole=normalize(vec3(0.0,cos(uLatitude),sin(uLatitude)));
  vec3 axis=normalize(vec3(0.0,1.0,0.0)+pole);
  ray=rotY(uPreset)*ray;
  ray=rotZ(sidereal)*ray;
  ray=rotX(uLatitude*0.22)*ray;

  // Rotate the galactic plane relative to the observer, but never independently
  // from the stars: both are evaluated in this same celestial coordinate frame.
  vec3 gal=rotZ(0.31+uTilt)*rotY(0.74)*ray;
  float latitude=asin(clamp(gal.y,-1.0,1.0));
  float band=exp(-pow(latitude/max(uBandWidth,0.025),2.0));
  float cloud=particulate(gal*vec3(8.0,14.0,8.0),footprint);
  float granular=particulate(gal*vec3(35.0,51.0,35.0),footprint*0.7);
  float cloudField=band*clamp(0.38+cloud*2.8+granular*1.7,0.0,1.7);

  // Dark Great Rift and smaller foreground lanes are column-density fields.
  float longitudeBand=atan(gal.z,gal.x);
  float rift=exp(-pow((latitude-(0.055*sin(longitudeBand*2.0)+0.025))/0.055,2.0))
             *smoothstep(-0.85,-0.15,cos(longitudeBand+0.5));
  float lanes=exp(-pow((latitude+0.11+0.035*sin(longitudeBand*5.0))/0.026,2.0))
             *smoothstep(-0.6,0.4,sin(longitudeBand*3.0));
  float dustColumn=(rift*1.25+lanes*0.8)*uDustOpacity*band;
  // Beer-Lambert extinction with wavelength-dependent coefficients. The blue
  // channel is attenuated most strongly, so translucent lane edges redden naturally.
  vec3 transmittance=exp(-dustColumn*vec3(1.39,1.76,1.93));

  vec3 milky=vec3(0.31,0.34,0.42)*cloudField;
  milky += vec3(0.15,0.18,0.24)*band*granular*2.1;
  milky *= transmittance;

  // Localized H-alpha regions and blue reflection pockets, constrained to the band.
  float ha1=exp(-pow(length(vec2(longitudeBand-0.75,latitude+0.09))*vec2(1.8,5.0),2.0));
  float ha2=exp(-pow(length(vec2(longitudeBand+1.2,latitude-0.035))*vec2(2.4,7.0),2.0));
  float blue=exp(-pow(length(vec2(longitudeBand-2.1,latitude-0.12))*vec2(2.0,6.0),2.0));
  milky += vec3(0.42,0.055,0.11)*(ha1*0.26+ha2*0.19);
  milky += vec3(0.055,0.16,0.32)*blue*0.22;

  // Star populations are evaluated on the same rotating ray. Pixel footprint
  // filters sub-pixel stars to avoid shimmer during sidereal motion.
  vec3 cell=ray*vec3(760.0,540.0,760.0);
  vec3 id=floor(cell), f=fract(cell)-0.5;
  float rnd=hash31(id);
  float starMask=step(0.9978,rnd);
  float starCore=exp(-dot(f,f)*5200.0)*starMask;
  float faint=step(0.986,rnd)*exp(-dot(f,f)*1200.0);
  float altitude=clamp(ray.y*0.5+0.5,0.0,1.0);
  float scintillation=0.94+0.06*sin(uTime*17.0+rnd*90.0)*(1.0-altitude);
  vec3 starColor=mix(vec3(0.64,0.75,1.0),vec3(1.0,0.83,0.68),hash31(id+4.7));
  vec3 stars=starColor*(starCore*2.7+faint*0.22)*scintillation;
  stars += vec3(0.8,0.88,1.0)*band*step(0.9972,hash31(floor(ray*vec3(2100.0,1500.0,2100.0))))*0.35;

  // Camera-fixed diffraction cross is intentionally derived from screen UV, not ray:
  // it remains stationary while the celestial sphere rotates behind it.
  vec2 screen=(uv-0.5)*vec2(uResolution.x/uResolution.y,1.0);
  float spikeA=exp(-abs(screen.x)*900.0)*exp(-abs(screen.y)*13.0);
  float spikeB=exp(-abs(screen.y)*900.0)*exp(-abs(screen.x)*13.0);
  float brightStar=exp(-dot(screen-vec2(0.13,0.12),screen-vec2(0.13,0.12))*900.0);
  float diffraction=(spikeA+spikeB)*brightStar*0.28;

  // Two sparse meteor events are deterministic in time, giving brief streaks.
  float meteorPhase=fract(uTime*0.071);
  float meteorWindow=step(0.965,meteorPhase);
  vec2 meteorP=uv-vec2(fract(uTime*0.071)*0.7+0.1,0.82-fract(uTime*0.071)*0.22);
  float meteor=exp(-abs(meteorP.x+meteorP.y*0.48)*520.0)*exp(-abs(meteorP.y)*12.0)*meteorWindow;

  vec3 base=vec3(0.0015,0.0022,0.006)+milky*uIntensity*uBandVisible;
  base += stars + vec3(0.42,0.52,0.72)*diffraction + vec3(0.65,0.78,1.0)*meteor*0.8;
  // Low horizon extinction warms the lowest sky and keeps the ridge silhouette legible.
  float horizon=1.0-smoothstep(-0.22,0.10,ray.y);
  base=mix(base,base*vec3(0.58,0.43,0.39),horizon*0.34);
  gl_FragColor=vec4(base,1.0);
}`;
