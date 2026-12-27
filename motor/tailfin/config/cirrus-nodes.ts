export const AIRCRAFT_NODES = {
  Fuselage_Body: 'Fuselage_Body',
  Canopy_Glass: 'Canopy_Glass',
  Prop_Hub: 'Prop_Hub',
  Prop_BlurDisk: 'Prop_BlurDisk',
  Aileron_L: 'Aileron_L',
  Aileron_R: 'Aileron_R',
  Elevator: 'Elevator',
  Rudder: 'Rudder',
  Flap_L: 'Flap_L',
  Flap_R: 'Flap_R',
  Yoke_L: 'Yoke_L',
  Yoke_R: 'Yoke_R',
  Throttle_Lever: 'Throttle_Lever',
  MFD_PFD_Screen: 'MFD_PFD_Screen',
  MFD_Nav_Screen: 'MFD_Nav_Screen',
  NavLight_Port: 'NavLight_Port',
  NavLight_Stbd: 'NavLight_Stbd',
  NavLight_Tail: 'NavLight_Tail',
  LandingLight_L: 'LandingLight_L',
  LandingLight_R: 'LandingLight_R',
  Pilot_Eye_Anchor: 'Pilot_Eye_Anchor',
} as const;

export type AircraftNodeName = (typeof AIRCRAFT_NODES)[keyof typeof AIRCRAFT_NODES];

export const AIRCRAFT_MATERIALS = {
  Mat_FuselagePaint: 'Mat_FuselagePaint',
  Mat_FuselageCarbon: 'Mat_FuselageCarbon',
  Mat_ChromeMetal: 'Mat_ChromeMetal',
  Mat_CanopyGlass: 'Mat_CanopyGlass',
  Mat_PropBlade: 'Mat_PropBlade',
  Mat_PropTip: 'Mat_PropTip',
  Mat_PropBlur: 'Mat_PropBlur',
  Mat_CockpitPanel: 'Mat_CockpitPanel',
  Mat_CockpitLeather: 'Mat_CockpitLeather',
  Mat_CockpitMetal: 'Mat_CockpitMetal',
  Mat_CockpitScreenPFD: 'Mat_CockpitScreenPFD',
  Mat_CockpitScreenMFD: 'Mat_CockpitScreenMFD',
  Mat_CockpitBacklight: 'Mat_CockpitBacklight',
  Mat_RubberTire: 'Mat_RubberTire',
  Mat_ExhaustMetal: 'Mat_ExhaustMetal',
  Mat_NavRed: 'Mat_NavRed',
  Mat_NavGreen: 'Mat_NavGreen',
  Mat_NavWhite: 'Mat_NavWhite',
  Mat_LandingBeam: 'Mat_LandingBeam',
} as const;

export type AircraftMaterialName = (typeof AIRCRAFT_MATERIALS)[keyof typeof AIRCRAFT_MATERIALS];
