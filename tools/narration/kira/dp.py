import sys, json, re, numpy as np, soundfile as sf
chunks={c['name']:c for c in json.load(open('chunks.json'))}
def plain(t): return re.sub(r'[֑-ׇ]','',t)
def weight(t):
    t=plain(t); return len(re.sub(r'\s','',t))+3*len(re.findall(r'[,.:?!]',t))
def analyze(name, show=True, minsil=15):
    x,sr=sf.read(name); x=x if x.ndim==1 else x.mean(1)
    hop=int(sr*0.01); n=len(x)//hop
    rms=np.sqrt(np.mean(x[:n*hop].reshape(n,hop)**2,1))
    thr=max(rms.max()*0.02,1e-4); sil=rms<thr
    runs=[];i=0
    while i<n:
        if sil[i]:
            j=i
            while j<n and sil[j]: j+=1
            runs.append((i,j)); i=j
        else: i+=1
    start=runs[0][1] if runs and runs[0][0]==0 else 0
    end=runs[-1][0] if runs and runs[-1][1]==n else n
    cands=[r for r in runs if r[0]>start and r[1]<end and r[1]-r[0]>=minsil]
    c=chunks[name]; lines=c['text'].split('\n\n'); k=len(lines)
    w=np.array([weight(t) for t in lines],float)
    # speech time excluding cand gaps approximates; use total span
    span=end-start; exp=span*w/w.sum()
    P=[start]+[ (a+b)//2 for a,b in cands]+[end]
    G=[0]+[b-a for a,b in cands]+[0]
    m=len(P)
    INF=1e18
    cost=np.full((k+1,m),INF); back=np.zeros((k+1,m),int)
    cost[0][0]=0
    for s in range(1,k+1):
        for j in range(1,m):
            if s==k and j!=m-1: continue
            if s<k and j==m-1: continue
            best=INF;bi=0
            for i in range(j):
                if cost[s-1][i]>=INF: continue
                d=P[j]-P[i]
                c_=cost[s-1][i]+ (np.log(d/exp[s-1]))**2*4 - (0 if s==k else 0.02*G[j])
                if c_<best: best=c_;bi=i
            cost[s][j]=best;back[s][j]=bi
    j=m-1; idx=[j]
    for s in range(k,0,-1): j=back[s][j]; idx.append(j)
    idx=idx[::-1]
    segs=[]
    for s in range(k):
        a=P[idx[s]]; b=P[idx[s+1]]
        # trim: start after the gap end, stop at gap start
        if idx[s]>0: a=cands[idx[s]-1][1]
        if idx[s+1]<m-1: b=cands[idx[s+1]-1][0]
        segs.append((a,b))
    if show:
        print(name,'dur %.1f'%(len(x)/sr))
        for (a,b),t,e in zip(segs,lines,exp):
            print('  %5.2f-%5.2f %5.2fs exp %5.2f  %s'%(a/100,b/100,(b-a)/100,e/100,plain(t)[:40]))
    return x,sr,segs,c
if __name__=='__main__':
    for f in sys.argv[1:]: analyze(f)
