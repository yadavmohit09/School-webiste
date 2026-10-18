// Realistic District Health Network - Devgadh District
// Ground-truth operational dataset with deliberate epidemiological anomalies

export const INITIAL_FACILITIES = [
  {
    facility_id: "fac-dh-01",
    facility_code: "DH-DEV-01",
    name: "Devgadh District Hospital",
    tier: "DISTRICT_HOSPITAL",
    subdistrict: "Devgadh HQ",
    latitude: 23.582,
    longitude: 73.310,
    catchment: 420000,
    has_cold_chain: true,
    total_beds: 150,
    occupied_beds: 124,
    oxygen_beds_avail: 18,
    doctors_present: 14,
    doctors_total: 16,
    active_surge: false,
    phone: "+91 2772 245001"
  },
  {
    facility_id: "fac-chc-01",
    name: "CHC Balaram",
    facility_code: "CHC-BAL-01",
    tier: "CHC",
    subdistrict: "Balaram Block",
    latitude: 23.510,
    longitude: 73.220,
    catchment: 85000,
    has_cold_chain: true,
    total_beds: 30,
    occupied_beds: 22,
    oxygen_beds_avail: 4,
    doctors_present: 3,
    doctors_total: 4,
    active_surge: false,
    phone: "+91 2772 248102"
  },
  {
    facility_id: "fac-chc-02",
    name: "CHC Kadana (Surplus Hub)",
    facility_code: "CHC-KAD-02",
    tier: "CHC",
    subdistrict: "Kadana Block",
    latitude: 23.640,
    longitude: 73.410,
    catchment: 92000,
    has_cold_chain: true,
    total_beds: 30,
    occupied_beds: 29, // Maternity crunch
    oxygen_beds_avail: 2,
    doctors_present: 4,
    doctors_total: 4,
    active_surge: false,
    phone: "+91 2772 249303"
  },
  {
    facility_id: "fac-chc-03",
    name: "CHC Malpur",
    facility_code: "CHC-MAL-03",
    tier: "CHC",
    subdistrict: "Malpur Block",
    latitude: 23.460,
    longitude: 73.380,
    catchment: 78000,
    has_cold_chain: true,
    total_beds: 30,
    occupied_beds: 16,
    oxygen_beds_avail: 7,
    doctors_present: 3,
    doctors_total: 3,
    active_surge: false,
    phone: "+91 2772 244504"
  },
  {
    facility_id: "fac-phc-01",
    name: "PHC Meghraj (Outbreak Epicenter)",
    facility_code: "PHC-MEG-01",
    tier: "PHC",
    subdistrict: "Kadana Block",
    latitude: 23.605,
    longitude: 73.490,
    catchment: 34000,
    has_cold_chain: true,
    total_beds: 6,
    occupied_beds: 6,
    oxygen_beds_avail: 0,
    doctors_present: 1,
    doctors_total: 1,
    active_surge: true,
    surge_syndrome: "Acute Febrile Illness (P. falciparum Malaria)",
    surge_multiplier: 3.4,
    phone: "+91 2772 251105"
  },
  {
    facility_id: "fac-phc-02",
    name: "PHC Tintoi",
    facility_code: "PHC-TIN-02",
    tier: "PHC",
    subdistrict: "Kadana Block",
    latitude: 23.545,
    longitude: 73.440,
    catchment: 28000,
    has_cold_chain: false,
    total_beds: 6,
    occupied_beds: 5,
    oxygen_beds_avail: 1,
    doctors_present: 1,
    doctors_total: 1,
    active_surge: true,
    surge_syndrome: "Vector-Borne Dengue / Malaria",
    surge_multiplier: 2.8,
    phone: "+91 2772 252206"
  },
  {
    facility_id: "fac-phc-03",
    name: "PHC Khedbrahma (Doctor Absent)",
    facility_code: "PHC-KHE-03",
    tier: "PHC",
    subdistrict: "North Frontier",
    latitude: 23.690,
    longitude: 73.200,
    catchment: 31000,
    has_cold_chain: true,
    total_beds: 6,
    occupied_beds: 3,
    oxygen_beds_avail: 1,
    doctors_present: 0, // CRITICAL ABSENTEEISM
    doctors_total: 1,
    active_surge: false,
    phone: "+91 2772 253307"
  },
  {
    facility_id: "fac-phc-04",
    name: "PHC Ratanpur",
    facility_code: "PHC-RAT-04",
    tier: "PHC",
    subdistrict: "Balaram Block",
    latitude: 23.430,
    longitude: 73.260,
    catchment: 26000,
    has_cold_chain: true,
    total_beds: 6,
    occupied_beds: 2,
    oxygen_beds_avail: 2,
    doctors_present: 1,
    doctors_total: 1,
    active_surge: false,
    phone: "+91 2772 254408"
  }
];

export const MEDICINES = [
  {
    medicine_id: "med-art-60",
    drug_code: "DRG-MAL-01",
    name: "Inj. Artesunate 60mg",
    category: "ANTIMALARIAL_EMERGENCY",
    unit: "Vials",
    min_safety_days: 15,
    lead_time_days: 3,
    requires_cold_chain: true
  },
  {
    medicine_id: "med-pcm-iv",
    drug_code: "DRG-FEV-02",
    name: "Paracetamol IV 1000mg/100ml",
    category: "ANALGESIC_ANTIPYRETIC",
    unit: "Bottles",
    min_safety_days: 12,
    lead_time_days: 2,
    requires_cold_chain: false
  },
  {
    medicine_id: "med-oxy-10",
    drug_code: "DRG-MAT-03",
    name: "Inj. Oxytocin 10 IU",
    category: "MATERNAL_HEALTH",
    unit: "Ampoules",
    min_safety_days: 18,
    lead_time_days: 3,
    requires_cold_chain: true
  },
  {
    medicine_id: "med-asv-lyo",
    drug_code: "DRG-EMG-04",
    name: "Anti-Snake Venom (ASV) Lyophilized",
    category: "EMERGENCY_ANTIDOTE",
    unit: "Vials",
    min_safety_days: 20,
    lead_time_days: 4,
    requires_cold_chain: true
  },
  {
    medicine_id: "med-amox-500",
    drug_code: "DRG-ANT-05",
    name: "Amoxicillin Caps 500mg",
    category: "ANTIBIOTIC",
    unit: "Strips (10s)",
    min_safety_days: 14,
    lead_time_days: 2,
    requires_cold_chain: false
  }
];

export const INITIAL_INVENTORY = [
  // PHC Meghraj: Depleted Artesunate and Paracetamol during active malaria outbreak
  {
    inventory_id: "inv-01",
    facility_id: "fac-phc-01",
    medicine_id: "med-art-60",
    batch_number: "ART-26-081",
    current_stock: 24,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 7.5,
    expiry: "2027-06-30"
  },
  {
    inventory_id: "inv-02",
    facility_id: "fac-phc-01",
    medicine_id: "med-pcm-iv",
    batch_number: "PCM-26-114",
    current_stock: 36,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 14.0,
    expiry: "2027-09-30"
  },
  // PHC Tintoi: Critical Artesunate
  {
    inventory_id: "inv-03",
    facility_id: "fac-phc-02",
    medicine_id: "med-art-60",
    batch_number: "ART-26-042",
    current_stock: 16,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 5.0,
    expiry: "2027-04-15"
  },
  // CHC Kadana: Massive Surplus of Artesunate & Paracetamol (14.2 km from Meghraj!)
  {
    inventory_id: "inv-04",
    facility_id: "fac-chc-02",
    medicine_id: "med-art-60",
    batch_number: "ART-26-902",
    current_stock: 450,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 6.0,
    expiry: "2027-11-30"
  },
  {
    inventory_id: "inv-05",
    facility_id: "fac-chc-02",
    medicine_id: "med-pcm-iv",
    batch_number: "PCM-26-805",
    current_stock: 620,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 11.0,
    expiry: "2027-12-31"
  },
  // CHC Malpur: Steady backup donor
  {
    inventory_id: "inv-06",
    facility_id: "fac-chc-03",
    medicine_id: "med-art-60",
    batch_number: "ART-26-443",
    current_stock: 320,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 4.5,
    expiry: "2027-08-31"
  },
  // DH Devgadh: Central District Strategic Reserve
  {
    inventory_id: "inv-07",
    facility_id: "fac-dh-01",
    medicine_id: "med-art-60",
    batch_number: "ART-26-001",
    current_stock: 1950,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 22.0,
    expiry: "2028-01-31"
  },
  {
    inventory_id: "inv-08",
    facility_id: "fac-dh-01",
    medicine_id: "med-pcm-iv",
    batch_number: "PCM-26-002",
    current_stock: 2800,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 38.0,
    expiry: "2027-12-31"
  },
  {
    inventory_id: "inv-09",
    facility_id: "fac-phc-03", // Khedbrahma
    medicine_id: "med-asv-lyo",
    batch_number: "ASV-26-310",
    current_stock: 2, // Critical snakebite risk!
    reserved_for_dispatch: 0,
    baseline_burn_rate: 0.8,
    expiry: "2027-05-31"
  },
  {
    inventory_id: "inv-10",
    facility_id: "fac-dh-01",
    medicine_id: "med-asv-lyo",
    batch_number: "ASV-26-009",
    current_stock: 85,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 2.0,
    expiry: "2027-10-31"
  },
  // CHC Balaram: FEFO At-Risk Batch (Low consumption, nearing expiry in 52 days)
  {
    inventory_id: "inv-11",
    facility_id: "fac-chc-01",
    medicine_id: "med-amox-500",
    batch_number: "AMX-26-402",
    current_stock: 240,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 1.1,
    expiry: "2026-12-09" // 52 days -> At-Risk Quantity: ~183 units!
  },
  // PHC Ratanpur: FEFO At-Risk Batch (41 days to expiry, low local burn)
  {
    inventory_id: "inv-12",
    facility_id: "fac-phc-04",
    medicine_id: "med-pcm-iv",
    batch_number: "PCM-26-099",
    current_stock: 140,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 0.8,
    expiry: "2026-11-28" // 41 days -> At-Risk Quantity: ~107 units!
  },
  // PHC Meghraj: Sustained High Burn Rate for Amoxicillin (Recipient candidate within 26 km)
  {
    inventory_id: "inv-13",
    facility_id: "fac-phc-01",
    medicine_id: "med-amox-500",
    batch_number: "AMX-26-880",
    current_stock: 15,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 16.0,
    expiry: "2027-08-30"
  },
  // PHC Tintoi: High Burn Rate for IV Paracetamol (Recipient candidate within 22 km)
  {
    inventory_id: "inv-14",
    facility_id: "fac-phc-02",
    medicine_id: "med-pcm-iv",
    batch_number: "PCM-26-777",
    current_stock: 18,
    reserved_for_dispatch: 0,
    baseline_burn_rate: 12.0,
    expiry: "2027-05-30"
  }
];

export const HOURLY_FOOTFALL_TRENDS = [
  { hour: "08:00", Meghraj: 18, Kadana: 25, DistrictHospital: 65, Khedbrahma: 12 },
  { hour: "09:00", Meghraj: 46, Kadana: 54, DistrictHospital: 140, Khedbrahma: 28 },
  { hour: "10:00", Meghraj: 88, Kadana: 72, DistrictHospital: 210, Khedbrahma: 55 },
  { hour: "11:00", Meghraj: 112, Kadana: 85, DistrictHospital: 260, Khedbrahma: 72 }, // Outbreak peak
  { hour: "12:00", Meghraj: 104, Kadana: 76, DistrictHospital: 245, Khedbrahma: 68 },
  { hour: "13:00", Meghraj: 74, Kadana: 50, DistrictHospital: 180, Khedbrahma: 42 },
  { hour: "14:00", Meghraj: 52, Kadana: 38, DistrictHospital: 135, Khedbrahma: 30 }
];

export const RECENT_SYMPTOM_LOGS = [
  {
    id: "sym-101",
    facility: "PHC Meghraj",
    time: "10 mins ago",
    syndrome: "Acute Febrile Illness w/ Chills",
    patient: "Female, 28y",
    severity: "CRITICAL",
    transcript: "मरीज को 3 दिन से तेज ठंड लगकर बुखार आ रहा है, उल्टियां हो रही हैं और कमजोरी है। Rapid kit showed Plasmodium falciparum positive.",
    suggested_rx: "Inj. Artesunate 60mg stat + IV Paracetamol"
  },
  {
    id: "sym-102",
    facility: "PHC Tintoi",
    time: "24 mins ago",
    syndrome: "High Fever & Thrombocytopenia",
    patient: "Male, 14y",
    severity: "URGENT",
    transcript: "Severe headache, retro-orbital pain, body ache for 4 days. Suspected Dengue fever.",
    suggested_rx: "IV Fluids + Oral Paracetamol (Avoid NSAIDs)"
  },
  {
    id: "sym-103",
    facility: "PHC Khedbrahma",
    time: "38 mins ago",
    syndrome: "Suspected Neurotoxic Snakebite",
    patient: "Male, 42y (Farmer)",
    severity: "LIFE_THREATENING",
    transcript: "Patient bitten in paddy field 1 hr ago. Ptosis and slurred speech developing. MO absent; Staff Nurse administering primary wound care.",
    suggested_rx: "Immediate ASV 10 vials infusion & urgent 108 ambulance transfer to DH Devgadh"
  }
];
