// Aerolíneas por prefijo OACI del indicativo y tipos de avión por designador OACI.
window.AEROLINEAS = {
AMX:'Aeroméxico',SLI:'Aeroméxico Connect',VOI:'Volaris',VIV:'Viva',MXA:'Mexicana',TAO:'Aeromar',CSG:'Calafia Airlines',
GMT:'Magnicharters',TNO:'Aerounión',LCT:'Mas Air',MAA:'Mas Air',ESF:'Estafeta',DHL:'DHL',AJT:'Amerijet',
AAL:'American Airlines',UAL:'United Airlines',DAL:'Delta',SWA:'Southwest',JBU:'JetBlue',ASA:'Alaska Airlines',NKS:'Spirit',
FFT:'Frontier',SCX:'Sun Country',AAY:'Allegiant',ENY:'Envoy',SKW:'SkyWest',RPA:'Republic',ASH:'Mesa',
ACA:'Air Canada',WJA:'WestJet',TSC:'Air Transat',SWG:'Sunwing',ROU:'Air Canada Rouge',
AVA:'Avianca',LAN:'LATAM',LPE:'LATAM Perú',TAM:'LATAM Brasil',CMP:'Copa Airlines',ARE:'Avianca Ecuador',AEA:'Air Europa',
IBE:'Iberia',BAW:'British Airways',AFR:'Air France',KLM:'KLM',DLH:'Lufthansa',SWR:'Swiss',TAP:'TAP Air Portugal',
UAE:'Emirates',QTR:'Qatar Airways',THY:'Turkish Airlines',ANA:'All Nippon Airways',JAL:'Japan Airlines',KAL:'Korean Air',
CCA:'Air China',CES:'China Eastern',CSN:'China Southern',SIA:'Singapore Airlines',CPA:'Cathay Pacific',EVA:'EVA Air',
VIR:'Virgin Atlantic',ETD:'Etihad',SAS:'SAS',ELY:'El Al',AZA:'ITA Airways',ITY:'ITA Airways',ARG:'Aerolíneas Argentinas',
SKU:'Sky Airline',JAT:'JetSMART',VVC:'Viva Air',GLO:'Gol',AZU:'Azul',CNV:'Conviasa',CUB:'Cubana',BWA:'Caribbean Airlines',
FDX:'FedEx',UPS:'UPS',GTI:'Atlas Air',CLX:'Cargolux',ABX:'ABX Air',KYE:'Sky Lease Cargo',CKS:'Kalitta Air',QAC:'Qatar Cargo',
FAM:'Fuerza Aérea Mexicana',ANX:'Armada de México',XCG:'Gobierno de México',
NJE:'NetJets Europe',EJA:'NetJets',LXJ:'Flexjet',XAJ:'XOJET',VJT:'VistaJet',
ATN:'Air Transport International',WGN:'Western Global',TPA:'TAMPA Cargo',LTG:'LATAM Cargo'
};
window.TIPOS = {
A318:'Airbus A318',A319:'Airbus A319',A320:'Airbus A320',A321:'Airbus A321',A19N:'Airbus A319neo',A20N:'Airbus A320neo',A21N:'Airbus A321neo',
A332:'Airbus A330-200',A333:'Airbus A330-300',A338:'Airbus A330-800neo',A339:'Airbus A330-900neo',A343:'Airbus A340-300',A346:'Airbus A340-600',
A359:'Airbus A350-900',A35K:'Airbus A350-1000',A388:'Airbus A380-800',A306:'Airbus A300-600',A310:'Airbus A310',
BCS1:'Airbus A220-100',BCS3:'Airbus A220-300',
B712:'Boeing 717',B733:'Boeing 737-300',B734:'Boeing 737-400',B735:'Boeing 737-500',B736:'Boeing 737-600',B737:'Boeing 737-700',
B738:'Boeing 737-800',B739:'Boeing 737-900',B37M:'Boeing 737 MAX 7',B38M:'Boeing 737 MAX 8',B39M:'Boeing 737 MAX 9',B3XM:'Boeing 737 MAX 10',
B744:'Boeing 747-400',B748:'Boeing 747-8',B74F:'Boeing 747 Cargo',B752:'Boeing 757-200',B753:'Boeing 757-300',
B762:'Boeing 767-200',B763:'Boeing 767-300',B764:'Boeing 767-400',B772:'Boeing 777-200',B77L:'Boeing 777-200LR',B773:'Boeing 777-300',
B77W:'Boeing 777-300ER',B778:'Boeing 777-8',B779:'Boeing 777-9',B788:'Boeing 787-8',B789:'Boeing 787-9',B78X:'Boeing 787-10',
MD11:'McDonnell Douglas MD-11',MD82:'MD-82',MD83:'MD-83',MD88:'MD-88',DC10:'DC-10',
E170:'Embraer 170',E175:'Embraer 175',E75L:'Embraer 175',E75S:'Embraer 175',E190:'Embraer 190',E195:'Embraer 195',E290:'Embraer E190-E2',E295:'Embraer E195-E2',
E135:'Embraer ERJ-135',E145:'Embraer ERJ-145',CRJ2:'Bombardier CRJ200',CRJ7:'Bombardier CRJ700',CRJ9:'Bombardier CRJ900',CRJX:'Bombardier CRJ1000',
AT43:'ATR 42-300',AT45:'ATR 42-500',AT46:'ATR 42-600',AT72:'ATR 72',AT75:'ATR 72-500',AT76:'ATR 72-600',DH8D:'Dash 8 Q400',DH8C:'Dash 8-300',DH8A:'Dash 8-100',
SF34:'Saab 340',B190:'Beechcraft 1900',JS32:'Jetstream 32',
C150:'Cessna 150',C152:'Cessna 152',C172:'Cessna 172',C182:'Cessna 182',C206:'Cessna 206',C208:'Cessna 208 Caravan',C210:'Cessna 210',C310:'Cessna 310',C340:'Cessna 340',C421:'Cessna 421',
C25A:'Citation CJ2',C25B:'Citation CJ3',C25C:'Citation CJ4',C510:'Citation Mustang',C525:'Citation CJ',C550:'Citation II',C560:'Citation V',C56X:'Citation Excel',C680:'Citation Sovereign',C68A:'Citation Latitude',C700:'Citation Longitude',C750:'Citation X',
P28A:'Piper Cherokee',P28R:'Piper Arrow',P32R:'Piper Saratoga',PA31:'Piper Navajo',PA34:'Piper Seneca',PA44:'Piper Seminole',P46T:'Piper Meridian',PA46:'Piper Malibu',
SR20:'Cirrus SR20',SR22:'Cirrus SR22',SF50:'Cirrus Vision Jet',DA40:'Diamond DA40',DA42:'Diamond DA42',DA62:'Diamond DA62',
BE20:'King Air 200',BE30:'King Air 300',BE35:'Bonanza V35',BE36:'Bonanza A36',BE58:'Baron 58',BE9L:'King Air 90',B350:'King Air 350',
PC12:'Pilatus PC-12',PC24:'Pilatus PC-24',TBM7:'TBM 700',TBM8:'TBM 850',TBM9:'TBM 900',
LJ35:'Learjet 35',LJ45:'Learjet 45',LJ60:'Learjet 60',LJ75:'Learjet 75',GLF4:'Gulfstream IV',GLF5:'Gulfstream V',GLF6:'Gulfstream G650',GLEX:'Bombardier Global Express',GL5T:'Bombardier Global 5000',GL7T:'Bombardier Global 7500',
CL30:'Challenger 300',CL35:'Challenger 350',CL60:'Challenger 600',F2TH:'Falcon 2000',F900:'Falcon 900',FA7X:'Falcon 7X',FA8X:'Falcon 8X',E35L:'Embraer Legacy 600',E55P:'Phenom 300',E50P:'Phenom 100',HDJT:'HondaJet',H25B:'Hawker 800',
C130:'Lockheed C-130 Hercules',C30J:'C-130J Super Hercules',C295:'Airbus C295',CN35:'CASA CN-235',K35R:'KC-135',C17:'Boeing C-17',
B06:'Bell 206',B407:'Bell 407',B412:'Bell 412',B429:'Bell 429',EC35:'Airbus H135',EC45:'Airbus H145',AS50:'Airbus H125',AS65:'Dauphin',S76:'Sikorsky S-76',UH60:'Black Hawk',R44:'Robinson R44',R22:'Robinson R22',A139:'AW139',H60:'Black Hawk',MI17:'Mil Mi-17'
};
// Forma del ícono según el designador
window.forma = function(t, cat){
  t = t||''; cat = cat||'';
  if (/^(A38|B74|A34|B74F|A124|AN22|AN12)/.test(t)) return 'cuatri';
  if (/^(A33|A35|B76|B77|B78|A30|A31|MD11|DC10|A34|IL96)/.test(t)) return 'pesado';
  if (/^(B06|B407|B412|B429|EC|AS|S76|UH|R44|R22|A139|H60|MI|A109|A119|B505)/.test(t) || cat==='A7') return 'heli';
  if (/^(AT4|AT7|DH8|SF34|B190|JS3|C15|C172|C177|C18|C20|C21|C31|C34|C42|PC12|BE|P28|PA|SR2|DA4|DA6|TBM|C130|C30J|C295|CN35|P46|M20)/.test(t) || cat==='A1') return 'helice';
  if (/^(C25|C5|C6|C7|LJ|GLF|GL|CL3|CL6|F2T|F90|FA|E35|E5|HDJ|H25|PC24|SF50)/.test(t)) return 'ejecutivo';
  if (cat==='A5') return 'pesado';
  return 'jet';
};
// Aeropuertos de México para la escuela (clima en vivo)
window.AEROPUERTOS_MX = [
 ['MMMX','Ciudad de México'],['MMSM','AIFA, Santa Lucía'],['MMTO','Toluca'],['MMPB','Puebla'],['MMQT','Querétaro'],['MMCB','Cuernavaca'],
 ['MMGL','Guadalajara'],['MMMY','Monterrey'],['MMUN','Cancún'],['MMTJ','Tijuana'],['MMPR','Puerto Vallarta'],['MMSD','San José del Cabo'],
 ['MMMD','Mérida'],['MMAA','Acapulco'],['MMOX','Oaxaca'],['MMLO','León/Bajío'],['MMHO','Hermosillo'],['MMCU','Chihuahua']
];
