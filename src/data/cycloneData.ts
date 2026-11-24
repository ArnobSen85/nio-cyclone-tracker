import { AccordionTopic, CatalogueStorm, DecadeStormCard, UpdateEntry } from '../types/cyclone';

export const CATALOGUE_STORMS: CatalogueStorm[] = [
  {
    sid: '2020136N10088',
    name: 'Amphan',
    year: 2020,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Super Cyclonic Storm',
    peakWindKt: 145,
    minPressureHpa: 920,
    landfallRegion: 'West Bengal & Khulna Coast',
  },
  {
    sid: '2007314N10093',
    name: 'Sidr',
    year: 2007,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Very Severe Cyclonic Storm',
    peakWindKt: 140,
    minPressureHpa: 944,
    landfallRegion: 'Bagerhat–Patuakhali Coast, Bangladesh',
  },
  {
    sid: '2024145N14087',
    name: 'Remal',
    year: 2024,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Severe Cyclonic Storm',
    peakWindKt: 60,
    minPressureHpa: 976,
    landfallRegion: 'Sagar Island & Mongla Coast',
  },
  {
    sid: '1991113N10091',
    name: '1991 Bangladesh Cyclone (BOB 01)',
    year: 1991,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Super Cyclonic Storm',
    peakWindKt: 135,
    minPressureHpa: 918,
    landfallRegion: 'Chittagong Coastal Belt',
  },
  {
    sid: '2023129N08091',
    name: 'Mocha',
    year: 2023,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Extremely Severe Cyclonic Storm',
    peakWindKt: 150,
    minPressureHpa: 931,
    landfallRegion: 'Sittwe–Cox’s Bazar Sector',
  },
  {
    sid: '2019116N02090',
    name: 'Fani',
    year: 2019,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Extremely Severe Cyclonic Storm',
    peakWindKt: 150,
    minPressureHpa: 932,
    landfallRegion: 'Puri, Odisha Coast',
  },
  {
    sid: '2021133N10071',
    name: 'Tauktae',
    year: 2021,
    subBasin: 'Arabian Sea',
    peakGrade: 'Extremely Severe Cyclonic Storm',
    peakWindKt: 120,
    minPressureHpa: 950,
    landfallRegion: 'Gujarat Coast',
  },
  {
    sid: '2025329N04100',
    name: 'Senyar',
    year: 2025,
    subBasin: 'North Indian Ocean',
    peakGrade: 'Cyclonic Storm (Extreme Rainfall)',
    peakWindKt: 55,
    minPressureHpa: 984,
    landfallRegion: 'North Indian Ocean Rim',
  },
];

export const DECADE_IMPACT_STORMS: DecadeStormCard[] = [
  {
    id: 'amphan-2020',
    sid: '2020136N10088',
    name: 'Cyclone Amphan',
    year: 2020,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Super Cyclonic Storm',
    peakIntensityLabel: '240 km/h IMD / 270 km/h JTWC • 920 hPa',
    livesLost: '133 (India & Bangladesh)',
    economicLoss: '~$15.5B USD',
    infrastructureToll:
      'Over 2.8M homes damaged in West Bengal/Odisha and 225,000+ in Bangladesh; coastal embankments breached across Satkhira, Khulna, and Patuakhali; severe losses to Boro rice, mango orchards, and shrimp farms.',
    trackPath: 'M 42,108 C 65,95 88,76 112,56 C 126,44 138,34 148,26',
    genesisPoint: [42, 108],
    landfallPoint: [148, 26],
  },
  {
    id: 'mocha-2023',
    sid: '2023129N08091',
    name: 'Cyclone Mocha',
    year: 2023,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Extremely Severe Cyclonic Storm',
    peakIntensityLabel: '280 km/h JTWC • 931 hPa',
    livesLost: '460+ (Myanmar & Cox’s Bazar border)',
    economicLoss: '~$1.5B+ USD',
    infrastructureToll:
      'Over 200,000 buildings, shelters, and fishing vessels destroyed across Rakhine and St. Martin’s/Teknaf; widespread saltwater intrusion into coastal farmland.',
    trackPath: 'M 48,112 C 74,92 104,72 134,50 C 150,38 164,28 176,22',
    genesisPoint: [48, 112],
    landfallPoint: [176, 22],
  },
  {
    id: 'fani-2019',
    sid: '2019116N02090',
    name: 'Cyclone Fani',
    year: 2019,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Extremely Severe Cyclonic Storm',
    peakIntensityLabel: '215 km/h IMD / 280 km/h JTWC • 932 hPa',
    livesLost: '89 (Odisha, WB & Bangladesh)',
    economicLoss: '~$8.1B USD',
    infrastructureToll:
      'Over 500,000 houses damaged; severe destruction to power grids, telecom towers, and 150,000+ hectares of standing crops across Odisha and coastal Bangladesh.',
    trackPath: 'M 36,116 C 58,98 84,78 106,58 C 118,46 126,36 132,28',
    genesisPoint: [36, 116],
    landfallPoint: [132, 28],
  },
  {
    id: 'tauktae-2021',
    sid: '2021133N10071',
    name: 'Cyclone Tauktae',
    year: 2021,
    subBasin: 'Arabian Sea',
    peakGrade: 'Extremely Severe Cyclonic Storm',
    peakIntensityLabel: '185 km/h IMD • 950 hPa',
    livesLost: '174 (Western India & offshore)',
    economicLoss: '~$2.1B USD',
    infrastructureToll:
      'Severe landfall impacts across Gujarat and Maharashtra; sank offshore support vessels/barges; damaged ~57,000 homes, horticulture crops, and port infrastructure.',
    trackPath: 'M 30,114 C 42,92 52,68 62,46 C 68,34 74,24 80,18',
    genesisPoint: [30, 114],
    landfallPoint: [80, 18],
  },
  {
    id: 'remal-2024',
    sid: '2024145N14087',
    name: 'Cyclone Remal',
    year: 2024,
    subBasin: 'Bay of Bengal',
    peakGrade: 'Severe Cyclonic Storm',
    peakIntensityLabel: '110 km/h IMD • 976 hPa',
    livesLost: '80+ (Bangladesh & West Bengal)',
    economicLoss: '~$800M+ USD',
    infrastructureToll:
      'Prolonged 36+ hour stall over coastal Bangladesh; flooded 19 coastal districts, breached embankments, and wiped out ~৳6,880 crore in fisheries, livestock, and agricultural crops.',
    trackPath: 'M 54,110 C 78,92 106,72 132,52 C 144,42 152,32 156,24',
    genesisPoint: [54, 110],
    landfallPoint: [156, 24],
  },
  {
    id: 'senyar-2025',
    sid: '2025329N04100',
    name: 'Cyclone Senyar',
    year: 2025,
    subBasin: 'North Indian Ocean',
    peakGrade: 'Cyclonic Storm (Extreme Rainfall)',
    peakIntensityLabel: 'Extreme Rainfall Event • 984 hPa',
    livesLost: 'Regional flood fatalities',
    economicLoss: '~$19.8B USD',
    infrastructureToll:
      'Record-setting basin economic toll driven by catastrophic rainfall, widespread urban/infrastructure flooding, and supply-chain disruption.',
    trackPath: 'M 44,118 C 72,102 104,88 138,76 C 158,68 174,58 186,48',
    genesisPoint: [44, 118],
    landfallPoint: [186, 48],
  },
];

export const PLATFORM_UPDATES: UpdateEntry[] = [
  {
    id: 'upd-1',
    category: 'Dataset Sync',
    title: 'NOAA IBTrACS v04r01 (NI Basin)',
    detail: 'Verified & updated twice weekly via GitHub Actions pipeline.',
    timestamp: 'Synced 2026-11-15',
  },
  {
    id: 'upd-2',
    category: 'Quality Control',
    title: 'Satellite-Era vs. Historical QC Flags',
    detail: 'Pre-1981 vs. post-1981 satellite-era inhomogeneity flags active.',
    timestamp: 'QC v0.4.1',
  },
  {
    id: 'upd-3',
    category: 'Roadmap Status',
    title: 'Phase 1–2 Archive Active',
    detail: 'Phase 3 Monitor & Phase 4 Prediction in pipeline.',
    timestamp: 'v0.1 Release',
  },
];

export const ACCORDION_TOPICS: AccordionTopic[] = [
  {
    id: 'basin-freq',
    title: 'Bay of Bengal vs. Arabian Sea Cyclone Frequency (1981–Present)',
    summary:
      'Bay of Bengal accounts for roughly four times as many landfalling cyclonic systems as the Arabian Sea, with pronounced pre-monsoon (Apr–May) and post-monsoon (Oct–Dec) peaks.',
    metricHighlight: 'BoB : AS Landfall Ratio ≈ 4.1 : 1',
    rows: [
      { label: 'Bay of Bengal (1981–Present)', value: '164 systems', note: 'High pre/post-monsoon bimodality' },
      { label: 'Arabian Sea (1981–Present)', value: '40 systems', note: 'Increasing VSCS+ share since 2014' },
      { label: 'Peak Active Months', value: 'May & Oct–Nov', note: 'Warm SST > 28.5 °C & low vertical shear' },
    ],
  },
  {
    id: 'rapid-intensification',
    title: 'Rapid Intensification (RI ≥ 30 kt in 24h) Trends in the NIO',
    summary:
      'Tracks 24-hour maximum sustained wind jumps ≥ 30 kt across IMD (3-min) and JTWC (1-min) conventions in IBTrACS v04r01.',
    metricHighlight: '28 RI Events Logged (Satellite Era)',
    rows: [
      { label: 'Mean 24h Peak Jump', value: '+38 kt', note: 'Measured on USA_WIND 1-min series' },
      { label: 'Pre-Landfall Window', value: '24–48 h prior', note: 'Common in Bay of Bengal VSCS/SUCS' },
      { label: 'Agency Convention', value: 'Separate Series', note: 'NEWDELHI_WIND vs. USA_WIND preserved' },
    ],
  },
  {
    id: 'ace-decade',
    title: 'Accumulated Cyclone Energy (ACE) by Decade',
    summary:
      'Computes $\\text{ACE} = 10^{-4} \\sum v_{\\max}^2$ over 6-hourly tropical/subtropical cyclone intervals in the North Indian Ocean.',
    metricHighlight: 'Decadal ACE Spread: 34.2 to 78.9 × 10⁴ kt²',
    rows: [
      { label: '1981–1990', value: '44.6 × 10⁴ kt²', note: 'Baseline satellite-era decadal sum' },
      { label: '2001–2010', value: '51.8 × 10⁴ kt²', note: 'Includes Sidr (2007) & Nargis (2008)' },
      { label: '2011–2020', value: '68.4 × 10⁴ kt²', note: 'Includes Phailin, Hudhud, Fani, Amphan' },
    ],
  },
  {
    id: 'bd-19-districts',
    title: 'Bangladesh Coastal District Landfall History (19 Coastal Districts)',
    summary:
      'Evaluates historical strike counts, 100/200 km buffer intersections, and 20/50/100-year return intervals across Bangladesh’s 19 coastal districts.',
    metricHighlight: '19 Coastal Districts Indexed',
    rows: [
      { label: 'High-Frequency Zone', value: 'Chittagong, Cox’s Bazar, Noakhali', note: 'Funneling geometry amplifies surge' },
      { label: 'Sundarbans Buffer Zone', value: 'Satkhira, Khulna, Bagerhat', note: 'Embankment & salinity exposure' },
      { label: 'Central Meghna Estuary', value: 'Patuakhali, Barguna, Bhola', note: 'Compound river-surge sensitivity' },
    ],
  },
];

export const FEATURE_CAPABILITIES = [
  {
    title: 'Unified 1860–Present Historical Catalogue',
    description:
      'Clean, standardized Bay of Bengal and Arabian Sea best-track records with explicit pre-1981 vs. post-1981 satellite-era quality flags.',
    badge: '1860–Present',
  },
  {
    title: 'Resolving IMD (3-min) vs. JTWC (1-min) Discrepancies',
    description:
      'Side-by-side wind and pressure series keeping agency conventions strictly separate so students never mix incompatible wind averaging periods.',
    badge: 'Dual Agency QC',
  },
  {
    title: 'Bangladesh 19-District Coastal Hazard & Surge Exposure',
    description:
      'District-level historical cyclone strikes, buffer queries (100/200 km), parametric wind swaths, and 20/50/100-year return periods.',
    badge: '19 BD Districts',
  },
  {
    title: 'Reproducible Browser & Google Colab Workflows',
    description:
      'Every figure includes Show Code, Open in Colab, and direct CSV / GeoJSON downloads—eliminating weeks of manual file conversion.',
    badge: 'Zero-Server',
  },
];

export const TOPIC_DIRECTORY = [
  {
    heading: 'Historical Database',
    items: [
      'All NIO Cyclones (1860–Present)',
      'Bay of Bengal',
      'Arabian Sea',
      'Super Cyclonic Storms',
      'Pre-Satellite vs. Satellite Era',
    ],
  },
  {
    heading: 'Climatology & Dynamics',
    items: [
      'Annual & Monthly Frequency',
      'Rapid Intensification (RI)',
      'Cold Wake SST Cooling',
      'ENSO / IOD / MJO Climate Linker',
    ],
  },
  {
    heading: 'Regional & Coastal Focus',
    items: [
      'Bangladesh 19 Coastal Districts',
      'District Return Periods',
      'Historical Storm Surge Records',
      'Landfall Track Density',
    ],
  },
  {
    heading: 'Open Science & Reproducibility',
    items: [
      'IMD vs. JTWC Inter-comparison',
      'niostorm Python Package',
      'In-Browser DuckDB SQL',
      'Methodology & QC',
    ],
  },
];