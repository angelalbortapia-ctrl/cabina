#!/bin/bash
# fal.sh puerto c|k 'falla,falla' : el instructor vuela el circuito completo con lo que se le pasó en la revisión
sed -e "s/V.empieza(V.VUELOS.find(x=>x.id==\"com\"));/V.rev.hecha=true;V.rev.id='$2';V.rev.falta='$3'.split(',');V.empieza(V.VUELOS.find(x=>x.id==\"com\"));/" comv.sh > /tmp/f$1.sh; bash /tmp/f$1.sh $1 $2 ${4:-900}
