"""
FEFO (First-Expired, First-Out) Medicine Wastage Prevention Engine
==================================================================
Author: Principal Digital Health Architect & Senior Full-Stack Engineer
Purpose: Batch-level expiry risk calculation and pre-emptive rebalancing
         dispatches to high-consumption facilities within a 30 km radius.
"""

from __future__ import annotations
import math
import uuid
from dataclasses import dataclass, field
from datetime import date, datetime, timedelta
from typing import List, Dict, Optional, Tuple


@dataclass
class BatchStock:
    inventory_id: str
    facility_id: str
    facility_name: str
    facility_tier: str
    latitude: float
    longitude: float
    medicine_id: str
    generic_name: str
    standard_unit: str
    batch_number: str
    current_stock: int
    reserved_for_dispatch: int
    daily_burn_rate: float
    expiry_date: date
    unit_cost_inr: float = 45.0

    @property
    def net_available(self) -> int:
        return max(0, self.current_stock - self.reserved_for_dispatch)


@dataclass
class FefoRiskAssessment:
    inventory_id: str
    facility_id: str
    facility_name: str
    medicine_id: str
    generic_name: str
    batch_number: str
    standard_unit: str
    current_stock: int
    net_available: int
    daily_burn_rate: float
    expiry_date: date
    days_until_expiry: int
    projected_local_absorption: float
    at_risk_quantity: int
    financial_loss_at_risk_inr: float
    fefo_risk_tier: str  # 'CRITICAL_EXPIRED', 'AT_RISK_WASTAGE', 'MONITORED_NEAR_EXPIRY', 'OPTIMAL'


@dataclass
class FefoRebalanceDispatch:
    dispatch_code: str
    source_facility_id: str
    source_facility_name: str
    target_facility_id: str
    target_facility_name: str
    medicine_id: str
    generic_name: str
    batch_number: str
    standard_unit: str
    rebalance_quantity: int
    transit_distance_km: float
    estimated_transit_hours: float
    expiry_date: date
    days_until_expiry: int
    financial_salvage_inr: float
    rationale: str
    created_at: datetime = field(default_factory=datetime.utcnow)


def calculate_haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """Computes road-adjusted Haversine distance in km."""
    R = 6371.0
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) *
         math.sin(delta_lambda / 2.0) ** 2)
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    road_factor = 1.25  # rural road curvature factor
    return round(R * c * road_factor, 1)


class FefoWastageEngine:
    def __init__(self, current_date: Optional[date] = None, max_rebalance_radius_km: float = 30.0):
        self.current_date = current_date or date.today()
        self.max_rebalance_radius_km = max_rebalance_radius_km

    def evaluate_batch_risk(self, batch: BatchStock) -> FefoRiskAssessment:
        """
        Executes FEFO risk equation:
        AtRiskQuantity = CurrentStock - [(ExpiryDate - CurrentDate) * AvgDailyBurnRate]
        """
        days_until_expiry = max(0, (batch.expiry_date - self.current_date).days)
        projected_absorption = days_until_expiry * batch.daily_burn_rate
        
        # Calculate surplus that will NOT be absorbed locally prior to expiration
        if days_until_expiry <= 0:
            at_risk_qty = batch.net_available
            tier = "CRITICAL_EXPIRED"
        else:
            raw_risk = batch.net_available - projected_absorption
            at_risk_qty = max(0, int(math.ceil(raw_risk)))
            if at_risk_qty > 0:
                tier = "AT_RISK_WASTAGE"
            elif days_until_expiry <= 90:
                tier = "MONITORED_NEAR_EXPIRY"
            else:
                tier = "OPTIMAL"

        financial_risk = round(at_risk_qty * batch.unit_cost_inr, 2)

        return FefoRiskAssessment(
            inventory_id=batch.inventory_id,
            facility_id=batch.facility_id,
            facility_name=batch.facility_name,
            medicine_id=batch.medicine_id,
            generic_name=batch.generic_name,
            batch_number=batch.batch_number,
            standard_unit=batch.standard_unit,
            current_stock=batch.current_stock,
            net_available=batch.net_available,
            daily_burn_rate=batch.daily_burn_rate,
            expiry_date=batch.expiry_date,
            days_until_expiry=days_until_expiry,
            projected_local_absorption=round(projected_absorption, 1),
            at_risk_quantity=at_risk_qty,
            financial_loss_at_risk_inr=financial_risk,
            fefo_risk_tier=tier
        )

    def synthesize_rebalancing_transfers(
        self,
        all_batches: List[BatchStock]
    ) -> Tuple[List[FefoRiskAssessment], List[FefoRebalanceDispatch]]:
        """
        Identifies all at-risk batches and matches them with neighboring health facilities
        within 30 km radius experiencing sustained high consumption to absorb the stock.
        """
        assessments: List[FefoRiskAssessment] = []
        at_risk_items: List[Tuple[BatchStock, FefoRiskAssessment]] = []

        for b in all_batches:
            eval_res = self.evaluate_batch_risk(b)
            assessments.append(eval_res)
            if eval_res.fefo_risk_tier == "AT_RISK_WASTAGE" and eval_res.at_risk_quantity > 0:
                at_risk_items.append((b, eval_res))

        # Sort by urgency: shortest shelf life first
        at_risk_items.sort(key=lambda x: x[1].days_until_expiry)

        dispatches: List[FefoRebalanceDispatch] = []

        for source_batch, risk in at_risk_items:
            transfer_qty_needed = risk.at_risk_quantity

            # Find recipient candidates within 30 km radius with high burn rate
            candidates = []
            for target_batch in all_batches:
                if target_batch.facility_id == source_batch.facility_id:
                    continue
                if target_batch.medicine_id != source_batch.medicine_id:
                    continue

                dist_km = calculate_haversine_distance_km(
                    source_batch.latitude, source_batch.longitude,
                    target_batch.latitude, target_batch.longitude
                )

                if dist_km <= self.max_rebalance_radius_km and target_batch.daily_burn_rate > 0:
                    # Can recipient absorb within the remaining shelf life?
                    potential_absorption = risk.days_until_expiry * target_batch.daily_burn_rate
                    # Prefer high burn rate and closer distance
                    score = (target_batch.daily_burn_rate * 3.0) - (dist_km * 0.5)
                    candidates.append({
                        "target": target_batch,
                        "distance_km": dist_km,
                        "score": score,
                        "potential_absorption": potential_absorption
                    })

            candidates.sort(key=lambda c: c["score"], reverse=True)

            for cand in candidates:
                if transfer_qty_needed <= 0:
                    break

                target_batch: BatchStock = cand["target"]
                distance_km = cand["distance_km"]

                # Deliverable quantity is bounded by target absorption and need
                transfer_units = min(transfer_qty_needed, int(cand["potential_absorption"]))
                if transfer_units <= 0:
                    transfer_units = min(transfer_qty_needed, 50)

                dispatch_code = f"FEFO-{uuid.uuid4().hex[:6].upper()}"
                est_hours = round(distance_km / 35.0, 1)
                salvage_val = round(transfer_units * source_batch.unit_cost_inr, 2)

                dispatches.append(FefoRebalanceDispatch(
                    dispatch_code=dispatch_code,
                    source_facility_id=source_batch.facility_id,
                    source_facility_name=source_batch.facility_name,
                    target_facility_id=target_batch.facility_id,
                    target_facility_name=target_batch.facility_name,
                    medicine_id=source_batch.medicine_id,
                    generic_name=source_batch.generic_name,
                    batch_number=source_batch.batch_number,
                    standard_unit=source_batch.standard_unit,
                    rebalance_quantity=transfer_units,
                    transit_distance_km=distance_km,
                    estimated_transit_hours=est_hours,
                    expiry_date=source_batch.expiry_date,
                    days_until_expiry=risk.days_until_expiry,
                    financial_salvage_inr=salvage_val,
                    rationale=(
                        f"FEFO Wastage Prevention: Batch {source_batch.batch_number} expires in {risk.days_until_expiry} days. "
                        f"Local burn rate ({source_batch.daily_burn_rate}/day) would result in {risk.at_risk_quantity} {source_batch.standard_unit} expired. "
                        f"Rerouting {transfer_units} units to {target_batch.facility_name} ({distance_km} km away) "
                        f"with sustained burn rate of {target_batch.daily_burn_rate}/day prevents ₹{salvage_val:,.0f} drug expiration loss."
                    )
                ))

                transfer_qty_needed -= transfer_units

        return assessments, dispatches


# Self-test demonstration
if __name__ == "__main__":
    today = date(2026, 10, 18)
    engine = FefoWastageEngine(current_date=today, max_rebalance_radius_km=30.0)

    sample_batches = [
        # CHC Balaram: Low burn rate, 45 days to expiry, 220 units in stock -> 166 units at risk!
        BatchStock(
            inventory_id="inv-bal-01",
            facility_id="fac-chc-01",
            facility_name="CHC Balaram",
            facility_tier="CHC",
            latitude=23.510,
            longitude=73.220,
            medicine_id="med-amox-500",
            generic_name="Amoxicillin Caps 500mg",
            standard_unit="Strips (10s)",
            batch_number="AMX-26-402",
            current_stock=220,
            reserved_for_dispatch=0,
            daily_burn_rate=1.2,
            expiry_date=date(2026, 12, 2),
            unit_cost_inr=65.0
        ),
        # PHC Meghraj: 26.5 km away from Balaram, High burn rate (18.5 strips/day)
        BatchStock(
            inventory_id="inv-meg-02",
            facility_id="fac-phc-01",
            facility_name="PHC Meghraj",
            facility_tier="PHC",
            latitude=23.605,
            longitude=73.490,
            medicine_id="med-amox-500",
            generic_name="Amoxicillin Caps 500mg",
            standard_unit="Strips (10s)",
            batch_number="AMX-26-880",
            current_stock=15,
            reserved_for_dispatch=0,
            daily_burn_rate=18.5,
            expiry_date=date(2027, 8, 30),
            unit_cost_inr=65.0
        )
    ]

    assessments, dispatches = engine.synthesize_rebalancing_transfers(sample_batches)
    print("FEFO Assessments:")
    for a in assessments:
        print(f"  [{a.fefo_risk_tier}] {a.generic_name} ({a.batch_number}) at {a.facility_name}: At-Risk Qty: {a.at_risk_quantity}")
    print("\nFEFO Rebalancing Dispatches:")
    for d in dispatches:
        print(f"  {d.dispatch_code}: Transfer {d.rebalance_quantity} {d.standard_unit} from {d.source_facility_name} -> {d.target_facility_name} ({d.transit_distance_km} km)")
