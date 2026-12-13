// Wing UVs run along the veins and around the scalloped margin. Each pair
// folds about the thorax. Trailing edges lag behind the leading edge.
export const flutterVertex = `
#if MODE == 14
  float wing = abs(uv.y);
  float beat = phase + seed * 5.6;
  float hinge = (.5+.5*sin(beat - .64*uv.x + .42*wing)) * heat;
  float angle = (.088 + 1.08*hinge + .11*sin(8.*uv.x+beat)*uv.x)*sign(p.x);
  mat2 fold = mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
  p.xz=fold*p.xz;
  norm.xz=fold*norm.xz;
#endif
`
export const vesperShader = `
 #elif MODE == 14
  float j=abs(y);
  float rear=step(y,0.);
  float h=sin(3.14159*j);
  float f=j*mix(8.,6.,rear)+.18*sin(5.*u+4.*j)+.22*u;
  float vein=abs(fract(f)-.5);
  float cells=length(vec2((u-.687)*2.44,vein*1.53));
  float cut=abs(u-(.8-.092*cos(f*6.283)));
  float s=sin(u*17.-clock*3.+3.*j);
  vec3 plum=mix(shade,body,.48+.36*s+.15*rear);
  col=mix(plum,edge*.854,smoothstep(.0,.61,u)*(1.-smoothstep(.59,.82,u)));
  col=mix(col,body*1.2,.61*(1.-smoothstep(.12,.82,cells)));
  col=mix(col,shade,.71*smoothstep(.83,.91,u));
  col=mix(col,shade,.87*(1.-smoothstep(.0,.091,.5-vein)));
  float spot=length(vec2((u-.617)*1.13,(j-.386)*.89));
  col=mix(col,shade,(1.-smoothstep(.105,.137,spot)));
  col+=edge*1.95*(1.-smoothstep(.008,.021,abs(spot-.117)));
  col+=vec3(2.63,.49,1.7)*(1.-smoothstep(.02,.091,spot));
  col+=vec3(1.41,.51,.11)*(1.-smoothstep(.003,.017,.5-vein));
  col+=edge*1.77*(1.-smoothstep(.0,.014,cut))*smoothstep(.21,.51,vein);
  col+=vec3(2.9,1.72,.35)*(1.-smoothstep(.003,.022,min(1.-u,h*.31)));
  col+=vec3(4.,3.,1.7)* (1.-smoothstep(.024,.072,length(vec2((u-.912)*2.,vein))));
  float sheen=pow(max(0.,cos(u*5.+j*1.5-clock*5.)),13.);
  col+=vec3(.59,.38,.76)*sheen;
  col*=vec3(.92,.72,.95)*(.61+.39*smoothstep(.68,.96,u));
  float goldEdge=1.-smoothstep(.0,.013,abs(spot-.106));
  float veinTip=smoothstep(.65,.82,u)*(1.-smoothstep(.005,.043,vein));
  col+=vec3(1.8,.79,.12)*(goldEdge+veinTip);
  col+=vec3(1.84,.69,.135)*(1.-smoothstep(.005,.021,abs(u-(.72+.058*cos(6.283*f)))));
  a=.965;
 #elif MODE == 15
  // Pleated silk with five raised staff lines, bright moving glints
  // and a torn, tapered tail. The mesh follows the leading insect.
  float roll=.5+.5*cos(6.283*y);
  float band=abs(2.*roll-1.);
  float crest=pow(max(.0,sin(14.*u-7.*clock+phase)),8.);
  float fibre=noise(vec2(13.*u-5.*clock,21.*roll));
  float line=abs(fract(roll*4.+.5)-.5);
  col=mix(shade,body,.28+.56*roll+.19*fibre);
  col+=edge*(.53+crest)*smoothstep(.27,.81,u);
  col+=vec3(2.7,1.52,.45)*(1.-smoothstep(.011,.073,line))*(.54+.46*u);
  col+=edge*2.24*smoothstep(.944,.998,band);
  a=(.41+.5*band+.16*fibre)*smoothstep(0.,.28,u)*(1.-smoothstep(.972,1.,u));
 #elif MODE == 16
  // Carved glass bells, mantles and dew drops.
  float rim=pow(1.-abs(normal.z),2.);
  float flutes=.5+.5*cos(50.265*y);
  float inlay=.47+.082*cos(y*50.265)+.036*sin(y*100.53);
  float trim=min(abs(u-inlay),min(abs(u-.148),abs(u-.832)));
  float glint=pow(max(0.,sin(8.*y+clock*4.+seed*5.)),15.);
  col=mix(shade,body,smoothstep(.11,.89,u)+.14*flutes);
  col+=edge*(rim+.28*glint+.36*smoothstep(.5,.93,u));
  col+=vec3(3.5,1.84,.43)*(1.-smoothstep(.004,.027,trim));
  col+=(1.-smoothstep(.01,.088,length(vec2(u-.65,(.5-flutes)*.47))))*edge*1.75;
  col*=heat;
  a=.9+.1*rim;
 #elif MODE == 17
  // Curved rosette, concentric inlaid gold tracery and wave interference.
  float theta=u*6.283185;
  float lace=abs(cos(theta*6.));
  float fine=abs(sin(theta*12.+.52*sin(theta*6.)));
  float arc=abs(y-(.52+.317*lace));
  float petal=abs(y-(.42+.29*fine));
  float ring=min(abs(y-.884),min(abs(y-.92),abs(y-.305)));
  float ornament=min(min(arc,petal),ring);
  float star=pow(max(0.,cos(theta*12.+phase)),20.);
  float bloom=smoothstep(.24,.84,y)*star;
  col=mix(shade,body,pow(lace,4.)*.52+.48*star);
  col+=edge*(.17+.83*bloom+.69*pow(.5+.5*sin(42.*y-8.*clock),5.));
  col+=vec3(2.98,1.7,.51)*(1.-smoothstep(.004,.013,ornament));
  a=(.23+.44*bloom+.71*(1.-smoothstep(.008,.026,ornament)))*(1.-smoothstep(.92,1.,y));
 #elif MODE == 18
  float seam=1.-smoothstep(.005,.056,abs(y-.5));
  float border=1.-smoothstep(.016,.113,min(y,1.-y));
  float flecks=noise(vec2(u*15.-clock*5.,y*32.+u*8.));
  col=mix(shade,body,y*.6+flecks*.6)+edge*(.092+.54*seam+border*.888);
  col+=vec3(.53,.23,.12)*pow(max(.0,sin(29.*u+seed*2.-clock*6.)),12.);
  float mid=abs(y-.5);
  float gold=1.-smoothstep(.003,.022,abs(mid-(.33-.171*sin(3.14159*u))));
  col=col*.69+vec3(1.65,.81,.157)*(border*.45+gold*.73);
  a=.97-.36*smoothstep(.7,1.,u);
`
