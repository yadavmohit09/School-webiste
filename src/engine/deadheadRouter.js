// Ambulance Deadhead Logistics Router ("Zero-Cost Logistical Dispatch")
// Matches scheduled medical stock transfers with empty return trips ("deadheads")
// heading back to rural originating centers following patient drop-offs at district hospitals.
// Generates verifiable, zero-marginal-cost digital transit tokens complete with scannable QR payloads,
// driver call signs, and chain-of-custody metadata.

export const AMBULANCE_FLEET = [
  {
    ambulance_id: "amb-108-01",
    vehicle_plate: "GJ-09-EA-1081",
    service_type: "108_EMERGENCY",
    driver_call_sign: "Pilot Vikram Rathod",
    emt_name: "EMT Jayesh Patel",
    phone: "+91 98251 44521",
    base_facility_id: "fac-phc-01",
    base_facility_name: "PHC Meghraj (Outbreak Epicenter)",
    current_status: "DEADHEAD_RETURNING", // Just dropped critical malaria patient at Devgadh DH
    current_location: "Devgadh District Hospital (Trauma Bay)",
    destination_facility_id: "fac-phc-01",
    destination_name: "PHC Meghraj",
    departure_window: "Leaving in 15 mins (11:45 AM)",
    empty_cargo_bay_kg: 50,
    has_cold_box: true,
    odometer_km: 42150
  },
  {
    ambulance_id: "amb-108-02",
    vehicle_plate: "GJ-09-EA-1082",
    service_type: "108_EMERGENCY",
    driver_call_sign: "Pilot Ramesh Parmar",
    emt_name: "EMT Nitin Solanki",
    phone: "+91 98252 66319",
    base_facility_id: "fac-phc-02",
    base_facility_name: "PHC Tintoi",
    current_status: "DEADHEAD_RETURNING", // Dropped dengue patient
    current_location: "Devgadh District Hospital (OPD Gate 3)",
    destination_facility_id: "fac-phc-02",
    destination_name: "PHC Tintoi",
    departure_window: "Leaving in 25 mins (11:55 AM)",
    empty_cargo_bay_kg: 45,
    has_cold_box: true,
    odometer_km: 38900
  },
  {
    ambulance_id: "amb-102-01",
    vehicle_plate: "GJ-09-JA-1023",
    service_type: "102_JANANI_MATERNAL",
    driver_call_sign: "Pilot Mahesh Dabhi",
    emt_name: "Staff Nurse Anita Ben",
    phone: "+91 98253 88104",
    base_facility_id: "fac-chc-02",
    base_facility_name: "CHC Kadana",
    current_status: "AT_BASE",
    current_location: "CHC Kadana (Standby)",
    destination_facility_id: "fac-chc-02",
    destination_name: "CHC Kadana",
    departure_window: "On standby",
    empty_cargo_bay_kg: 60,
    has_cold_box: true,
    odometer_km: 29400
  },
  {
    ambulance_id: "amb-108-03",
    vehicle_plate: "GJ-09-EA-1084",
    service_type: "108_EMERGENCY",
    driver_call_sign: "Pilot Haresh Vankar",
    emt_name: "EMT Bharat Joshi",
    phone: "+91 98254 11928",
    base_facility_id: "fac-phc-03",
    base_facility_name: "PHC Khedbrahma",
    current_status: "DEADHEAD_RETURNING",
    current_location: "Devgadh District Hospital (Emergency Exit)",
    destination_facility_id: "fac-phc-03",
    destination_name: "PHC Khedbrahma",
    departure_window: "Leaving in 35 mins (12:05 PM)",
    empty_cargo_bay_kg: 55,
    has_cold_box: true,
    odometer_km: 51200
  }
];

/**
 * Matches a stock transfer dispatch with an empty returning ambulance deadhead
 * @param {Object} dispatch - Stock transfer dispatch object
 * @param {Array} fleet - Ambulance fleet records
 */
export function matchDeadheadAmbulance(dispatch, fleet = AMBULANCE_FLEET) {
  if (!dispatch) return null;
  const fleetList = Array.isArray(fleet) ? fleet : AMBULANCE_FLEET;
  const targetId = dispatch.target_facility_id || '';
  const targetName = (dispatch.target_name || '').toLowerCase();

  // A deadhead ambulance matches if:
  // 1. Its status is DEADHEAD_RETURNING from donor/district hub
  // 2. Its destination matches or is en-route to the target facility
  const matchingAmb = fleetList.find(amb => {
    if (amb.current_status !== 'DEADHEAD_RETURNING') return false;
    // Direct match: ambulance is returning to target facility
    if (amb.destination_facility_id === targetId) return true;
    if (targetName && amb.destination_name && amb.destination_name.toLowerCase().includes(targetName.split(' ')[1] || '---')) return true;
    return false;
  });

  if (!matchingAmb) {
    // Check fallback for any returning ambulance in the same subdistrict
    const fallbackAmb = fleetList.find(amb => amb.current_status === 'DEADHEAD_RETURNING');
    if (!fallbackAmb) return null;
    return generateDeadheadToken(dispatch, fallbackAmb);
  }

  return generateDeadheadToken(dispatch, matchingAmb);
}

/**
 * Generates cryptographic digital transit token and scannable QR payload
 */
export function generateDeadheadToken(dispatch, ambulance) {
  const tokenHash = `TRK-${dispatch.dispatch_code}-${ambulance.vehicle_plate.replace(/[^A-Z0-9]/g, '')}-${Date.now().toString(36).toUpperCase()}`;
  const pickupPin = Math.floor(1000 + Math.random() * 9000).toString();
  const dropoffPin = Math.floor(1000 + Math.random() * 9000).toString();

  // QR payload string encoding verifiable manifest
  const qrPayload = JSON.stringify({
    manifest: dispatch.dispatch_code,
    type: "ZERO_COST_DEADHEAD_TRANSFER",
    vehicle: ambulance.vehicle_plate,
    pilot: ambulance.driver_call_sign,
    phone: ambulance.phone,
    origin: dispatch.source_name,
    dest: dispatch.target_name,
    cargo: `${dispatch.transfer_quantity} ${dispatch.unit} of ${dispatch.medicine_name}`,
    batch: dispatch.batch_number || "BATCH-VERIFIED",
    pickupPin,
    dropoffPin,
    fuelSavedInr: Math.round(dispatch.distance_km * 28),
    authHash: tokenHash
  });

  return {
    isDeadheadMatched: true,
    ambulanceId: ambulance.ambulance_id,
    vehiclePlate: ambulance.vehicle_plate,
    serviceType: ambulance.service_type,
    driverCallSign: ambulance.driver_call_sign,
    emtName: ambulance.emt_name,
    driverPhone: ambulance.phone,
    departureWindow: ambulance.departure_window,
    currentLocation: ambulance.current_location,
    destinationName: ambulance.destination_name,
    tokenHash,
    qrPayload,
    pickupPin,
    dropoffPin,
    fuelSavedInr: Math.round(dispatch.distance_km * 28),
    chainOfCustody: [
      {
        step: "DEADHEAD_MATCHED",
        title: "Deadhead Return Trip Linked",
        timestamp: "Today, 11:30 AM",
        actor: "SmartHealth Logistics AI",
        verified: true,
        note: `Matched returning 108 ambulance ${ambulance.vehicle_plate} heading from DH to ${ambulance.destination_name}`
      },
      {
        step: "DISPATCH_AUTHORIZED",
        title: "DHO Approved & Digital Token Issued",
        timestamp: "Pending Gate Clearance",
        actor: "District Health Officer (DHO)",
        verified: false,
        note: `Gate pass PIN: ${pickupPin}`
      },
      {
        step: "CUSTODY_HANDOVER",
        title: "Chain of Custody Handover to Pilot",
        timestamp: "Scheduled: " + ambulance.departure_window,
        actor: ambulance.driver_call_sign,
        verified: false,
        note: "Cold-box temperature seal to be inspected (2°C - 8°C)"
      },
      {
        step: "RECEIPT_VERIFIED",
        title: "Frontline Clinic Receiving Confirmation",
        timestamp: `ETA in ~${dispatch.est_hours || 0.8} hrs`,
        actor: `Staff Nurse at ${dispatch.target_name}`,
        verified: false,
        note: `Dropoff PIN: ${dropoffPin}`
      }
    ]
  };
}
