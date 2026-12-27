import requests,re
S='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
from concurrent.futures import ThreadPoolExecutor
D=['20251116','20251121','20251126','20251201','20260105','20260209','20261116','20261121','20261126','20261201','20261206','20261211','20261216']
TT=['LF','MF','NF','PF','LG','MG','NG','PG','LH','MH','NH','PH']
def g(a):
    t,d=a; m=f'{d[:4]}/{int(d[4:6])}'
    r=requests.get(S,params={'list-type':'2','delimiter':'/','prefix':f'sentinel-s2-l2a-cogs/14/Q/{t}/{m}/'}).text
    o=[]
    for n in sorted(set(re.findall(rf'S2[ABC]_14Q{t}_{d}_\d_L2A',r))):
        p=requests.get(f'{S}sentinel-s2-l2a-cogs/14/Q/{t}/{m}/{n}/{n}.json').json()['properties']; o.append(f"{n[:3]}{n[-6:-3]} {p['eo:cloud_cover']:.2f}/{p.get('s2:nodata_pixel_percentage',0):.0f}")
    return '|'.join(o)
with ThreadPoolExecutor(20) as ex: R=dict(zip([(t,d) for d in D for t in TT],ex.map(g,[(t,d) for d in D for t in TT])))
for d in D: print(d,*[f'{t}:{R[t,d]}' for t in TT],sep='  ')
