# sobra.py : archivos, funciones, imports y estilos que ya nadie usa. Es una lista para revisar a mano, no para borrar a ciegas
import subprocess,re,os
F=subprocess.check_output(['git','ls-files'],text=True).split('\n')[:-1]; txt={}
for f in F:
    if f.endswith(('.js','.mjs','.ts','.tsx','.html','.css','.py','.sh','.json','.brs','.xml','.webmanifest','.yml')) and os.path.exists(f) and os.path.getsize(f)<3e6: txt[f]=open(f,errors='ignore').read()
app={f:t for f,t in txt.items() if not f.startswith(('traspaso/','tests/','vuela/listo/','vuela/pruebas','vuela/motor','vuela/lib','vendor'))}
print('== archivos sin mención')
for f in F:
    if f.startswith(('traspaso/','tests/','modelo/','.','roku/','vuela/datos/','motor/','fonts/','vendor/','vuela/listo')) or f.endswith('.md'): continue
    b=os.path.basename(f); st=b.rsplit('.',1)[0]
    if not any(b in t for g,t in app.items() if g!=f): print(' ',f,os.path.getsize(f),'(parcial)' if any(st in t or st.split('-')[0]+'-' in t for g,t in app.items() if g!=f) else '')
print('== datos'); 
for d in sorted({f.split('/')[2] for f in F if f.startswith('vuela/datos/')}):
    if not any(d in t for g,t in app.items()): print('  sin mención',d)
print('== exports nadie importa')
J={f:t for f,t in app.items() if f.startswith(('vuela/js/','motor/src'))}
for f,t in J.items():
    for m in re.finditer(r'export (?:async )?(?:function|class|const|let) (\w+)',t):
        n=m.group(1); r=re.compile(r'(?<![\w$.])'+n+r'(?![\w$])')
        fu=any(r.search(u) for g,u in txt.items() if g!=f and not g.startswith('vuela/listo')); de=len(r.findall(t))
        if not fu: print('  ',f,n,'usos dentro',de-1)
print('== imports sin uso')
for f,t in txt.items():
    if f.startswith(('vuela/js/','motor/src','vista')) or f=='index.html':
        for m in re.finditer(r'import \{([^}]*)\} from',t):
            for n in m.group(1).split(','):
                n=n.strip().split(' as ')[-1].strip()
                if n and len(re.findall(r'(?<![\w$])'+re.escape(n)+r'(?![\w$])',t))<2: print('  ',f,n)
print('== funciones locales sin uso')
for f,t in J.items():
    for m in re.finditer(r'(?<![\w.])function (\w+)\(|(?:const|let) (\w+) = (?:async )?\(',t):
        n=m.group(1) or m.group(2)
        if len(re.findall(r'(?<![\w$])'+n+r'(?![\w$])',t))<2 and not any(re.search(r'(?<![\w$])'+n+r'(?![\w$])',u) for g,u in txt.items() if g!=f and not g.startswith('vuela/listo')): print('  ',f,n)
print('== métodos sin uso')
al='\n'.join(t for f,t in txt.items() if not f.startswith('vuela/listo'))
for f,t in J.items():
    if f.endswith('.js'):
        for m in re.finditer(r'\n  (?:async |get |set )?(\w+)\([^)\n]*\) \{',t):
            n=m.group(1)
            if n not in('constructor','if','for','while','switch') and len(re.findall(r'(?<![\w$])'+n+r'(?![\w$])',al))<2: print('  ',f,n)
print('== ids y clases de estilo sin uso')
h='\n'.join(t for f,t in app.items() if f.startswith('vuela/') and not f.endswith('.css')); c=app['vuela/estilo.css']
for n in sorted(set(re.findall(r'[#.]([a-zA-Z][\w-]*)(?=[^{}]*\{)',re.sub(r'/\*.*?\*/','',c,flags=re.S)))):
    if not re.search(r'(?<![\w-])'+n+r'(?![\w-])',h): print('  vuela',n)
h=txt['index.html']+'\n'.join(t for f,t in app.items() if '/' not in f and f.endswith('.js'))
for f in ('style.css',):
    for n in sorted(set(re.findall(r'[#.]([a-zA-Z][\w-]*)(?=[^{}]*\{)',re.sub(r'/\*.*?\*/','',app[f],flags=re.S)))):
        if not re.search(r'(?<![\w-])'+n+r'(?![\w-])',h): print('  raíz',n)
