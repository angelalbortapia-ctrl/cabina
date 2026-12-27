#!/bin/bash
# jun.sh a b c... : junta esas capturas en /tmp/n.png
python3 - "$@" <<'P'
import sys
from PIL import Image
b=[Image.open(f'{i}.png').convert('RGB') for i in sys.argv[1:]]
b=[i.resize((int(i.width*900/i.height),900)) for i in b];o=Image.new('RGB',(sum(i.width for i in b),900));x=0
for i in b:o.paste(i,(x,0));x+=i.width
o.save('/tmp/n.png')
P
