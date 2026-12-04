"""Generate three original ambient samples using Python and ffmpeg."""
import math, wave, struct, subprocess, tempfile
from pathlib import Path
root=Path(__file__).resolve().parent
rate=22050
for name,notes in [('dawn',[261.63,329.63,392,440]),('orbit',[196,293.66,349.23,392]),('dusk',[220,261.63,329.63,349.23])]:
    with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
        with wave.open(tmp.name,'wb') as w:
            w.setparams((1,2,rate,0,'NONE','not compressed'))
            frames=bytearray()
            for i in range(rate*12):
                t=i/rate
                env=min(1,t/.35,(12-t)/.8)
                chord=sum(math.sin(2*math.pi*f*t)*(0.6+0.4*math.sin(2*math.pi*(0.13+j*.04)*t)**2) for j,f in enumerate(notes))
                frames+=struct.pack('<h',int(1800*env*chord))
            w.writeframes(frames)
        subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',tmp.name,'-c:a','libmp3lame','-b:a','64k',str(root/(name+'.mp3'))],check=True)
