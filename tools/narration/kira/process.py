import sys, os, json, subprocess, numpy as np
from scipy.signal import butter, sosfilt, stft, istft
from dp import analyze, plain
SR_OUT=24000
os.makedirs('out',exist_ok=True)
def bq(x, kind, f, SR, o=2): return sosfilt(butter(o, f, kind, fs=SR, output='sos'), x)
def fx(dry, SR):
    N=len(dry); dry=bq(dry,'high',90,SR)
    w=int(0.015*SR); env=np.sqrt(np.convolve(dry**2,np.ones(w)/w,'same'))
    db=20*np.log10(env+1e-9)-20*np.log10(env.max())
    g=np.clip(1-(-30-db)/14,0.25,1.0); k=int(0.03*SR); g=np.convolve(g,np.ones(k)/k,'same'); dry=dry*g
    fr=int(0.04*SR); f0s=[]
    for i in range(0,N-fr,fr):
        ww=dry[i:i+fr]
        if np.sqrt(np.mean(ww**2))<0.02*np.abs(dry).max()/0.9: continue
        ac=np.correlate(ww,ww,'full')[fr-1:]; lo,hi=int(SR/320),int(SR/140)
        kk=lo+np.argmax(ac[lo:hi])
        if ac[kk]>0.4*ac[0]: f0s.append(SR/kk)
    F0=float(np.median(f0s)) if f0s else 200.0
    hop=int(round(SR/F0)); nfft=1024 if SR<30000 else 2048
    _,_,Z=stft(dry,fs=SR,nperseg=nfft,noverlap=nfft-hop,boundary=None,padded=True)
    _,rob=istft(np.abs(Z),fs=SR,nperseg=nfft,noverlap=nfft-hop)
    rob=np.pad(rob,(0,max(0,N-len(rob))))[:N]; rob=bq(rob,'band',[180,2800],SR)
    rob*=np.sqrt(np.mean(dry**2))/(np.sqrt(np.mean(rob**2))+1e-9)
    t=np.arange(N)/SR; d=(0.0032+0.0006*np.sin(2*np.pi*0.35*t))*SR
    idx=np.clip(np.arange(N)-d,0,N-1); i0=idx.astype(int); f_=idx-i0
    low=bq(dry,'low',2400,SR); comb=low[i0]*(1-f_)+low[np.minimum(i0+1,N-1)]*f_
    pres=bq(dry,'band',[2200,5200],SR)
    wet=0.92*dry+0.13*comb+0.09*rob+0.12*pres
    wet=bq(wet,'low',min(11500,SR/2-500),SR)
    return wet, F0
def run(name):
    x,sr,segs,c=analyze(name,show=True)
    wet,F0=fx(x,sr)
    lines=c['text'].split('\n\n'); res=[]
    for (a,b),key,t in zip(segs,c['keys'],lines):
        s=max(0,int((a/100-0.06)*sr)); e=min(len(wet),int((b/100+0.14)*sr))
        y=wet[s:e].copy(); fi=int(0.02*sr); fo=int(0.06*sr)
        y[:fi]*=np.linspace(0,1,fi); y[-fo:]*=np.linspace(1,0,fo)
        tmp=f'out/{key}.wav'
        import soundfile as sf; sf.write(tmp,y,sr)
        subprocess.run(['ffmpeg','-y','-v','error','-i',tmp,'-af','loudnorm=I=-19:TP=-1.5:LRA=11','-ar',str(SR_OUT),'-ac','1','-c:a','libmp3lame','-b:a','64k',f'out/{key}.mp3'],check=True)
        os.remove(tmp); res.append((key,round((e-s)/sr,2)))
    print('F0',round(F0,1),res)
if __name__=='__main__':
    for f in sys.argv[1:]: run(f)
