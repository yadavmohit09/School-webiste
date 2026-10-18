"""
ArogyaPulse - Executable District Mock Data Generator & Simulation Harness
==========================================================================
Generates realistic, anomaly-driven public health records for 'Devgadh District',
simulates active outbreaks, stockouts, and absenteeism, and executes the
predictive redistribution engine live.
"""

import json
import random
from datetime import date, datetime, timedelta
from engine import (
    FacilityLocation,
    MedicineStockRecord,
    calculate_predictive_stockout,
    DistrictResourceRedistributionEngine
)

def build_devgadh_district_facilities():
    """Returns realistic geographic facility network for Devgadh District."""
    return {
        "fac-dh-01": FacilityLocation("fac-dh-01", "DH-DEV-01", "Devgadh District Hospital", "DISTRICT_HOSPITAL", 23.582, 73.310, True),
        "fac-chc-01": FacilityLocation("fac-chc-01", "CHC-BAL-01", "CHC Balaram", "CHC", 23.510, 73.220, True),
        "fac-chc-02": FacilityLocation("fac-chc-02", "CHC-KAD-02", "CHC Kadana", "CHC", 23.640, 73.410, True),
        "fac-chc-03": FacilityLocation("fac-chc-03", "CHC-MAL-03", "CHC Malpur", "CHC", 23.460, 73.380, True),
        "fac-phc-01": FacilityLocation("fac-phc-01", "PHC-MEG-01", "PHC Meghraj (Outbreak Epicenter)", "PHC", 23.605, 73.490, True),
        "fac-phc-02": FacilityLocation("fac-phc-02", "PHC-TIN-02", "PHC Tintoi", "PHC", 23.545, 73.440, False),
        "fac-phc-03": FacilityLocation("fac-phc-03", "PHC-KHE-03", "PHC Khedbrahma (Doctor Absent)", "PHC", 23.690, 73.200, True),
        "fac-phc-04": FacilityLocation("fac-phc-04", "PHC-RAT-04", "PHC Ratanpur", "PHC", 23.430, 73.260, True),
        "fac-phc-05": FacilityLocation("fac-phc-05", "PHC-AMB-05", "PHC Ambaji Border", "PHC", 23.720, 73.150, False),
        "fac-phc-06": FacilityLocation("fac-phc-06", "PHC-BAY-06", "PHC Bayad Rural", "PHC", 23.400, 73.420, True),
    }

def seed_inventory_and_run_simulation():
    facilities = build_devgadh_district_facilities()
    as_of_date = date(2026, 8, 15)  # Peak monsoon date
    
    print("=" * 80)
    print("AROGYAPULSE - DISTRICT PUBLIC HEALTH TELEMETRY & DISPATCH SIMULATOR")
    print(f"District: Devgadh | Simulated Timestamp: {as_of_date.strftime('%B %d, %Y')} (Monsoon Cycle)")
    print("=" * 80)

    # Medicine definitions
    med_artesunate = ("med-art-60", "DRG-MAL-01", "Inj. Artesunate 60mg", 3, True)
    med_pcm = ("med-pcm-iv", "DRG-FEV-02", "Paracetamol IV Infusion 1000mg", 2, False)
    med_oxytocin = ("med-oxy-10", "DRG-MAT-03", "Inj. Oxytocin 10 IU", 3, True)
    med_asv = ("med-asv-lyo", "DRG-EMG-04", "Anti-Snake Venom (ASV) Lyophilized", 4, True)

    inventory_records = []
    syndrome_spikes = {}

    # ANOMALY 1: Severe Monsoon Malaria Outbreak at PHC Meghraj & PHC Tintoi
    syndrome_spikes[("fac-phc-01", med_artesunate[0])] = 3.4  # 340% spike in febrile/malaria cases
    syndrome_spikes[("fac-phc-01", med_pcm[0])] = 2.8
    syndrome_spikes[("fac-phc-02", med_artesunate[0])] = 2.9
    syndrome_spikes[("fac-phc-02", med_pcm[0])] = 2.5

    # 1. PHC Meghraj - Depleted Artesunate and low PCM
    inventory_records.append(MedicineStockRecord(
        "inv-01", "fac-phc-01", med_artesunate[0], med_artesunate[1], med_artesunate[2],
        current_stock=24, reserved_for_dispatch=0, baseline_burn_rate=8.0, batch_number="BAT-ART-2601",
        expiry_date=date(2027, 4, 30), lead_time_days=3, requires_cold_chain=True
    ))
    inventory_records.append(MedicineStockRecord(
        "inv-02", "fac-phc-01", med_pcm[0], med_pcm[1], med_pcm[2],
        current_stock=35, reserved_for_dispatch=0, baseline_burn_rate=14.0, batch_number="BAT-PCM-2605",
        expiry_date=date(2027, 8, 30), lead_time_days=2, requires_cold_chain=False
    ))

    # 2. PHC Tintoi - Depleted Artesunate
    inventory_records.append(MedicineStockRecord(
        "inv-03", "fac-phc-02", med_artesunate[0], med_artesunate[1], med_artesunate[2],
        current_stock=18, reserved_for_dispatch=0, baseline_burn_rate=6.0, batch_number="BAT-ART-2602",
        expiry_date=date(2027, 3, 31), lead_time_days=3, requires_cold_chain=True
    ))

    # 3. CHC Kadana - Surplus Center within 16 km of PHC Meghraj
    inventory_records.append(MedicineStockRecord(
        "inv-04", "fac-chc-02", med_artesunate[0], med_artesunate[1], med_artesunate[2],
        current_stock=420, reserved_for_dispatch=0, baseline_burn_rate=5.0, batch_number="BAT-ART-2699",
        expiry_date=date(2027, 9, 30), lead_time_days=3, requires_cold_chain=True
    ))
    inventory_records.append(MedicineStockRecord(
        "inv-05", "fac-chc-02", med_pcm[0], med_pcm[1], med_pcm[2],
        current_stock=650, reserved_for_dispatch=0, baseline_burn_rate=12.0, batch_number="BAT-PCM-2688",
        expiry_date=date(2027, 11, 30), lead_time_days=2, requires_cold_chain=False
    ))

    # 4. CHC Malpur - Surplus Center
    inventory_records.append(MedicineStockRecord(
        "inv-06", "fac-chc-03", med_artesunate[0], med_artesunate[1], med_artesunate[2],
        current_stock=380, reserved_for_dispatch=0, baseline_burn_rate=4.0, batch_number="BAT-ART-2644",
        expiry_date=date(2027, 10, 31), lead_time_days=3, requires_cold_chain=True
    ))

    # 5. DH Devgadh - Massive District Buffer
    inventory_records.append(MedicineStockRecord(
        "inv-07", "fac-dh-01", med_artesunate[0], med_artesunate[1], med_artesunate[2],
        current_stock=1800, reserved_for_dispatch=0, baseline_burn_rate=25.0, batch_number="BAT-ART-2600",
        expiry_date=date(2027, 12, 31), lead_time_days=2, requires_cold_chain=True
    ))
    inventory_records.append(MedicineStockRecord(
        "inv-08", "fac-dh-01", med_pcm[0], med_pcm[1], med_pcm[2],
        current_stock=2400, reserved_for_dispatch=0, baseline_burn_rate=40.0, batch_number="BAT-PCM-2600",
        expiry_date=date(2027, 12, 31), lead_time_days=2, requires_cold_chain=False
    ))

    # Calculate predictions for all records
    predictions = {}
    print("\n[PHASE 1] PREDICTIVE STOCK-OUT RISK ANALYSIS (EPIDEMIOLOGICAL SURGE ADJUSTED):")
    print(f"{'FACILITY':<30} | {'MEDICINE':<22} | {'AVAIL':<6} | {'BURN/D':<7} | {'DAYS LEFT':<9} | {'STATUS':<10} | {'URGENCY'}")
    print("-" * 105)

    for rec in inventory_records:
        spike = syndrome_spikes.get((rec.facility_id, rec.medicine_id), 1.0)
        pred = calculate_predictive_stockout(rec, as_of_date=as_of_date, recent_syndrome_spike_ratio=spike)
        predictions[(rec.facility_id, rec.medicine_id)] = pred
        
        fac_name = facilities[rec.facility_id].name[:28]
        status_tag = "DEPLETED" if pred.is_depleted else ("CRITICAL" if pred.is_critical else "NORMAL")
        print(f"{fac_name:<30} | {pred.generic_name[:22]:<22} | {pred.net_available_stock:<6} | {pred.effective_daily_burn_rate:<7.1f} | {pred.days_of_supply_remaining:<9.1f} | {status_tag:<10} | {pred.urgency_score:<5.1f}/100")

    # Run redistribution engine
    engine = DistrictResourceRedistributionEngine(
        max_transit_distance_km=45.0,
        min_donor_retention_days=18.0,
        avg_rural_transit_speed_kmh=35.0
    )

    dispatches = engine.solve_rebalancing(facilities, inventory_records, predictions)

    print("\n" + "=" * 80)
    print(f"[PHASE 2] AUTOMATED MUTUAL-AID DISPATCH ORDERS GENERATED ({len(dispatches)} TRANSFERS PROPOSED):")
    print("=" * 80)

    for idx, d in enumerate(dispatches, 1):
        print(f"\nDispatch Order #{idx} [{d.dispatch_code}] - Priority Urgency: {d.algorithmic_urgency_score}/100")
        print(f"  Transfer     : {d.transfer_quantity} Units of {d.generic_name} (Batch: {d.batch_number})")
        print(f"  Route        : {d.source_facility_name} ---> {d.target_facility_name}")
        print(f"  Geospatial   : {d.transit_distance_km} km | Est. Road Transit Time: {d.estimated_transit_hours} hrs")
        print(f"  Rationale    : {d.rationale}")

    # Generate sample SQL batch script to demonstrate direct execution
    sql_statements = [
        "-- ArogyaPulse Automated Simulation Seed",
        f"INSERT INTO health_facilities (facility_id, facility_code, official_name, tier, district_name, subdistrict_block, latitude, longitude) VALUES"
    ]
    fac_values = []
    for f in facilities.values():
        fac_values.append(f"('{f.facility_id}', '{f.facility_code}', '{f.name}', '{f.tier}', 'Devgadh', 'Central', {f.latitude}, {f.longitude})")
    sql_statements.append(",\n".join(fac_values) + ";")

    with open("mock_simulation_output.json", "w") as jf:
        json.dump([d.__dict__ for d in dispatches], jf, default=str, indent=2)

    print("\n[SUCCESS] Simulation complete. Raw dispatch proposals dumped to mock_simulation_output.json")

if __name__ == "__main__":
    seed_inventory_and_run_simulation()
