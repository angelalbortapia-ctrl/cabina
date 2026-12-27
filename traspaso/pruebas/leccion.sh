#!/bin/bash
# leccion.sh puerto indice...
p=$1; shift; for i in "$@"; do python3 - $i > /tmp/L$p.json <<'P'
import sys,json
s=open('/home/user/pw/pilotos.js').read()
print(json.dumps(dict(w=390,h=844,ini='',n=0,js="window.eval(%s);const r=window.pilota(%s);return V.VUELOS[%s].id+' '+r.t+'s '+r.est+' roto '+r.roto+' '+r.fin.slice(0,170)+' || motor '+V.av.ctl.motor+' '+r.log.slice(-1)"%(json.dumps(s),sys.argv[1],sys.argv[1]))))
P
curl -s -m 58 localhost:$p -d @/tmp/L$p.json; echo; done
