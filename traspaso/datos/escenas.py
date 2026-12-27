import requests,re,json,sys
from concurrent.futures import ThreadPoolExecutor
S='https://sentinel-cogs.s3.us-west-2.amazonaws.com/'
def ls(p): return requests.get(S,params={'list-type':'2','delimiter':'/','prefix':p}).text
def meta(a):
    t,m,n=a; r=requests.get(f'{S}sentinel-s2-l2a-cogs/14/Q/{t}/{m}/{n}/{n}.json')
    if r.status_code!=200: return None
    p=r.json()['properties']; return (p.get('eo:cloud_cover',99),p.get('s2:nodata_pixel_percentage',99),t,m,n)
J=[]
for t in sys.argv[1:]:
    for m in ['2025/11','2025/12','2026/1','2026/2','2026/10','2026/11','2026/12']:
        for n in sorted(set(re.findall(r'S2[ABC]_\w+?_L2A',ls(f'sentinel-s2-l2a-cogs/14/Q/{t}/{m}/')))): J.append((t,m,n))
with ThreadPoolExecutor(24) as ex: R=[x for x in ex.map(meta,J) if x]
for t in sys.argv[1:]:
    print(t); [print('  ',*x) for x in sorted([r for r in R if r[2]==t and r[1]<30],key=lambda r:r[0])[:7]]
