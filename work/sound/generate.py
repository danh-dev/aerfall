import subprocess,sys,json
from pathlib import Path
cwd=Path(sys.argv[1]).resolve()
folder=Path(__file__).parent.resolve()
cues={
'cut':(2,'A single quick sharp airy sweeping blade slash whoosh, close up, crisp high end, forceful fast movement, isolated game sound effect.'),
'arc':(2,'Large rushing airy swoosh of swirling wind passing from left to right with a shimmering steel ring and bright trailing magical sparkles, isolated fantasy video game sound effect.'),
'strike':(2,'One immediate punchy and crunchy hard impact on an armored wooden log. Snappy wood crack, metallic clack with a powerful low thud. Short tight dry game sound effect.'),
'burst':(3,'A single dramatic ice magic explosion, sharp cracking crystalline blast with a deep low frequency boom, followed by many little glass shards tinkling down in stereo. Premium game sound effect.'),
'fall':(4,'Giant cinematic impact, huge thunderclap, enormous bass drop boom into rolling rumbling rocks and crackling thunder debris reverberating in a canyon. Single powerful transient with decaying tail.'),
'air':(2,'A very fast stereo swish of air from dashing, a short soft cloth flutter in wind with a whip sound, isolated dry stereo sound effect.'),
'chime':(3,'Ethereal fantasy magical spell activation, a single delicate shimmering ascending cluster of high crystal wind chimes with a beautiful resonance and twinkling reverb tail.'),
'charge':(3,'An epic magical energy power up, building suction rising in pitch and intensity with deep reversed rumble, airy crystalline shimmering sparkles and swirling wind. Cinematic tension riser sound effect.'),
'step':(2,'Foley of light fast boot footsteps running on stone tiles, close and very dry detailed taps with leather rustling.'),
'plume':(3,'Loud fast upward whoosh of a large flock of flapping bird wings flying past with the flutter of feathers, wind swirl game sound effect.'),
'peal':(5,'One huge deep resonant ancient bronze temple bell strike in a mountain valley, ethereal long reverb decay.'),
'wind':(16,'Natural stereo outdoor field recording, high in a mountain valley. Peaceful soft wind gently rustling tree leaves, distant birds chirping occasionally in warm sunshine, a calm airy natural ambience.'),
'draw':(2,'One gorgeous singing bright metallic shiiing, drawn steel sparkling high overtones with a pure ringing short tail, detailed isolated fantasy game sound design.'),
'silk':(2,'A single incredibly quick slicing metal swish through air, cutting silk, a whipping fast zing of wind rushing past the listener. Tight dry close stereo video game action effect.'),
'clang':(2,'A single hard instant metallic clash hit with weight, layered sharp ringing steel clank and low punch, little resonant decay. Isolated dry stereo game sound effect.'),
'whirl':(3,'Fast rotating vortex of whipping air, fierce swirling hurricane howl sweeping round in stereo with bright glittering metallic sparkles, magical game sound effect.'),
'bloom':(3,'Magical fantasy game spell activation, sparkling glissando of ethereal delicate glass bells like a blossoming flower, a soft swelling twinkling cascade fading in stereo reverb.'),
'eclipse':(4,'Cinematic dark ominous supernatural solar eclipse sound effect, deep resonant growling bass swell with spectral metallic tension rising higher to a sharp crescendo and cutoff.'),
'sunder':(4,'Single gigantic cinematic magical explosion impact with a ripping metallic crack, thick sub bass shockwave and trailing sparkling crystal rubble and thunder roll reverberation, isolated game sound effect.'),
'gale':(2,'Large deep rushing whoosh of air with a rolling low end, heavy sweeping powerful gust of wind passing close, stereo cinematic transition, organic field recording.'),
'crash':(2,'One massive percussive metallic slam, a heavy short layered crunchy impact with a sub bass punch and glass fragments, punchy dry video game sound effect.'),
'rill':(2,'A single extremely fast short wet water whip swish through the air, quick crisp watery whoosh with a trailing spray of droplets in stereo, isolated punchy video game sound effect.'),
'pearl':(2,'One magical resonant plink of a large water drop in a deep cavern, a clean rounded glass marimba pop with an ethereal bell overtone. Close up fantasy game sound effect.'),
'foam':(2,'A single immediate powerful smack of water on a solid surface with a low sharp explosive thump and tiny splash of water drops. Tight and punchy isolated action game sound effect.'),
'surge':(3,'Stereo dramatic rushing tidal wave breaking close, tremendous surf impact crashing followed by hissing sea spray and bubbles. Rich detailed stereo field recording.'),
'carp':(2,'One big fish jumping out of a river, a fast rushing swoosh into a loud juicy splash, short trail of twinkling little droplets falling back in the water. Stereo isolated sound effect.'),
'current':(3,'A deafening continuous jet of pressurized water blasting out, a fierce thick roaring rushing hollow vortex sound with deep bass tremor. Fast powerful cinematic game sound effect.'),
'oracle':(4,'A huge majestic humpback whale singing a single beautiful high bending call deep underwater, magical shimmering sparkles with an enormous spacious reverberating ocean tail, fantasy sound effect.'),
'undertow':(3,'Rising underwater rumbling suction whirlpool full of high pitched bubbling water and reversed ocean surf, enormous growing cinematic tension riser swelling up to a climax and hard stop.'),
'deluge':(4,'Single massive sudden oceanic impact explosion, enormous cinematic sub bass slam and thunderclap followed by a huge crashing tidal wave of water, deep echoing rumble with a long stereo tail.'),
'harp':(3,'Short beautiful magical upward harp glissando of crystal glass chimes and tiny water droplets with a sparkling tail. Clean shimmering dream spell shimmer, isolated stereo game cue.'),
}
for i,(name,(length,prompt)) in enumerate(cues.items()):
 out=folder/(name+'.wav')
 if out.exists(): continue
 print(name,flush=True)
 subprocess.run([cwd/'.venv/bin/python','-u','scripts/sa3_mlx.py','--dit','medium','--decoder','same-l','--seconds',str(length),'--steps','8','--seed',str(125580+i),'--prompt',prompt,'--negative-prompt','music, voice, speech, singing, distortion, clipping, background score','--out',out],cwd=cwd,check=True)
