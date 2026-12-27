#!/bin/bash
# jj.sh puerto w h salida js : corre js en la página ya abierta
python3 - "$@" > /tmp/j$1.json <<'P'
import sys,json
p,w,h,out,js=sys.argv[1:6]; d=dict(w=int(w),h=int(h),ini='',js=js)
if out!='-': d.update(out=out,n=1)
else: d['n']=0
print(json.dumps(d))
P
curl -s -m 170 localhost:$1 -d @/tmp/j$1.json; echo
