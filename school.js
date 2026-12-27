// Contenido de la escuela. Temario de piloto privado de ala fija (AFAC) contrastado con OACI Anexo 1/2 y FAA PHAK.
// q: pregunta, o: opciones, a: índice correcto, e: explicación
window.ESCUELA = {
ruta: {
  titulo: 'Tu ruta a la licencia de piloto privado',
  pasos: [
    ['Certificado médico', 'Examen psicofísico inicial con un médico examinador de aviación. Sin él no puedes volar solo ni tramitar el permiso de alumno.'],
    ['Permiso de alumno', 'La escuela tramita ante la AFAC tu permiso de formación. Vale 2 años (Art. 27 del Reglamento de licencias). Pide bachillerato terminado (Art. 25).'],
    ['Teoría en tierra', 'Las escuelas reparten unas 230 horas en 9 materias: aerodinámica, aeronaves y motores, meteorología, navegación, reglamentación, control de tránsito aéreo, telecomunicaciones, operaciones y técnicas de vuelo.'],
    ['40 horas de vuelo', 'Art. 50: mínimo 40 h en bitácora. 20 h con instructor en VFR, 5 h solo, 5 h de travesía entre puntos a 270 km (150 NM) o más con 2 aterrizajes en puntos distintos, y 5 h dentro de los 2 meses antes de solicitar.'],
    ['Examen teórico', 'Se aprueba con 80% de respuestas correctas (Art. 12). Esta escuela usa la misma meta.'],
    ['Examen práctico', 'Con un inspector verificador de la AFAC, en avión o simulador aprobado (Art. 11).'],
    ['Licencia', 'Vale 3 años (Art. 39). Para revalidar: 3 h de vuelo en los últimos 2 meses de vigencia (Art. 41). Permite volar sin fines de lucro aviones de hasta 5,700 kg (Art. 51).'],
  ],
  fuente: 'Reglamento para la expedición de permisos, licencias y certificados de capacidad del personal técnico aeronáutico (DOF, versión 30-08-2023), arts. 11, 12, 25, 27, 39, 41, 50 y 51.'
},
materias: [
{
 id:'aer', nombre:'Aerodinámica', color:'#0a84ff',
 lecciones:[
  {t:'Las cuatro fuerzas', p:[
   'En vuelo recto y nivelado a velocidad constante, sustentación = peso y empuje = resistencia. Cualquier cambio rompe ese equilibrio y el avión acelera, sube o baja.',
   'La sustentación sale de la ecuación L = ½·ρ·V²·S·CL. Tú controlas V (velocidad) con potencia y actitud, y CL con el ángulo de ataque y los flaps. ρ (densidad) la pone el día: calor y altura la reducen.',
   'Duplicar la velocidad multiplica la sustentación por cuatro. Por eso un pequeño cambio de velocidad en la aproximación se nota tanto.',
   'La resistencia total = parásita (crece con V²: forma, fricción, interferencia) + inducida (crece al bajar la velocidad, nace de los vórtices de punta de ala). Donde se cruzan está la mínima resistencia total, que coincide con la mejor velocidad de planeo (L/D máx).'
  ], k:['L = ½ρV²SCL','Parásita sube con la velocidad; inducida sube al ir lento','L/D máx = mejor planeo']},
  {t:'Ángulo de ataque y pérdida', p:[
   'El ángulo de ataque es el ángulo entre la cuerda del ala y el viento relativo, no entre el avión y el horizonte. Puedes entrar en pérdida con la nariz abajo.',
   'El ala entra en pérdida siempre al mismo ángulo de ataque crítico (unos 16° a 18° en un perfil típico de avioneta), a cualquier velocidad, peso o actitud.',
   'La velocidad de pérdida sí cambia: sube con el peso, con el factor de carga en virajes y con el centro de gravedad adelantado. En un viraje de 60° el factor de carga es 2 g y la pérdida sube √2, unas 1.41 veces.',
   'Recuperación estándar: bajar la nariz para reducir el ángulo de ataque, nivelar alas, potencia máxima y recuperar sin entrar en una segunda pérdida.',
   'Barrena: pérdida con guiñada. Recuperación PARE (Cessna/FAA): potencia a ralentí, alerones neutros, timón contrario a la rotación, timón de profundidad adelante; al parar la rotación, neutraliza y sal del picado.'
  ], k:['Pérdida = ángulo de ataque crítico','Viraje 60°: 2 g, Vs ×1.41','Barrena: potencia fuera, timón contrario, bastón adelante']},
  {t:'Estabilidad, controles y efectos', p:[
   'Ejes: longitudinal (alabeo, alerones), lateral (cabeceo, timón de profundidad) y vertical (guiñada, timón de dirección). Los tres se cruzan en el centro de gravedad.',
   'Estabilidad estática positiva: tras una perturbación, el avión tiende a volver. El diedro da estabilidad lateral; la deriva vertical, direccional; el estabilizador horizontal detrás del CG, longitudinal.',
   'Guiñada adversa: al alabear, el ala que sube genera más sustentación y más resistencia inducida, y la nariz se va hacia el lado contrario. Se corrige con timón coordinado (bolita centrada).',
   'Factores de giro a la izquierda en hélice que gira a la derecha vista desde la cabina: torque, estela helicoidal, efecto giroscópico y factor P. Se notan más con mucha potencia y baja velocidad, como en el despegue: se corrige con pie derecho.',
   'Efecto suelo: a menos de una envergadura del suelo baja la resistencia inducida. El avión "flota" en el aterrizaje y puede despegar antes de tener velocidad para subir fuera del efecto.'
  ], k:['Alerones = alabeo, profundidad = cabeceo, dirección = guiñada','Guiñada adversa se corrige con pie','Efecto suelo: menos resistencia inducida']}
 ],
 tarjetas:[
  ['¿Qué es el ángulo de ataque?','El ángulo entre la cuerda del ala y el viento relativo.'],
  ['¿A qué ángulo entra en pérdida un ala?','Siempre al ángulo de ataque crítico, sin importar velocidad o actitud.'],
  ['Factor de carga en viraje nivelado de 60°','2 g. La velocidad de pérdida aumenta ~41%.'],
  ['¿Qué resistencia aumenta al volar más lento?','La resistencia inducida.'],
  ['¿Qué resistencia aumenta con la velocidad?','La parásita (crece con el cuadrado de la velocidad).'],
  ['Mejor velocidad de planeo','Donde la relación sustentación/resistencia es máxima (L/D máx).'],
  ['Guiñada adversa','La nariz se va al lado contrario del alabeo por la resistencia del ala que sube. Se corrige con timón.'],
  ['Efecto suelo','Reducción de resistencia inducida a menos de una envergadura del suelo.'],
  ['Factor P','La pala que baja tiene más ángulo de ataque con la nariz alta: tira a la izquierda.'],
  ['¿Qué pasa con la densidad en un día caluroso en MMMX?','Baja: el avión necesita más pista y sube peor.'],
  ['Eje del alabeo','Longitudinal, controlado por los alerones.'],
  ['Recuperación de barrena (PARE)','Potencia a ralentí, alerones neutros, timón contrario a la rotación, profundidad adelante.']
 ],
 quiz:[
  {q:'Si duplicas la velocidad sin cambiar el ángulo de ataque, la sustentación:',o:['Se duplica','Se multiplica por cuatro','No cambia','Se reduce a la mitad'],a:1,e:'La sustentación depende de V²: 2² = 4.'},
  {q:'Un ala entra en pérdida cuando:',o:['La velocidad baja de la Vs publicada','Excede el ángulo de ataque crítico','La nariz sube más de 15°','El motor pierde potencia'],a:1,e:'La pérdida depende del ángulo de ataque; la Vs publicada solo vale en condiciones de referencia.'},
  {q:'En un viraje nivelado de 60° el factor de carga es:',o:['1.15 g','1.41 g','2 g','3 g'],a:2,e:'n = 1/cos 60° = 2.'},
  {q:'La resistencia inducida es mayor:',o:['A alta velocidad','A baja velocidad y alto ángulo de ataque','En descenso','Con el tren arriba'],a:1,e:'Nace de los vórtices de punta, más fuertes con alto ángulo de ataque.'},
  {q:'La mejor velocidad de planeo corresponde a:',o:['Vx','La velocidad de pérdida','La relación L/D máxima','Vne'],a:2,e:'Con L/D máx recorres la mayor distancia por cada pie que pierdes.'},
  {q:'La guiñada adversa se corrige con:',o:['Alerones','Timón de dirección coordinado','Compensador','Más potencia'],a:1,e:'El pie del lado del viraje mantiene la bolita centrada.'},
  {q:'En el despegue, el avión tiende a irse a la izquierda principalmente por:',o:['El viento cruzado','Torque, estela, factor P y efecto giroscópico','El diedro','La guiñada adversa'],a:1,e:'Son los efectos de una hélice que gira a la derecha vista desde la cabina.'},
  {q:'El efecto suelo puede hacer que el avión:',o:['Entre en pérdida antes','Despegue antes de tener velocidad para subir','Pierda empuje','Aumente la resistencia inducida'],a:1,e:'Al salir del efecto suelo vuelve la resistencia inducida y el avión puede hundirse.'},
  {q:'Al aumentar el peso, la velocidad de pérdida:',o:['Baja','Sube','No cambia','Solo cambia en virajes'],a:1,e:'Necesitas más sustentación para el mismo ángulo de ataque crítico.'},
  {q:'Para recuperar una pérdida lo primero es:',o:['Aplicar potencia','Bajar la nariz y reducir el ángulo de ataque','Subir flaps','Alabear'],a:1,e:'Sin reducir el ángulo de ataque el ala no vuelve a volar.'},
  {q:'¿Qué superficie da estabilidad longitudinal?',o:['La deriva','El estabilizador horizontal','Los alerones','Los flaps'],a:1,e:'El estabilizador horizontal detrás del CG amortigua el cabeceo.'},
  {q:'Un CG muy adelantado provoca:',o:['Menor velocidad de pérdida','Mayor velocidad de pérdida y más fuerza en la profundidad','Menor estabilidad','Barrenas planas'],a:1,e:'La cola debe empujar más hacia abajo: más carga en el ala.'},
  {q:'La densidad del aire disminuye con:',o:['Frío y baja altura','Calor, altura y humedad','Presión alta','Viento fuerte'],a:1,e:'Calor, altura y humedad bajan la densidad y el rendimiento.'},
  {q:'El diedro aporta estabilidad:',o:['Longitudinal','Lateral','Direccional','Ninguna'],a:1,e:'Ayuda a volver a alas niveladas tras un alabeo.'}
 ]
},
{
 id:'mot', nombre:'Aeronaves y motores', color:'#5e5ce6',
 lecciones:[
  {t:'Motor de pistón', p:[
   'La avioneta típica de escuela (Cessna 152/172, Piper PA-28) usa un motor de 4 cilindros opuestos, enfriado por aire, de 4 tiempos: admisión, compresión, explosión y escape.',
   'Doble encendido: dos magnetos independientes y dos bujías por cilindro. Son autónomos de la batería; si apagas el máster, el motor sigue. En la prueba de magnetos (run-up) buscas una caída de RPM dentro de lo que pide el manual y una diferencia pequeña entre ambos.',
   'Mezcla: a más altura el aire es menos denso y hay que empobrecer. En aeropuertos altos como Toluca (8,466 ft) o MMMX (7,316 ft) se empobrece incluso para despegar, según el manual del avión.',
   'Hielo en el carburador: se forma con humedad alta entre unos -7 °C y 21 °C, incluso con cielo despejado. Síntoma en hélice de paso fijo: caída de RPM. Remedio: calefacción al carburador; primero empeora un poco y luego sube.',
   'Detonación: combustión explosiva por mezcla pobre, combustible de octanaje bajo o temperatura alta. Preignición: encendido antes de la chispa por un punto caliente.'
  ], k:['Dos magnetos, dos bujías por cilindro','Empobrece en altura','Hielo de carburador: baja de RPM, aplica calefacción']},
  {t:'Combustible, eléctrico y hélice', p:[
   'AVGAS 100LL es azul. Usar un octanaje menor del indicado puede causar detonación. Jet A (turbosina) es incolora o paja y nunca va en un motor de pistón.',
   'Drena los tanques en la prealistación: el agua se va al fondo y se ve como burbujas transparentes.',
   'Sistema eléctrico: batería + alternador. Si el amperímetro marca descarga sostenida, el alternador falló: apaga lo que no necesites y aterriza pronto.',
   'Hélice de paso fijo: la RPM depende de la potencia y la velocidad. Hélice de paso variable: controlas RPM con la palanca azul y presión de admisión con la negra. Para subir potencia: mezcla, hélice y luego gases; para bajar: gases, hélice y mezcla.'
  ], k:['100LL azul','Drenar siempre','Paso variable: sube hélice antes que gases']},
  {t:'Instrumentos', p:[
   'Sistema pitot-estático: velocímetro (pitot + estática), altímetro y variómetro (solo estática). Pitot tapado: el velocímetro se comporta como altímetro. Estática tapada: altímetro congelado; usa la estática alterna si la hay.',
   'Giroscópicos: horizonte artificial y direccional (por vacío en avionetas clásicas) y coordinador de viraje (eléctrico). Revisa la succión en el arranque.',
   'Brújula magnética: errores de aceleración (ANDS en el hemisferio norte: acelerar marca Norte, desacelerar marca Sur en rumbos este u oeste) y de viraje al pasar por el norte o el sur.',
   'Colores del velocímetro: arco blanco = rango de flaps (Vso a Vfe), verde = operación normal (Vs1 a Vno), amarillo = precaución, solo con aire calmo, línea roja = Vne.'
  ], k:['Pitot tapado = velocímetro como altímetro','ANDS','Arco blanco flaps, verde normal, amarillo aire calmo, rojo Vne']}
 ],
 tarjetas:[
  ['¿De qué color es la AVGAS 100LL?','Azul.'],
  ['¿Por qué hay dos magnetos?','Redundancia y mejor combustión: cada uno alimenta una bujía por cilindro.'],
  ['Síntoma de hielo en carburador (paso fijo)','Caída de RPM y motor áspero.'],
  ['Rango de temperatura para hielo de carburador','Aprox. -7 °C a 21 °C con humedad alta.'],
  ['Arco blanco del velocímetro','Rango de operación con flaps: de Vso a Vfe.'],
  ['Línea roja del velocímetro','Vne: nunca exceder.'],
  ['¿Qué instrumentos usan solo la toma estática?','Altímetro y variómetro.'],
  ['Pitot tapado con drenaje tapado','El velocímetro sube al subir y baja al bajar, como altímetro.'],
  ['ANDS','Acelerar Norte, Desacelerar Sur (error de la brújula en rumbos E-O, hemisferio norte).'],
  ['Amperímetro en descarga','Falla del alternador: reduce carga eléctrica y aterriza pronto.'],
  ['Orden para subir potencia (paso variable)','Mezcla, hélice, gases.'],
  ['Detonación','Combustión explosiva por mezcla pobre, octanaje bajo o motor caliente.']
 ],
 quiz:[
  {q:'Si apagas el interruptor máster con el motor en marcha:',o:['El motor se apaga','El motor sigue: los magnetos son independientes','Se apagan los magnetos','Falla el carburador'],a:1,e:'Los magnetos generan su propia chispa.'},
  {q:'La primera señal de hielo en el carburador con hélice de paso fijo es:',o:['Subida de temperatura de aceite','Caída de RPM','Subida de RPM','Baja presión de combustible'],a:1,e:'El hielo restringe el flujo de aire y mezcla.'},
  {q:'Al aplicar calefacción al carburador con hielo formado, la RPM:',o:['Sube de inmediato','Baja un poco y luego sube','No cambia','Baja y se queda baja'],a:1,e:'El aire caliente es menos denso y el agua derretida pasa por el motor.'},
  {q:'La AVGAS 100LL es de color:',o:['Verde','Roja','Azul','Transparente'],a:2,e:'100LL es azul.'},
  {q:'Con la toma estática tapada, el altímetro:',o:['Marca cero','Se queda en la última altura','Sube rápido','Marca la velocidad'],a:1,e:'Sin cambio de presión estática el altímetro se congela.'},
  {q:'Con el pitot y su drenaje tapados, al subir el velocímetro:',o:['Baja','Sube','Se queda fijo','Marca cero'],a:1,e:'Atrapa la presión de impacto y solo cambia la estática.'},
  {q:'El arco verde del velocímetro va de:',o:['Vso a Vfe','Vs1 a Vno','Vno a Vne','Vx a Vy'],a:1,e:'Operación normal.'},
  {q:'En un aeropuerto alto como Toluca, antes del despegue normalmente:',o:['Se enriquece al máximo siempre','Se ajusta la mezcla según el manual','Se apaga un magneto','Se usa calefacción al carburador'],a:1,e:'En altura muchos manuales piden empobrecer para máxima potencia.'},
  {q:'Rumbo oeste en el hemisferio norte, aceleras. La brújula indica momentáneamente un viraje hacia:',o:['El sur','El norte','El este','No cambia'],a:1,e:'ANDS: acelerar = Norte.'},
  {q:'El horizonte artificial en una avioneta clásica funciona con:',o:['Presión estática','Sistema de vacío','Pitot','Magnetos'],a:1,e:'Se revisa la succión en el arranque.'},
  {q:'La detonación se favorece con:',o:['Mezcla rica','Octanaje mayor','Mezcla pobre y motor caliente','Baja potencia'],a:2,e:'Combustible de menor octanaje y temperaturas altas también.'},
  {q:'Para reducir potencia en hélice de paso variable el orden es:',o:['Mezcla, hélice, gases','Gases, hélice, mezcla','Hélice, gases, mezcla','Gases, mezcla, hélice'],a:1,e:'Al revés que para aumentar.'},
  {q:'El agua en el combustible se detecta:',o:['Por el olor','En el fondo del drenaje como burbujas transparentes','En la parte superior del tanque','Con el indicador de cantidad'],a:1,e:'El agua es más densa que la gasolina.'},
  {q:'El coordinador de viraje normalmente es:',o:['De vacío','Eléctrico','Pitot-estático','Magnético'],a:1,e:'Así queda un instrumento giroscópico si falla el vacío.'}
 ]
},
{
 id:'met', nombre:'Meteorología', color:'#30b0c7',
 lecciones:[
  {t:'Atmósfera estándar y presión', p:[
   'Atmósfera estándar (ISA) al nivel del mar: 15 °C, 1013.25 hPa (29.92 inHg). Gradiente térmico: 2 °C por cada 1,000 ft. La presión baja aproximadamente 1 inHg por cada 1,000 ft cerca del suelo.',
   'En México los METAR dan el altímetro en pulgadas de mercurio (A3027 = 30.27 inHg). Lo ajustas en la ventanilla de Kollsman y el altímetro marca altitud sobre el nivel del mar (QNH).',
   'De alta a baja, cuidado abajo: si vuelas hacia menor presión sin reajustar, el altímetro marca más alto de lo que estás. Lo mismo de caliente a frío.',
   'En México la altitud de transición es 18,500 ft: por debajo usas QNH; por encima, 29.92 y niveles de vuelo.'
  ], k:['ISA: 15 °C y 29.92 inHg','2 °C por 1,000 ft','De alta a baja, cuidado abajo']},
  {t:'Altitud densidad: el enemigo en México', p:[
   'Altitud de presión = elevación + (29.92 - altímetro) × 1,000.',
   'Altitud densidad ≈ altitud de presión + 120 × (temperatura real - temperatura ISA a esa altitud).',
   'Ejemplo real en MMMX: elevación 7,316 ft, altímetro 30.20, 24 °C. Altitud de presión ≈ 7,036 ft. ISA ahí ≈ 1 °C. Altitud densidad ≈ 7,036 + 120 × 23 ≈ 9,800 ft. Tu avioneta se comporta como si estuviera casi a 10,000 ft.',
   'Más altitud densidad = carrera de despegue más larga, peor régimen de ascenso, menos potencia en motor sin turbo y velocidad verdadera mayor para la misma indicada. Planea despegues temprano, cuando está fresco.'
  ], k:['AP = elevación + (29.92 - altímetro)×1000','AD = AP + 120×(T - ISA)','Calor + altura = mucha más pista']},
  {t:'Nubes, viento y peligros', p:[
   'Nubes estables: estratiformes, aire suave, visibilidad pobre. Inestables: cúmulos, turbulencia, chubascos, buena visibilidad fuera de la lluvia.',
   'Cumulonimbo (CB): etapas de cúmulo (corrientes ascendentes), madurez (lluvia, ascendentes y descendentes, la más peligrosa) y disipación (descendentes). Mantente a 20 NM de una tormenta fuerte.',
   'Ráfagas descendentes (microburst) bajo una tormenta: primero ganas velocidad por viento de frente y luego la pierdes de golpe con viento de cola y descendente.',
   'Niebla de radiación: noches despejadas, viento calmo, temperatura y punto de rocío cerca. Típica en valles al amanecer. Niebla de advección: aire húmedo que se mueve sobre una superficie fría, común en costas.',
   'Temporada de lluvias en el centro de México (mayo a octubre): tormentas por la tarde. Vuela en la mañana.'
  ], k:['CB madura = peor etapa','20 NM de tormentas fuertes','Spread temperatura-rocío ≤ 2 °C: niebla posible']},
  {t:'Cómo leer un METAR y un TAF', p:[
   'METAR MMMX 141846Z 03008KT 10SM FEW030 SCT200 23/03 A3027 RMK ...: aeropuerto, día 14 a las 18:46 UTC, viento de 030° a 8 kt, visibilidad 10 millas, pocas nubes a 3,000 ft sobre el aeropuerto y dispersas a 20,000, temperatura 23 °C, rocío 3 °C, altímetro 30.27.',
   'Cobertura: FEW 1-2 octas, SCT 3-4, BKN 5-7, OVC 8. El techo es la capa más baja BKN u OVC (o visibilidad vertical VV).',
   'Fenómenos: RA lluvia, TS tormenta, BR neblina, FG niebla, HZ calima, FU humo. Intensidad: - ligero, + fuerte, VC en las cercanías.',
   'Categorías: VFR techo > 3,000 ft y visibilidad > 5 SM; MVFR 1,000-3,000 ft o 3-5 SM; IFR 500-999 ft o 1-3 SM; LIFR < 500 ft o < 1 SM.',
   'TAF: pronóstico de aeródromo. FM = desde esa hora cambia todo; BECMG = cambio gradual; TEMPO = cambios temporales; PROB30/40 = probabilidad.'
  ], k:['BKN/OVC = techo','VFR > 3,000 ft y > 5 SM','FM, BECMG, TEMPO, PROB']}
 ],
 tarjetas:[
  ['Temperatura y presión ISA al nivel del mar','15 °C y 29.92 inHg (1013.25 hPa).'],
  ['Gradiente térmico estándar','2 °C por cada 1,000 ft.'],
  ['"De alta a baja..."','...cuidado abajo: el altímetro marca más alto de lo real.'],
  ['Altitud de transición en México','18,500 ft.'],
  ['Fórmula de altitud de presión','Elevación + (29.92 - altímetro) × 1,000.'],
  ['Fórmula de altitud densidad','Altitud de presión + 120 × (T real - T ISA).'],
  ['BKN','Nublado de 5 a 7 octas. Cuenta como techo.'],
  ['Etapa más peligrosa de una tormenta','Madurez: corrientes ascendentes y descendentes, lluvia, granizo.'],
  ['Niebla de radiación','Noche despejada, viento calmo, temperatura y rocío cercanos.'],
  ['Categoría IFR','Techo 500-999 ft o visibilidad 1 a menos de 3 SM.'],
  ['TEMPO en un TAF','Cambios temporales, de menos de una hora cada vez.'],
  ['A3027','Altímetro 30.27 inHg.'],
  ['VV002','Visibilidad vertical 200 ft: cielo oscurecido, cuenta como techo.']
 ],
 quiz:[
  {q:'La temperatura ISA al nivel del mar es:',o:['0 °C','15 °C','20 °C','25 °C'],a:1,e:'15 °C y 29.92 inHg.'},
  {q:'Vuelas de una zona de alta presión a una de baja sin reajustar el altímetro. Vas:',o:['Más alto de lo indicado','Más bajo de lo indicado','A la altura indicada','Depende del viento'],a:1,e:'De alta a baja, cuidado abajo.'},
  {q:'MMMX elevación 7,316 ft, altímetro 30.12. La altitud de presión es aproximadamente:',o:['7,516 ft','7,116 ft','7,316 ft','6,916 ft'],a:1,e:'7,316 + (29.92 - 30.12)×1000 = 7,116 ft.'},
  {q:'Una altitud densidad alta produce:',o:['Despegues más cortos','Más carrera de despegue y menor ascenso','Más potencia','Menor velocidad verdadera'],a:1,e:'Aire menos denso para ala, hélice y motor.'},
  {q:'En un METAR, "BKN015" significa:',o:['Pocas nubes a 150 ft','Nublado de 5-7 octas a 1,500 ft','Cubierto a 15,000 ft','Dispersas a 1,500 ft'],a:1,e:'Alturas en centenas de pies sobre el aeródromo.'},
  {q:'Techo 800 ft y visibilidad 4 SM. La categoría es:',o:['VFR','MVFR','IFR','LIFR'],a:2,e:'Se toma la peor: el techo de 800 ft es IFR.'},
  {q:'La etapa de cúmulo de una tormenta se caracteriza por:',o:['Corrientes descendentes','Corrientes ascendentes','Lluvia intensa','Disipación'],a:1,e:'En madurez coexisten ambas.'},
  {q:'La niebla de radiación se forma típicamente:',o:['Con viento fuerte','En noches despejadas y viento calmo','Sobre el mar cálido','Por la tarde'],a:1,e:'El suelo se enfría y enfría el aire en contacto.'},
  {q:'En un TAF, "FM141800" indica:',o:['Un cambio gradual','Que desde el día 14 a las 18:00 UTC rige un pronóstico nuevo','Probabilidad 18%','Una tormenta a las 18'],a:1,e:'FM = from: cambio rápido y completo. Lleva día, hora y minutos.'},
  {q:'"-TSRA" en un METAR es:',o:['Lluvia fuerte','Tormenta con lluvia ligera','Niebla','Llovizna'],a:1,e:'- ligero, TS tormenta, RA lluvia.'},
  {q:'¿Qué distancia mínima se recomienda de una tormenta fuerte?',o:['2 NM','5 NM','20 NM','50 NM'],a:2,e:'Granizo y turbulencia pueden alcanzar varios kilómetros.'},
  {q:'El hielo de carburador es más probable con:',o:['Aire muy seco y caliente','Humedad alta entre -7 y 21 °C','Temperaturas bajo -20 °C','Solo con nubes'],a:1,e:'Puede formarse con cielo despejado.'},
  {q:'Un microburst en la aproximación primero produce:',o:['Pérdida de velocidad','Ganancia de velocidad por viento de frente','Turbulencia ligera','Nada'],a:1,e:'Después viene la descendente y el viento de cola.'},
  {q:'La diferencia entre temperatura y rocío de 1 °C anuncia:',o:['Aire seco','Posible niebla o nubes bajas','Tormenta segura','Viento fuerte'],a:1,e:'El aire está casi saturado.'}
 ]
},
{
 id:'nav', nombre:'Navegación aérea', color:'#34c759',
 lecciones:[
  {t:'Rumbos, variación y desvío', p:[
   'Rumbo verdadero (carta) ± variación magnética = rumbo magnético ± desvío = rumbo de brújula. Regla: "Este es menos, Oeste es más" (East is least, West is best).',
   'En el centro de México la variación es de unos 4° Este: a un curso verdadero de 090° le corresponde un magnético de unos 086°. En Tijuana pasa de 10° Este y en Cancún ya es Oeste. Revísala en la carta vigente porque cambia con los años.',
   'El desvío lo da la tarjeta de corrección junto a la brújula de cada avión.',
   'Las pistas se numeran por su rumbo magnético redondeado a decenas: la 23 está orientada a unos 230° magnéticos.'
  ], k:['RV ± var = RM ± desvío = RB','Este se resta, Oeste se suma','Pista 23 ≈ 230° magnéticos']},
  {t:'Viento y triángulo de velocidades', p:[
   'Velocidad verdadera (TAS) es la del avión respecto al aire; la velocidad sobre tierra (GS) suma el efecto del viento. Viento de frente reduce GS; de cola, la aumenta.',
   'Corrección de deriva: el rumbo se ajusta hacia el lado de donde viene el viento.',
   'Regla rápida para viento cruzado: componente cruzada ≈ velocidad del viento × seno del ángulo. A 30° es la mitad, a 45° unos 7/10, a 60° unos 9/10, a 90° todo.',
   'TAS aumenta unos 2% por cada 1,000 ft sobre la IAS. En MMMX, a 7,300 ft, una IAS de 65 kt es una TAS de unos 74 kt: tocas pista más rápido sobre el suelo.'
  ], k:['Corrige hacia el viento','Cruzado: 30° mitad, 60° 90%','TAS ≈ IAS + 2% por 1,000 ft']},
  {t:'Cartas, cálculos y radioayudas', p:[
   'Carta aeronáutica VFR: escala 1:500,000 (sectional) o 1:1,000,000 (WAC). Un minuto de latitud es una milla náutica (1,852 m).',
   'Tiempo = distancia / velocidad. Consumo = tiempo × galones por hora. Reserva VFR diurna mínima típica: 30 minutos a velocidad de crucero (OACI y FAA); revisa la regla vigente de la AFAC y la política de tu escuela.',
   'VOR: un radial es una línea que sale de la estación. Con la bandera en TO, el curso que seleccionaste te lleva hacia la estación; con FROM, te aleja de ella. Para saber en qué radial estás, centra la aguja con la bandera en FROM y lee el curso: si dice 090, estás al este de la estación.',
   'Identifica siempre la estación por su código Morse antes de usarla. GPS: verifica la base de datos y no navegues solo por la pantalla; sigue mirando afuera.'
  ], k:['1 minuto de latitud = 1 NM','Tiempo = D/V','Con FROM centrado lees tu radial']}
 ],
 tarjetas:[
  ['Rumbo verdadero 120°, variación 5° E. ¿Magnético?','115°.'],
  ['"Este es menos, Oeste es más"','Para pasar de verdadero a magnético se resta variación Este y se suma la Oeste.'],
  ['1 NM en metros','1,852 m.'],
  ['Componente cruzada con viento a 30° de la pista','La mitad de la velocidad del viento.'],
  ['TAS vs IAS en altura','TAS aumenta ~2% por cada 1,000 ft.'],
  ['Radial de un VOR','Línea magnética que sale de la estación.'],
  ['¿Para qué se escucha el Morse de una radioayuda?','Para confirmar que es la estación correcta y funciona.'],
  ['Pista 05','Orientada a unos 050° magnéticos.'],
  ['120 NM a 100 kt de GS','1 h 12 min.'],
  ['Consumo 8 gal/h en 1 h 30 min','12 galones.'],
  ['Escala de una carta sectional','1:500,000.']
 ],
 quiz:[
  {q:'Curso verdadero 270°, variación 5° E. El curso magnético es:',o:['275°','265°','270°','280°'],a:1,e:'Este es menos: 270 - 5 = 265.'},
  {q:'Viento de 40 kt a 30° de la pista. Componente cruzada aproximada:',o:['10 kt','20 kt','35 kt','40 kt'],a:1,e:'sen 30° = 0.5.'},
  {q:'Viento de 20 kt a 60° de la pista. Componente cruzada aproximada:',o:['10 kt','14 kt','17 kt','20 kt'],a:2,e:'sen 60° ≈ 0.87.'},
  {q:'Vas a 90 kt de velocidad sobre tierra. ¿Cuánto tardas en 45 NM?',o:['20 min','30 min','45 min','50 min'],a:1,e:'45/90 = 0.5 h.'},
  {q:'Viento del norte y curso 090°. Corriges el rumbo:',o:['A la derecha','A la izquierda, hacia el norte','No corriges','Depende de la TAS'],a:1,e:'Se apunta hacia de donde viene el viento.'},
  {q:'Un minuto de latitud equivale a:',o:['1 milla terrestre','1 NM','1 km','10 NM'],a:1,e:'Por eso la escala de latitud sirve para medir distancias.'},
  {q:'Para saber en qué radial estás, centras la aguja del VOR con:',o:['TO','FROM','OFF','Cualquiera'],a:1,e:'El radial sale de la estación.'},
  {q:'Con una IAS de 70 kt a 8,000 ft, la TAS aproximada es:',o:['70 kt','76 kt','81 kt','95 kt'],a:2,e:'+2% por 1,000 ft: 70 × 1.16 ≈ 81.'},
  {q:'El desvío de la brújula se obtiene de:',o:['La carta','La tarjeta de corrección del avión','El METAR','El VOR'],a:1,e:'Cada avión tiene su tarjeta.'},
  {q:'Consumo de 9 gal/h en un vuelo de 2 h 20 min:',o:['18 gal','21 gal','23 gal','27 gal'],a:1,e:'9 × 2.33 = 21.'},
  {q:'Antes de usar un VOR debes:',o:['Calibrarlo','Identificarlo por su Morse','Llamar a la torre','Apagar el GPS'],a:1,e:'Confirma estación correcta y en servicio.'},
  {q:'Con viento de frente, la velocidad sobre tierra es:',o:['Mayor que la TAS','Menor que la TAS','Igual','Igual a la IAS'],a:1,e:'El viento resta.'}
 ]
},
{
 id:'reg', nombre:'Reglamentación aérea', color:'#ff9f0a',
 lecciones:[
  {t:'Licencia y documentos', p:[
   'Requisitos de la licencia de piloto privado (Art. 50): 40 h, de ellas 20 con instructor en VFR, 5 solo, 5 de travesía de 270 km (150 NM) o más con dos aterrizajes en puntos distintos, y 5 h en los dos meses previos a la solicitud.',
   'El examen teórico se aprueba con 80% (Art. 12). El práctico, con un inspector verificador, en avión o simulador aprobado (Art. 11).',
   'La licencia vale 3 años (Art. 39) y para revalidar necesitas 3 h en los últimos 2 meses (Art. 41). Con ella vuelas sin fines de lucro aviones de hasta 5,700 kg (Art. 51).',
   'A bordo: certificado de aeronavegabilidad, certificado de matrícula, póliza de seguro, licencias y certificado médico vigentes, manual de vuelo y bitácora del avión.'
  ], k:['40 h: 20 doble, 5 solo, 5 travesía, 5 recientes','80% para aprobar','Licencia 3 años']},
  {t:'Reglas del aire', p:[
   'Derecho de paso: aeronaves que convergen a la misma altura, cede el paso quien tiene a la otra a su derecha. De frente, ambas viran a la derecha. Al alcanzar, se pasa por la derecha de la otra.',
   'Prioridad por categoría: globos > planeadores > dirigibles > aviones remolcando > aviones y helicópteros. Una aeronave en emergencia tiene prioridad sobre todas.',
   'En aproximación, la que está más baja en final tiene prioridad, pero no puede usar eso para cortarle el paso a otra.',
   'Alturas mínimas (OACI Anexo 2): sobre ciudades o reuniones de personas, 1,000 ft sobre el obstáculo más alto en 600 m alrededor; en otras zonas, 500 ft sobre el terreno o el agua.',
   'Niveles de crucero VFR por encima de 3,000 ft sobre el terreno: derrota magnética (tu trayectoria sobre el suelo, no el rumbo corregido por viento) 000-179, miles impares + 500 (5,500, 7,500, 9,500); 180-359, miles pares + 500 (6,500, 8,500, 10,500).'
  ], k:['Cede quien tiene al otro a su derecha','De frente: ambos a la derecha','Este impar + 500, oeste par + 500']},
  {t:'Mínimos VFR y espacio aéreo', p:[
   'Mínimos de condiciones visuales (Anexo 2) en espacio controlado: visibilidad 5 km por debajo de 10,000 ft y 8 km por encima; 1,500 m horizontal y 1,000 ft vertical de las nubes.',
   'En espacio no controlado a 3,000 ft o menos (o 1,000 ft sobre terreno, lo más alto): 5 km de visibilidad, libre de nubes y con la superficie a la vista.',
   'No se despega ni aterriza VFR en una zona de control si el techo es menor de 1,500 ft o la visibilidad menor de 5 km, salvo autorización especial del control.',
   'Velocidad máxima de 250 kt indicados por debajo de 10,000 ft en las clases donde aplica.',
   'El Valle de México es espacio aéreo muy complejo: MMMX, AIFA (MMSM) y Toluca (MMTO) comparten área terminal. Las escuelas vuelan en zonas y rutas publicadas; nunca entres sin autorización.'
  ], k:['5 km, 1,500 m horizontal, 1,000 ft vertical','CTR VFR: techo 1,500 ft y 5 km','250 kt bajo 10,000 ft']}
 ],
 tarjetas:[
  ['Horas mínimas de piloto privado (AFAC)','40 h: 20 doble mando VFR, 5 solo, 5 travesía, 5 en los últimos 2 meses.'],
  ['Calificación para aprobar el teórico AFAC','80%.'],
  ['Vigencia de la licencia de piloto privado','3 años.'],
  ['Peso máximo para el piloto privado (Art. 51)','5,700 kg.'],
  ['Dos aviones de frente','Ambos viran a la derecha.'],
  ['Dos aviones que convergen','Cede el que tiene al otro a su derecha.'],
  ['Altura mínima sobre ciudades','1,000 ft sobre el obstáculo más alto en 600 m.'],
  ['Nivel VFR con rumbo magnético 095°','Miles impares + 500: 7,500, 9,500, 11,500.'],
  ['Nivel VFR con rumbo magnético 250°','Miles pares + 500: 8,500, 10,500.'],
  ['Separación de nubes VFR en espacio controlado','1,500 m horizontal y 1,000 ft vertical.'],
  ['Mínimos para operar VFR en una zona de control','Techo 1,500 ft y visibilidad 5 km.'],
  ['Prioridad más alta en el aire','Aeronave en emergencia; luego globos.']
 ],
 quiz:[
  {q:'Horas solo mínimas para la licencia de piloto privado (Art. 50):',o:['3 h','5 h','10 h','20 h'],a:1,e:'5 h de vuelo solo.'},
  {q:'La travesía exigida debe ser entre puntos separados al menos:',o:['100 km','150 km','270 km','500 km'],a:2,e:'270 km (150 NM) con dos aterrizajes en puntos distintos.'},
  {q:'El examen teórico de la AFAC se aprueba con:',o:['70%','75%','80%','90%'],a:2,e:'Art. 12 del reglamento.'},
  {q:'Dos aviones convergen a la misma altura. Tiene el paso:',o:['El más rápido','El que está a la derecha del otro','El más grande','El que va más alto'],a:1,e:'Cede quien tiene al otro a su derecha.'},
  {q:'Al alcanzar a otro avión debes pasar:',o:['Por arriba','Por la izquierda','Por la derecha','Por abajo'],a:2,e:'Se adelanta por la derecha.'},
  {q:'Con rumbo magnético 160° en VFR a más de 3,000 ft AGL, un nivel correcto es:',o:['6,500 ft','7,500 ft','8,000 ft','8,500 ft'],a:1,e:'000-179: impares + 500.'},
  {q:'La altura mínima sobre una ciudad es:',o:['500 ft sobre el terreno','1,000 ft sobre el obstáculo más alto en 600 m','2,000 ft','1,500 ft'],a:1,e:'OACI Anexo 2.'},
  {q:'La separación vertical mínima de las nubes en VFR en espacio controlado es:',o:['500 ft','1,000 ft','1,500 ft','2,000 ft'],a:1,e:'300 m (1,000 ft) vertical y 1,500 m horizontal.'},
  {q:'Visibilidad mínima VFR por debajo de 10,000 ft en espacio controlado:',o:['1.5 km','3 km','5 km','8 km'],a:2,e:'8 km por encima de 10,000 ft.'},
  {q:'Para despegar VFR en una zona de control sin autorización especial necesitas:',o:['Techo 1,000 ft y 3 km','Techo 1,500 ft y 5 km','Techo 3,000 ft y 8 km','Cielo despejado'],a:1,e:'Anexo 2.'},
  {q:'¿Quién tiene prioridad entre un planeador y un avión remolcando?',o:['El avión remolcando','El planeador','El más bajo','El más rápido'],a:1,e:'Globos > planeadores > dirigibles > remolque > resto.'},
  {q:'La licencia de piloto privado tiene vigencia de:',o:['1 año','2 años','3 años','5 años'],a:2,e:'Art. 39.'},
  {q:'Para revalidar la licencia necesitas en los últimos 2 meses:',o:['1 h','3 h','5 h','10 h'],a:1,e:'Art. 41.'},
  {q:'Velocidad máxima por debajo de 10,000 ft donde aplica el límite:',o:['200 kt','250 kt','280 kt','300 kt'],a:1,e:'250 kt indicados.'}
 ]
},
{
 id:'atc', nombre:'Control de tránsito aéreo', color:'#ff375f',
 lecciones:[
  {t:'Servicios y espacio aéreo', p:[
   'Servicios de tránsito aéreo: control (torre, aproximación, centro), información de vuelo y alerta. SENEAM presta los servicios en México.',
   'Torre controla el aeródromo y su circuito; aproximación (por ejemplo, Aproximación México) el área terminal; el centro (Centro México, Monterrey, Mazatlán, Mérida) las aerovías.',
   'Clases de espacio aéreo de OACI: A solo IFR; B a E controlados con distintos servicios para VFR; F y G no controlados. En clase C y D el VFR necesita autorización y radio.',
   'Plan de vuelo: obligatorio para vuelos en espacio controlado y travesías; incluye matrícula, tipo, reglas de vuelo, ruta, nivel, tiempo estimado, autonomía y personas a bordo.'
  ], k:['Torre, aproximación, centro','A solo IFR; F y G no controlados','Plan de vuelo: autonomía y POB']},
  {t:'El circuito de tránsito', p:[
   'Tramos: despegue (upwind), viento cruzado (crosswind), viento en cola (downwind), base y final. Normalmente con virajes a la izquierda, salvo que se publique lo contrario.',
   'Altura típica del circuito para avionetas: 1,000 ft sobre el terreno. Entra al tramo de viento en cola a 45° y a la altura de circuito.',
   'En el tramo de viento en cola, frente al número de la pista, reduces potencia y empiezas el descenso; en base, flaps según el manual; en final, velocidad estabilizada.',
   'Ida y vuelta: torre te autoriza a rodar, a alinearte y a despegar por separado. "Alinee y espere" no es autorización para despegar.'
  ], k:['Despegue, cruzado, viento en cola, base, final','1,000 ft AGL','Alinee y espere ≠ despegue']},
  {t:'Señales luminosas y transponder', p:[
   'Verde fija: en vuelo, autorizado a aterrizar; en tierra, autorizado a despegar.',
   'Roja fija: en vuelo, ceda el paso y siga en circuito; en tierra, alto.',
   'Destellos verdes: en vuelo, regrese para aterrizar; en tierra, autorizado a rodar. Destellos rojos: en vuelo, aeródromo peligroso, no aterrice; en tierra, despeje el área de aterrizaje.',
   'Destellos blancos: en vuelo, aterrice en este aeródromo y vaya a plataforma; en tierra, regrese al punto de partida. Luz roja pirotécnica: no aterrice por ahora.',
   'Transponder: 7500 interferencia ilícita, 7600 falla de comunicaciones, 7700 emergencia. Modo C transmite tu altitud. Al cambiar código evita pasar por estos números.'
  ], k:['Verde fija: aterrice o despegue','Roja fija en tierra: alto','7500, 7600, 7700']}
 ],
 tarjetas:[
  ['Verde fija en vuelo','Autorizado a aterrizar.'],
  ['Verde fija en tierra','Autorizado a despegar.'],
  ['Destellos verdes en tierra','Autorizado a rodar.'],
  ['Roja fija en vuelo','Ceda el paso y siga en circuito.'],
  ['Destellos rojos en vuelo','Aeródromo peligroso, no aterrice.'],
  ['Destellos blancos en tierra','Regrese al punto de partida.'],
  ['Código 7600','Falla de comunicaciones.'],
  ['Código 7700','Emergencia.'],
  ['Código 7500','Interferencia ilícita.'],
  ['Altura típica del circuito de avionetas','1,000 ft sobre el terreno.'],
  ['Entrada estándar al circuito','A 45° del tramo de viento en cola, a altura de circuito.'],
  ['Clase de espacio aéreo solo IFR','Clase A.']
 ],
 quiz:[
  {q:'En vuelo ves una luz verde fija desde la torre. Significa:',o:['Regrese para aterrizar','Autorizado a aterrizar','Ceda el paso','Aeródromo cerrado'],a:1,e:'En tierra sería autorizado a despegar.'},
  {q:'En tierra ves destellos verdes:',o:['Autorizado a despegar','Autorizado a rodar','Alto','Regrese al punto de partida'],a:1,e:'Destellos verdes en tierra = rodaje.'},
  {q:'Destellos rojos en vuelo:',o:['Aterrice de inmediato','Aeródromo peligroso, no aterrice','Siga en circuito','Autorizado'],a:1,e:'En tierra: despeje el área de aterrizaje.'},
  {q:'Pierdes la radio. Pones en el transponder:',o:['7500','7600','7700','1200'],a:1,e:'7600 = falla de comunicaciones.'},
  {q:'La instrucción "alinee y espere" te autoriza a:',o:['Despegar','Entrar a la pista y esperar','Rodar a plataforma','Cruzar la pista'],a:1,e:'Necesitas otra autorización para despegar.'},
  {q:'El tramo paralelo a la pista en sentido contrario al aterrizaje es:',o:['Base','Viento en cola','Viento cruzado','Final'],a:1,e:'Downwind.'},
  {q:'La entrada recomendada al circuito es:',o:['Directo a final','A 45° del viento en cola','Por base','Por encima de la pista a 500 ft'],a:1,e:'A altura de circuito.'},
  {q:'Salvo publicación, los virajes del circuito son:',o:['A la derecha','A la izquierda','Libres','Según el viento'],a:1,e:'Circuito izquierdo estándar.'},
  {q:'¿Qué servicio cubre las aerovías en ruta?',o:['Torre','Aproximación','Centro de control','Plataforma'],a:2,e:'Centro de control de área.'},
  {q:'El modo C del transponder transmite:',o:['Tu velocidad','Tu altitud de presión','Tu posición GPS','Tu matrícula'],a:1,e:'Modo S agrega identificación y más datos.'},
  {q:'Clase de espacio aéreo donde solo se permiten vuelos IFR:',o:['A','C','D','G'],a:0,e:'Clase A.'},
  {q:'Luz roja fija con el avión en tierra:',o:['Ruede con cuidado','Alto','Despegue','Regrese a plataforma'],a:1,e:'Detente.'}
 ]
},
{
 id:'tel', nombre:'Telecomunicaciones aeronáuticas', color:'#bf5af2',
 lecciones:[
  {t:'Alfabeto y números', p:[
   'Alfabeto OACI: Alfa, Bravo, Charlie, Delta, Echo, Foxtrot, Golf, Hotel, India, Juliett, Kilo, Lima, Mike, November, Oscar, Papa, Quebec, Romeo, Sierra, Tango, Uniform, Victor, Whiskey, X-ray, Yankee, Zulu.',
   'En inglés el 9 se dice "niner" y el 3 "tree". Las alturas se dicen dígito por dígito salvo miles y cientos redondos: 2,500 = "two thousand five hundred"; niveles de vuelo dígito por dígito: FL085 = "flight level zero eight five".',
   'Frecuencias: 118.10 = "uno uno ocho decimal uno". Rumbos siempre con tres cifras: 050 = "cero cinco cero".',
   'Las matrículas mexicanas empiezan con XA (comercial), XB (privada) o XC (gobierno). Tras el primer contacto, la torre puede abreviar al primer carácter y los dos últimos: XB-ABC → "X-ray Bravo Charlie". Tú solo lo abrevias si ella lo hizo primero.'
  ], k:['Niner, tree','Rumbos con tres cifras','XA comercial, XB privada, XC gobierno']},
  {t:'Fraseología básica', p:[
   'Primer contacto: a quién llamas, quién eres, dónde estás, qué quieres. "Torre Toluca, XB-ABC, Cessna 172, en plataforma de aviación general con información Bravo, solicito rodaje para vuelo local."',
   'Colación (readback) obligatoria de: autorizaciones de pista (entrar, despegar, aterrizar, cruzar, esperar), rumbos, altitudes, niveles, velocidades, frecuencias, códigos de transponder y ajuste de altímetro. Siempre termina con tu indicativo.',
   'ATIS: información grabada del aeródromo con letra (Alfa, Bravo...). Dila al llamar para que la torre sepa que ya la tienes.',
   'Palabras clave: "Afirmativo", "Negativo", "Recibido" (sin colación), "Comprendido" (wilco: cumpliré), "Repita", "Corrección", "Espere", "Notifique".'
  ], k:['A quién, quién, dónde, qué','Colaciona pistas, rumbos, altitudes, frecuencias','Di la letra del ATIS']},
  {t:'Emergencias por radio', p:[
   'MAYDAY, MAYDAY, MAYDAY: peligro grave e inminente, necesitas ayuda inmediata (falla de motor, fuego).',
   'PAN PAN, PAN PAN, PAN PAN: urgencia, situación seria sin peligro inmediato (pasajero enfermo, piloto perdido).',
   'Combustible: «combustible mínimo» (MINIMUM FUEL) avisa que ya solo puedes ir a un aeródromo y que cualquier demora te haría llegar con menos de tu reserva final; no es emergencia. Si vas a aterrizar con menos de la reserva final: MAYDAY, MAYDAY, MAYDAY, COMBUSTIBLE.',
   'Mensaje: estación llamada, tu indicativo, tipo de avión, naturaleza de la emergencia, intenciones, posición, altitud, rumbo, personas a bordo y autonomía.',
   'Frecuencia de emergencia aeronáutica: 121.5 MHz. Si estás perdido, usa las 4 C: climb (sube para mejorar radio y vista), communicate (comunica), confess (dilo), comply (cumple).'
  ], k:['MAYDAY ×3 peligro','PAN PAN ×3 urgencia','121.5 MHz']}
 ],
 tarjetas:[
  ['Q en el alfabeto OACI','Quebec.'],
  ['J en el alfabeto OACI','Juliett.'],
  ['Cómo se dice 9 en inglés aeronáutico','Niner.'],
  ['Prefijo de matrícula privada mexicana','XB.'],
  ['MAYDAY','Peligro grave e inminente, se repite tres veces.'],
  ['PAN PAN','Urgencia sin peligro inmediato, se repite tres veces.'],
  ['Frecuencia de emergencia','121.5 MHz.'],
  ['Qué se colaciona siempre','Autorizaciones de pista, rumbos, altitudes, velocidades, frecuencias, códigos y altímetro.'],
  ['Primer contacto','A quién llamas, quién eres, dónde estás, qué quieres.'],
  ['"Comprendido" (wilco)','Entendí y cumpliré.'],
  ['ATIS','Información automática del aeródromo, con letra que cambia en cada actualización.']
 ],
 quiz:[
  {q:'La letra V en el alfabeto OACI es:',o:['Vector','Victor','Viento','Venus'],a:1,e:'Victor.'},
  {q:'Prefijo de matrícula de una avioneta privada mexicana:',o:['XA','XB','XC','N'],a:1,e:'XA comercial, XC gobierno, N Estados Unidos.'},
  {q:'Una falla de motor en vuelo se declara con:',o:['PAN PAN','MAYDAY','SECURITE','Atención'],a:1,e:'Peligro grave e inminente.'},
  {q:'La frecuencia internacional de emergencia es:',o:['118.0','121.5','123.45','126.9'],a:1,e:'121.5 MHz.'},
  {q:'¿Cuál de estas se debe colacionar?',o:['El estado del tiempo de la ATIS','La autorización para aterrizar','El tránsito reportado','Un saludo'],a:1,e:'Las autorizaciones de pista siempre.'},
  {q:'El rumbo 050 se dice:',o:['Cincuenta','Cero cinco cero','Cinco cero','Medio'],a:1,e:'Tres dígitos.'},
  {q:'Estás perdido. Lo primero que recomiendan las 4 C es:',o:['Aterrizar','Subir','Apagar la radio','Volver al origen'],a:1,e:'Subir mejora alcance de radio y visibilidad del terreno.'},
  {q:'"Recibido" significa:',o:['Cumpliré','He recibido toda tu transmisión','Repita','Afirmativo'],a:1,e:'No implica que cumplirás; eso es comprendido (wilco).'},
  {q:'Al llamar por primera vez a torre mencionas la letra del ATIS para:',o:['Saludar','Confirmar que ya tienes la información vigente','Pedir pista','Identificarte'],a:1,e:'La torre no tiene que repetirte el tiempo.'},
  {q:'Ya solo puedes ir a un aeródromo y una demora te haría llegar con menos de tu reserva final. Reportas:',o:['MAYDAY combustible','PAN PAN','Combustible mínimo (MINIMUM FUEL)','Nada, no se reporta'],a:2,e:'Avisa que no aguantas demoras y todavía no es emergencia. MAYDAY combustible se usa cuando calculas aterrizar con menos de la reserva final.'},
  {q:'FL085 se pronuncia:',o:['Flight level eighty five','Flight level zero eight five','Eight thousand five hundred','Level eighty-five'],a:1,e:'Niveles dígito por dígito.'}
 ]
},
{
 id:'ope', nombre:'Operaciones aeronáuticas', color:'#ff6b00',
 lecciones:[
  {t:'Peso y balance', p:[
   'Momento = peso × brazo. CG = suma de momentos / peso total. Debe quedar dentro de la envolvente del manual al despegar y al aterrizar (el combustible quemado lo mueve).',
   'La gasolina pesa unos 6 lb por galón; el aceite, unos 7.5 lb por galón. Un C172 con tanques llenos lleva unas 53 gal usables (~318 lb).',
   'CG adelantado: más estable, pérdida más alta, más esfuerzo para levantar la nariz al aterrizar. CG atrasado: menos estable, recuperación de pérdida y barrena más difícil, puede ser incontrolable.',
   'En MMMX o Toluca el peso pesa doble: con altitud densidad alta, quizá no puedas despegar con tanques llenos y cuatro personas. Haz siempre el cálculo de rendimiento.'
  ], k:['CG = Σmomentos / peso','Gasolina 6 lb/gal','CG atrasado = peligroso']},
  {t:'Rendimiento y velocidades', p:[
   'Vx: mejor ángulo de ascenso (más altura en menos distancia, para obstáculos). Vy: mejor régimen (más altura en menos tiempo). Con la altura, Vx sube y Vy baja hasta juntarse en el techo absoluto.',
   'Vso: pérdida en configuración de aterrizaje. Vs1: pérdida en configuración específica (normalmente limpio). Va: maniobra. Vfe: máxima con flaps. Vno: máxima estructural de crucero. Vne: nunca exceder.',
   'Distancias de despegue y aterrizaje en las tablas del manual: dependen de peso, altitud de presión, temperatura, viento y pendiente. Viento de cola y pasto alto las alargan mucho.',
   'Regla práctica de seguridad: si al 50% de la pista no llevas el 70% de la velocidad de rotación, aborta.'
  ], k:['Vx ángulo, Vy régimen','Va baja con menos peso','Regla 70/50']},
  {t:'Factores humanos', p:[
   'Hipoxia: falta de oxígeno en el cerebro. Euforia, juicio pobre, visión reducida. En México muchos vuelos empiezan ya a 7,000-8,000 ft, así que tu margen es menor. Por encima de 12,500 ft hace falta oxígeno según las reglas comunes de la aviación general (FAA 91.211: tripulación con más de 30 min entre 12,500 y 14,000 ft).',
   'Desorientación espacial: el oído interno engaña sin referencias visuales. Un piloto VFR que entra a nubes puede perder el control en minutos. Confía en los instrumentos y sal por donde entraste.',
   'Alcohol: regla general de 8 horas entre bebida y vuelo, y nunca volar bajo efectos. Medicamentos de venta libre como antihistamínicos causan somnolencia.',
   'Lista IMSAFE antes de volar: Illness (enfermedad), Medication, Stress, Alcohol, Fatigue, Emotion/Eating.',
   'Actitudes peligrosas y su antídoto: antiautoridad (sigue las reglas), impulsividad (no tan rápido), invulnerabilidad (me puede pasar), machismo (arriesgarse es tonto), resignación (no estoy indefenso).'
  ], k:['IMSAFE','8 h entre bebida y vuelo','Sin horizonte, instrumentos']}
 ],
 tarjetas:[
  ['Vx','Mejor ángulo de ascenso: más altura en menor distancia.'],
  ['Vy','Mejor régimen de ascenso: más altura en menor tiempo.'],
  ['Momento','Peso × brazo.'],
  ['Peso de la gasolina de aviación','~6 lb por galón.'],
  ['CG atrasado','Menos estable; pérdidas y barrenas difíciles de recuperar.'],
  ['Va al bajar el peso','Disminuye.'],
  ['IMSAFE','Enfermedad, medicamentos, estrés, alcohol, fatiga, emoción/comida.'],
  ['Antídoto de la invulnerabilidad','"Me puede pasar a mí."'],
  ['Antídoto del machismo','"Arriesgarse es tonto."'],
  ['Primer síntoma traicionero de la hipoxia','Euforia y juicio pobre, sin sentir malestar.'],
  ['Regla 70/50','70% de la velocidad de rotación al 50% de la pista, o abortar.']
 ],
 quiz:[
  {q:'Para librar un obstáculo al final de la pista usas:',o:['Vy','Vx','Va','Vno'],a:1,e:'Mejor ángulo.'},
  {q:'Un CG atrasado fuera de límites produce:',o:['Más estabilidad','Menor estabilidad y recuperación difícil','Mayor velocidad de pérdida','Nada importante'],a:1,e:'Puede volver el avión incontrolable.'},
  {q:'Peso 1,600 lb con brazo 40 in y 200 lb con brazo 75 in. CG aproximado:',o:['40.0 in','43.9 in','47.5 in','57.5 in'],a:1,e:'(64,000 + 15,000) / 1,800 = 43.9 in.'},
  {q:'40 galones de AVGAS pesan aproximadamente:',o:['180 lb','240 lb','300 lb','400 lb'],a:1,e:'6 lb/gal.'},
  {q:'La velocidad de maniobra (Va) con menos peso:',o:['Sube','Baja','Igual','Desaparece'],a:1,e:'Un avión ligero acelera más con la misma ráfaga.'},
  {q:'Un síntoma temprano de hipoxia es:',o:['Dolor de pecho','Euforia y mal juicio','Fiebre','Hambre'],a:1,e:'Por eso es peligrosa.'},
  {q:'Un piloto VFR entra a una nube. Lo mejor es:',o:['Bajar rápido','Confiar en instrumentos y virar 180° con suavidad','Subir a toda potencia','Mirar afuera'],a:1,e:'Sal por donde entraste.'},
  {q:'"No me va a pasar a mí" es la actitud de:',o:['Machismo','Invulnerabilidad','Impulsividad','Resignación'],a:1,e:'Antídoto: me puede pasar.'},
  {q:'Con viento de cola, la distancia de despegue:',o:['Baja','Sube','No cambia','Depende del peso solamente'],a:1,e:'Necesitas más velocidad sobre tierra.'},
  {q:'Al aumentar la altitud, Vx y Vy:',o:['Se separan','Se acercan hasta igualarse en el techo absoluto','No cambian','Ambas bajan'],a:1,e:'Vx sube y Vy baja.'},
  {q:'La regla general entre alcohol y vuelo es de al menos:',o:['2 h','4 h','8 h','24 h'],a:2,e:'Y nunca volar bajo sus efectos.'},
  {q:'La I de IMSAFE significa:',o:['Instrumentos','Enfermedad (illness)','Inspección','Información'],a:1,e:'Illness.'}
 ]
},
{
 id:'tec', nombre:'Técnicas de vuelo', color:'#64d2ff',
 lecciones:[
  {t:'Antes de volar', p:[
   'Prealistación con la lista del manual: documentos, combustible (cantidad visual y drenaje), aceite, superficies de control libres, llantas, pitot destapado, hélice sin muescas, quitar amarres y cubiertas.',
   'Prueba de motor (run-up): magnetos, calefacción al carburador, succión, instrumentos de motor en verde, controles libres y correctos, compensador para despegue.',
   'Briefing de despegue: qué harás si falla el motor en carrera (abortar), en ascenso bajo (aterrizar al frente, virajes suaves, máximo 30° a los lados) y con altura suficiente.',
   'No intentes volver a la pista tras una falla a baja altura: el viraje de 180° cuesta mucha altura y es causa clásica de accidentes.'
  ], k:['Lista siempre','Run-up: magnetos y carburador','Falla baja: al frente']},
  {t:'Despegues y aterrizajes', p:[
   'Despegue normal: alinea, potencia completa, revisa instrumentos, mantén el eje con pedales, rota a Vr y sube a Vy.',
   'Pista corta: flaps según manual, frenos hasta potencia completa, sube a Vx hasta librar el obstáculo. Pista blanda: mantén peso fuera de la rueda de nariz y despega en efecto suelo, acelerando ahí.',
   'Aproximación estabilizada: en final a 500 ft AGL debes ir alineado, a la velocidad, con régimen de descenso constante y configurado. Si no, motor y al aire.',
   'Viento cruzado: en final usa ala baja (alabeo hacia el viento y timón contrario) o cangrejo hasta el redondeo. En el rodaje, los alerones hacia el viento si viene de frente, y alejándote del viento si viene de atrás ("sube hacia el viento de frente, baja con el viento de cola").',
   'Motor y al aire: potencia completa, nariz a actitud de ascenso, flaps por etapas, positivo ascenso y avisa a la torre.'
  ], k:['Estabilizada a 500 ft o al aire','Ala baja en cruzado','Pista blanda: despega en efecto suelo']},
  {t:'Emergencias', p:[
   'Falla de motor en vuelo: velocidad de mejor planeo primero, luego escoge campo, luego causa (combustible, mezcla, magnetos, calefacción carburador, bomba), luego comunica (MAYDAY, 7700) y prepara el aterrizaje forzoso.',
   'Fuego en motor en vuelo: corta combustible (mezcla pobre y válvula cerrada), cierra calefacción, aumenta el planeo para apagar el fuego y aterriza.',
   'Fuego eléctrico: máster fuera, todo eléctrico fuera, ventila si no hay llamas y aterriza.',
   'Aterrizaje forzoso: prefiere campos largos, sin cables, contra el viento y con pendiente cuesta arriba. Toca lo más lento posible con alas niveladas. Abre puertas antes del contacto en muchos modelos para que no se traben.'
  ], k:['Velocidad, campo, causa, comunica','Fuego en motor: corta combustible','Toca lento y nivelado']},
  {t:'Viento cruzado', p:[
   'El viento casi nunca viene derecho con la pista. La parte que te pega de lado es el viento por el seno del ángulo: con 12 nudos a 30° son 6 cruzados; a 90° son los 12 completos.',
   'Cessna demostró el 172S con 15 nudos cruzados. No es un límite del avión, es hasta donde se probó. El tuyo lo pone tu instructor y es más bajo.',
   'Hay dos formas de que el viento no te saque del eje. Cangrejo: alas niveladas y la nariz apuntando un poco hacia el viento. Ala baja: bajas el ala del lado del viento y con el pedal contrario mantienes la nariz derecha con la pista. La FAA recomienda el ala baja en la mayoría de los casos y se pueden combinar: cangrejo en final y ala baja al llegar.',
   'Al redondear no niveles las alas. Si las nivelas, el viento te empieza a llevar y tocas de lado. La primera llanta en tocar es la del lado del viento, luego la otra y al final la de nariz.',
   'Tocar atravesado o yéndote de lado carga el tren hacia un costado, que no está hecho para eso. Si ya vas abajo y no estás alineado, gas y al aire.',
   'En la carrera el viento quiere levantarte el ala y voltearte la nariz hacia él. Alerón hacia el viento, cada vez más conforme frenas, y la dirección con los pedales.'
  ], k:['Cruzado = viento × seno del ángulo','Ala baja al viento y pedal contrario','Toca primero la llanta del lado del viento','En la carrera, alerón al viento']}
 ],
 tarjetas:[
  ['Falla de motor en vuelo: primer paso','Velocidad de mejor planeo.'],
  ['Falla de motor justo después del despegue','Aterrizar al frente, virajes suaves; no volver a la pista.'],
  ['Aproximación estabilizada','A 500 ft AGL: alineado, en velocidad, descenso constante y configurado.'],
  ['Despegue en pista blanda','Peso fuera de la nariz, despegar y acelerar en efecto suelo.'],
  ['Despegue en pista corta','Frenos hasta potencia completa, subir a Vx.'],
  ['Viento cruzado en final (método ala baja)','Alabeo hacia el viento y timón contrario para mantener el eje.'],
  ['Rodaje con viento de frente por la izquierda','Alerón izquierdo arriba (bastón hacia el viento).'],
  ['Fuego en motor en vuelo','Mezcla pobre, combustible cerrado, aumentar velocidad, aterrizar.'],
  ['Fuego eléctrico','Máster fuera y cargas fuera.'],
  ['Motor y al aire','Potencia completa, actitud de ascenso, flaps por etapas.'],
  ['Viento de 12 nudos a 30° de la pista: componente cruzada','6 nudos (12 × seno de 30°).'],
  ['Viento cruzado demostrado del 172S','15 nudos. Es lo probado, no un límite.']
 ],
 quiz:[
  {q:'Tras una falla de motor en vuelo, lo primero es:',o:['Llamar MAYDAY','Establecer la velocidad de mejor planeo','Reiniciar el motor','Bajar flaps'],a:1,e:'Velocidad antes que todo.'},
  {q:'Falla de motor a 300 ft después del despegue:',o:['Volver a la pista con viraje de 180°','Aterrizar al frente con virajes suaves','Subir para ganar altura','Bajar el tren'],a:1,e:'El viraje de regreso suele terminar en pérdida.'},
  {q:'Si a 500 ft AGL la aproximación no está estabilizada:',o:['Corriges abajo','Motor y al aire','Bajas más flaps','Aumentas descenso'],a:1,e:'Es la regla de seguridad.'},
  {q:'Para despegar en pista blanda:',o:['Cargas la nariz','Sacas peso de la rueda de nariz y aceleras en efecto suelo','Usas Vy desde el inicio','Despegas sin flaps siempre'],a:1,e:'Técnica de campo blando.'},
  {q:'En pista corta con obstáculo, tras el despegue subes a:',o:['Vy','Vx','Vne','Va'],a:1,e:'Hasta librar el obstáculo.'},
  {q:'Viento cruzado de la derecha en final con método de ala baja:',o:['Ala derecha baja y pie izquierdo','Ala izquierda baja y pie derecho','Alas niveladas','Solo timón'],a:0,e:'Ala hacia el viento, timón contrario.'},
  {q:'Rodando con viento de cola por la izquierda, los alerones van:',o:['Bastón a la izquierda','Bastón a la derecha, alejándose del viento','Neutros','Arriba ambos'],a:1,e:'Baja con el viento de cola: alerón izquierdo abajo.'},
  {q:'Fuego en el motor en vuelo. Lo correcto es:',o:['Encender la bomba','Cortar el combustible y aterrizar','Subir','Apagar la radio'],a:1,e:'Sin combustible el fuego pierde alimento.'},
  {q:'El campo ideal para un aterrizaje forzoso es:',o:['Corto y cuesta abajo','Largo, sin cables y contra el viento','Con árboles para frenar','Una carretera con tráfico'],a:1,e:'Pendiente cuesta arriba también ayuda.'},
  {q:'En el run-up revisas:',o:['Solo el combustible','Magnetos, calefacción al carburador, succión y controles','La radio solamente','El transponder'],a:1,e:'Según la lista del avión.'},
  {q:'Para un motor y al aire, retraes los flaps:',o:['Todos de golpe','Por etapas, con ascenso positivo','Antes de dar potencia','No se retraen'],a:1,e:'Evitas hundirte.'},
  {q:'Aterrizas con viento cruzado de la izquierda y ala baja. ¿Qué llanta toca primero?',o:['La de nariz','La principal derecha','La principal izquierda','Las dos principales a la vez'],a:2,e:'La del lado del viento; después baja la otra y al final la de nariz.'},
  {q:'Ya tocaste con viento cruzado de la derecha. En la carrera, los alerones van:',o:['Neutros','Hacia la derecha, y más conforme frenas','Hacia la izquierda','Dan igual en el suelo'],a:1,e:'El viento quiere levantar el ala derecha; el alerón hacia el viento la mantiene abajo.'}
 ]
}
],
// METAR de práctica para la lección y para cuando no hay conexión
metarEjemplos: [
  'MMMX 141846Z 03008KT 10SM FEW030 SCT200 23/03 A3027 RMK HZY',
  'MMTO 151200Z 00000KT 1/4SM FG VV001 03/03 A3041',
  'MMGL 142240Z 24012G22KT 7SM -TSRA BKN025CB OVC080 22/16 A3018',
  'MMUN 141500Z 09015KT 8SM SCT018 30/24 A2998'
]
};
