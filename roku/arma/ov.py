# lee Overture (parquet público en S3) por rangos; indice.json guarda qué grupos de filas tocan la zona
import requests,re,json,sys,os,io,time
import pyarrow.parquet as pq, pyarrow as pa
from concurrent.futures import ThreadPoolExecutor
S='https://overturemaps-us-west-2.s3.amazonaws.com/'; REL='release/2026-12-16.0/'
B=(-100.15,18.80,-97.95,20.08)
ses=requests.Session()
def lista(pre):
    out=[];tok=None
    while True:
        p={'list-type':'2','prefix':REL+pre}
        if tok: p['continuation-token']=tok
        t=requests.get(S,params=p,timeout=60).text
        out+=[(k,int(s)) for k,s in re.findall(r'<Key>([^<]+)</Key>.*?<Size>(\d+)</Size>',t,re.S)]
        m=re.search(r'<NextContinuationToken>([^<]+)<',t)
        if not m: return out
        tok=m.group(1)
class Rem(io.RawIOBase):
    def __init__(s,k,n): s.k,s.n,s.p=k,n,0; s.buf=None
    def seekable(s): return True
    def readable(s): return True
    def seek(s,o,w=0): s.p=o if w==0 else s.p+o if w==1 else s.n+o; return s.p
    def tell(s): return s.p
    def _get(s,a,b):
        for i in range(5):
            try:
                r=requests.get(S+s.k,headers={'Range':f'bytes={a}-{b-1}'},timeout=90)
                if r.status_code==206: return r.content
            except Exception as e: err=e
            time.sleep(1+i)
        raise IOError(s.k)
    def read(s,n=-1):
        if n<0: n=s.n-s.p
        e=min(s.n,s.p+n)
        if s.buf and s.buf[0]<=s.p and e<=s.buf[0]+len(s.buf[1]): d=s.buf[1][s.p-s.buf[0]:e-s.buf[0]]
        elif e-s.p<65536 and s.n-s.p<=4<<20:
            a=max(0,s.n-(4<<20)); s.buf=(a,s._get(a,s.n)); d=s.buf[1][s.p-a:e-a]
        else: d=s._get(s.p,e)
        s.p=e; return d
    def readinto(s,b): d=s.read(len(b)); b[:len(d)]=d; return len(d)
def grupos(a):
    k,n=a
    try: f=pq.ParquetFile(Rem(k,n))
    except Exception as e: return (k,n,'ERR '+str(e)[:80])
    m=f.metadata; ix={m.schema.column(i).path:i for i in range(m.num_columns)}
    c=[ix['bbox.xmin'],ix['bbox.ymin'],ix['bbox.xmax'],ix['bbox.ymax']]; g=[]
    for i in range(m.num_row_groups):
        r=m.row_group(i); s=[r.column(j).statistics for j in c]
        if s[0].min<B[2] and s[1].min<B[3] and s[2].max>B[0] and s[3].max>B[1]: g.append(i)
    return (k,n,g)
if __name__=='__main__':
    pre,sal=sys.argv[1],sys.argv[2]; L=lista(pre); print(len(L),'archivos',sum(n for _,n in L)>>30,'GB',flush=True)
    with ThreadPoolExecutor(16) as ex: R=list(ex.map(grupos,L))
    print([r for r in R if isinstance(r[2],str)][:3]); R=[r for r in R if r[2] and not isinstance(r[2],str)]
    json.dump(R,open(sal,'w')); print(len(R),'con zona',sum(len(r[2]) for r in R),'grupos')
