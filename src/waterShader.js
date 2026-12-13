// Shared by the depth-tested FX pass. U follows flow, V runs from the dark
// trough to the breaking lip or once around a stream's cross-section.
export const waterShader = `
 #elif MODE == 10
  float theta=6.283185*y;
  vec2 uv=vec2(u*5.-clock*7.,theta*1.82+1.51*sin(6.*u-clock*4.));
  float shear=noise(uv)+.31*noise(uv*2.7+clock);
  float crests=smoothstep(.66,.85,shear);
  float fres=pow(max(.0001,1.-abs(normal.z)),2.);
  float seam=pow(max(.0001,.5+.5*cos(3.*theta+8.*u+shear*4.-clock*9.)),9.);
  col=mix(shade,body,.22+.33*shear+.22*normal.y);
  col=mix(col,edge*1.34,clamp(.56*crests+.38*seam+.33*fres,0.,1.));
  col+=vec3(1.25,1.63,1.49)*smoothstep(.92,1.115,shear);
  col+=edge*(1.24*pow(max(.001,u),9.)+.28*fres);
  col*=heat;
  a=(.66+.28*seam+.27*crests)*smoothstep(phase-.08,phase+.21,u);
 #elif MODE == 11
  vec2 uv=vec2(11.*u+seed*14.+1.3*sin(y*5.-clock*4.),y*4.-clock*3.);
  float bulge=noise(uv);
  float froth=noise(uv*2.93+bulge*1.3)+.3*noise(uv*5.7);
  float lip=y+.117*bulge+.101*froth;
  float foam=noise(uv*vec2(2.73,.84)+bulge*2.);
  float caustic=1.-smoothstep(.02,.105,abs(froth-.64));
  vec3 inner=mix(shade,body,smoothstep(.1,1.12,lip+.22*foam)*.85);
  inner+=body*(.4*caustic+.18*foam);
  inner*=.73+.24*normal.y+.24*bulge;
  float veins=smoothstep(.64,.72,bulge)*.7+.26*smoothstep(.49,.56,froth);
  float white=smoothstep(.87,.955,lip+.185*(froth-.68))+.23*veins;
  col=mix(inner,edge*1.18,clamp(white,0.,1.));
  col+=edge*(.22*veins+1.02*smoothstep(.94,1.22,lip)*smoothstep(.5,.7,froth));
  col*=heat;
  a=(.57+.38*bulge)*smoothstep(.0,.16,y)*(1.-smoothstep(1.012,1.151,lip))*
   smoothstep(phase-.045,phase+.09,1.-y+bulge*.21);
  #ifdef USE_INSTANCING
    a*=1.-smoothstep(.74,1.04,u+.12*froth-.13*bulge);
  #endif
 #elif MODE == 12
  vec2 p=localP.xz*6.;
  vec2 h=p;
  for(int i=1;i<=3;i++){
   float j=float(i);
   h+=.52*sin(h.yx*1.69+clock*(.79+j*.32)+j);
  }
  float net=pow(max(.001,1.-abs(sin(h.x+h.y)*cos(h.y-.51*h.x))),11.);
  float ripple=pow(max(.001,.5+.5*cos(length(h)*4.2-clock*7.)),10.);
  float border=length(localP.xz)+.11*noise(4.*h);
  col=mix(shade,body,.28+.24*net+.23*ripple);
  col+=edge*(.53*net+.39*ripple+1.53*smoothstep(.87,.976,border));
  a=(1.-smoothstep(.936,1.06,border))*(.62+.28*net);
 #elif MODE == 13
  float sheen=pow(max(.001,1.-abs(normal.z)),1.6);
  float sun=pow(max(.001,dot(normal,normalize(vec3(-.36,.42,.77)))),11.);
  col=mix(body,edge*2.,sheen)+vec3(2.43,2.4,1.62)*sun+edge*.16;
  a=.38+.54*sheen+.48*sun;
`
