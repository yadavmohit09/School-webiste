"""
ArogyaPulse - Predictive Inventory & District Mutual-Aid Redistribution Engine
=============================================================================
Author: Principal Full-Stack & AI Solutions Architect (Digital Public Health)
Purpose: Production-ready operational forecasting and distance-constrained
         inter-facility pharmaceutical rebalancing for PHCs and CHCs.
"""

from __future__ import annotations
import math
import uuid
from dataclasses import dataclass, field
from datetime import datetime, date, timedelta
from typing import List, Dict, Optional, Tuple


# ==============================================================================
# 1. DOMAIN DATA MODELS & TYPE DEFINITIONS
# ==============================================================================

@dataclass(frozen=True)
class FacilityLocation:
    facility_id: str
    facility_code: str
    name: str
    tier: str  # 'SUBCENTRE', 'PHC', 'CHC', 'SDH', 'DISTRICT_HOSPITAL'
    latitude: float
    longitude: float
    has_cold_chain: bool = True


@dataclass
class MedicineStockRecord:
    inventory_id: str
    facility_id: str
    medicine_id: str
    drug_code: str
    generic_name: str
    current_stock: int
    reserved_for_dispatch: int
    baseline_burn_rate: float  # Units consumed per day under normal conditions
    batch_number: str
    expiry_date: date
    lead_time_days: int = 3
    requires_cold_chain: bool = False

    @property
    def net_available_stock(self) -> int:
        return max(0, self.current_stock - self.reserved_for_dispatch)


@dataclass
class StockoutPrediction:
    facility_id: str
    medicine_id: str
    generic_name: str
    net_available_stock: int
    effective_daily_burn_rate: float
    days_of_supply_remaining: float
    safety_stock_threshold: int
    projected_stockout_date: Optional[date]
    is_critical: bool
    is_depleted: bool
    recommended_replenishment_qty: int
    urgency_score: float  # Continuous 0.0 - 100.0 score


@dataclass
class DispatchOrder:
    dispatch_code: str
    source_facility_id: str
    source_facility_name: str
    target_facility_id: str
    target_facility_name: str
    medicine_id: str
    generic_name: str
    batch_number: str
    transfer_quantity: int
    transit_distance_km: float
    estimated_transit_hours: float
    algorithmic_urgency_score: float
    rationale: str
    timestamp: datetime = field(default_factory=datetime.utcnow)


# ==============================================================================
# 2. GEOSPATIAL DISTANCE UTILITIES (HAVERSINE)
# ==============================================================================

def calculate_haversine_distance_km(lat1: float, lon1: float, lat2: float, lon2: float) -> float:
    """
    Computes great-circle distance between two geographic coordinates using
    the Haversine formula, adjusted for earth curvature.
    """
    R = 6371.0  # Earth's mean radius in kilometers
    phi1, phi2 = math.radians(lat1), math.radians(lat2)
    delta_phi = math.radians(lat2 - lat1)
    delta_lambda = math.radians(lon2 - lon1)

    a = (math.sin(delta_phi / 2.0) ** 2 +
         math.cos(phi1) * math.cos(phi2) * (math.sin(delta_lambda / 2.0) ** 2))
    c = 2.0 * math.atan2(math.sqrt(a), math.sqrt(1.0 - a))
    
    # 1.25 road winding multiplier for realistic rural road network travel
    road_network_factor = 1.25
    return round(R * c * road_network_factor, 2)


# ==============================================================================
# 3. SEASONAL-ADJUSTED PREDICTIVE STOCK-OUT CALCULATION FUNCTION
# ==============================================================================

def get_seasonal_epidemiological_multiplier(
    category_or_drug: str,
    target_date: date,
    recent_syndrome_spike_ratio: float = 1.0
) -> float:
    """
    Determines demand surge coefficient based on Indian climatic epidemiological cycles:
      - Monsoon (July - September): Peak vector-borne (Malaria/Dengue) & water-borne (Diarrhea)
      - Winter (December - February): Peak Acute Respiratory Infections (ARI / COPD)
      - Summer (April - June): Dehydration & ORS/IV Fluid surge
    Combined with live syndromic triage intake multiplier from frontline health worker logs.
    """
    month = target_date.month
    base_climate_factor = 1.0
    drug_lower = category_or_drug.lower()

    if 7 <= month <= 9:  # Monsoon season
        if any(kw in drug_lower for kw in ["artesunate", "paracetamol", "fluid", "ringer", "ors", "zinc"]):
            base_climate_factor = 2.25
        elif any(kw in drug_lower for kw in ["doxycycline", "amoxicillin"]):
            base_climate_factor = 1.6
    elif month in [12, 1, 2]:  # Peak winter
        if any(kw in drug_lower for kw in ["azithromycin", "salbutamol", "cough", "paracetamol"]):
            base_climate_factor = 1.85
    elif 4 <= month <= 6:  # Extreme summer
        if any(kw in drug_lower for kw in ["ors", "ringer", "saline", "electrolyte"]):
            base_climate_factor = 2.1

    # Clamp live syndromic surge multiplier between 0.8x and 3.5x to prevent erratic outliers
    sanitized_spike = max(0.8, min(recent_syndrome_spike_ratio, 3.5))
    
    return round(base_climate_factor * sanitized_spike, 3)


def calculate_predictive_stockout(
    stock_record: MedicineStockRecord,
    as_of_date: date,
    recent_syndrome_spike_ratio: float = 1.0,
    service_level_z_score: float = 1.65,  # 95% service level protection
    demand_std_dev: Optional[float] = None,
    lead_time_std_dev: float = 1.0
) -> StockoutPrediction:
    """
    Computes a seasonal-adjusted predictive stockout analysis.
    
    Formulas applied:
      1. Effective Daily Burn Rate (EDBR) = Baseline Burn Rate * Seasonal Multiplier
      2. Safety Stock (SS) = Z * sqrt( LeadTime * Var(Demand) + EDBR^2 * Var(LeadTime) )
      3. Days of Supply Remaining = Net Available Stock / EDBR
      4. Critical Threshold = Lead Time Days + (Safety Stock / EDBR)
    """
    seasonal_multiplier = get_seasonal_epidemiological_multiplier(
        category_or_drug=stock_record.generic_name,
        target_date=as_of_date,
        recent_syndrome_spike_ratio=recent_syndrome_spike_ratio
    )

    edbr = max(0.2, round(stock_record.baseline_burn_rate * seasonal_multiplier, 2))
    
    # Statistical safety stock calculation
    sigma_d = demand_std_dev if demand_std_dev is not None else (edbr * 0.35)
    lead_time = stock_record.lead_time_days
    
    # Safety stock variance components
    term1 = lead_time * (sigma_d ** 2)
    term2 = (edbr ** 2) * (lead_time_std_dev ** 2)
    safety_stock = int(math.ceil(service_level_z_score * math.sqrt(term1 + term2)))

    available_stock = stock_record.net_available_stock
    
    if edbr > 0:
        days_remaining = round(available_stock / edbr, 1)
    else:
        days_remaining = 999.0

    critical_days_threshold = lead_time + round(safety_stock / edbr, 1)
    is_depleted = available_stock <= 0
    is_critical = days_remaining <= critical_days_threshold

    if days_remaining < 365:
        projected_stockout_date = as_of_date + timedelta(days=int(math.floor(days_remaining)))
    else:
        projected_stockout_date = None

    # Target optimal buffer: 25 days of effective burn rate
    target_inventory = int(math.ceil(edbr * 25)) + safety_stock
    recommended_replenishment_qty = max(0, target_inventory - available_stock)

    # Urgency Score: 0 (Normal) to 100 (Immediate Life-Threatening Stockout)
    if is_depleted:
        urgency_score = 100.0
    elif days_remaining <= 1.0:
        urgency_score = 95.0
    elif days_remaining <= 3.0:
        urgency_score = 80.0 + (3.0 - days_remaining) * 5.0
    elif is_critical:
        urgency_score = 50.0 + (critical_days_threshold - days_remaining) * 5.0
    else:
        urgency_score = max(0.0, 40.0 - days_remaining)

    return StockoutPrediction(
        facility_id=stock_record.facility_id,
        medicine_id=stock_record.medicine_id,
        generic_name=stock_record.generic_name,
        net_available_stock=available_stock,
        effective_daily_burn_rate=edbr,
        days_of_supply_remaining=days_remaining,
        safety_stock_threshold=safety_stock,
        projected_stockout_date=projected_stockout_date,
        is_critical=is_critical,
        is_depleted=is_depleted,
        recommended_replenishment_qty=recommended_replenishment_qty,
        urgency_score=round(min(100.0, urgency_score), 1)
    )


# ==============================================================================
# 4. DISTANCE-CONSTRAINED DISTRICT RESOURCE REDISTRIBUTION ENGINE
# ==============================================================================

class DistrictResourceRedistributionEngine:
    """
    Automated District Mutual-Aid Solver.
    Matches facilities experiencing critical medicine depletion with nearby surplus centers
    while respecting geographic proximity, facility operational hierarchy, cold-chain
    feasibility, and donor safety reserve constraints.
    """

    def __init__(
        self,
        max_transit_distance_km: float = 40.0,
        min_donor_retention_days: float = 18.0,
        avg_rural_transit_speed_kmh: float = 35.0
    ):
        self.max_distance_km = max_transit_distance_km
        self.min_donor_retention_days = min_donor_retention_days
        self.avg_speed_kmh = avg_rural_transit_speed_kmh

        # Operational tier priority: Higher tiers are preferred donors to protect peripheral PHCs
        self.tier_donor_preference = {
            'DISTRICT_HOSPITAL': 100,
            'SDH': 80,
            'CHC': 60,
            'PHC': 20,
            'SUBCENTRE': 0
        }

    def solve_rebalancing(
        self,
        facilities: Dict[str, FacilityLocation],
        inventory_records: List[MedicineStockRecord],
        predictions: Dict[Tuple[str, str], StockoutPrediction]  # Key: (facility_id, medicine_id)
    ) -> List[DispatchOrder]:
        """
        Executes multi-facility mutual-aid matching.
        Returns optimized, conflict-free dispatch proposals.
        """
        dispatches: List[DispatchOrder] = []

        # 1. Identify critical receivers: Sort by highest urgency score first
        deficit_targets = [
            pred for pred in predictions.values()
            if pred.is_critical or pred.is_depleted
        ]
        deficit_targets.sort(key=lambda p: p.urgency_score, reverse=True)

        # Track mutable available stock during allocation cycle to prevent double-promising
        donor_available_pool: Dict[Tuple[str, str], int] = {}
        inventory_lookup: Dict[Tuple[str, str], MedicineStockRecord] = {}

        for rec in inventory_records:
            key = (rec.facility_id, rec.medicine_id)
            inventory_lookup[key] = rec
            pred = predictions.get(key)
            if pred:
                # Donor must keep at least (min_donor_retention_days * effective burn rate)
                safe_buffer = int(math.ceil(pred.effective_daily_burn_rate * self.min_donor_retention_days))
                surplus = max(0, rec.net_available_stock - safe_buffer)
                donor_available_pool[key] = surplus
            else:
                donor_available_pool[key] = 0

        # 2. Iterate through each critically depleted facility requirement
        for target_pred in deficit_targets:
            target_fac = facilities.get(target_pred.facility_id)
            if not target_fac:
                continue

            deficit_qty = target_pred.recommended_replenishment_qty
            if deficit_qty <= 0:
                continue

            # Find all potential donors within distance constraint having surplus of this drug
            candidate_donors: List[Tuple[FacilityLocation, int, float]] = []

            for fac_id, fac in facilities.items():
                if fac_id == target_pred.facility_id:
                    continue  # Cannot donate to self

                donor_key = (fac_id, target_pred.medicine_id)
                available_surplus = donor_available_pool.get(donor_key, 0)

                if available_surplus <= 10:  # Ignore trivial quantities
                    continue

                # Check cold chain compatibility if drug requires temperature control
                med_meta = inventory_lookup.get(donor_key)
                if med_meta and med_meta.requires_cold_chain and not fac.has_cold_chain:
                    continue

                dist_km = calculate_haversine_distance_km(
                    target_fac.latitude, target_fac.longitude,
                    fac.latitude, fac.longitude
                )

                if dist_km <= self.max_distance_km:
                    candidate_donors.append((fac, available_surplus, dist_km))

            if not candidate_donors:
                continue

            # Rank candidate donors:
            # Score = (Tier Donor Preference * 2.0) - (Distance_KM * 1.5) + (Surplus_Qty * 0.1)
            def donor_ranking_key(item: Tuple[FacilityLocation, int, float]):
                fac, surplus, dist = item
                tier_weight = self.tier_donor_preference.get(fac.tier, 10)
                score = (tier_weight * 2.5) - (dist * 1.8) + min(50.0, surplus * 0.05)
                return score

            candidate_donors.sort(key=donor_ranking_key, reverse=True)

            # Allocate from best available donor(s)
            for donor_fac, surplus, dist_km in candidate_donors:
                donor_key = (donor_fac.facility_id, target_pred.medicine_id)
                current_surplus = donor_available_pool.get(donor_key, 0)
                if current_surplus <= 0:
                    continue

                transfer_qty = min(deficit_qty, current_surplus)
                donor_stock_record = inventory_lookup[donor_key]

                transit_hours = round(dist_km / self.avg_speed_kmh, 1)
                dispatch_code = f"DISP-{datetime.utcnow().strftime('%y%m%d')}-{uuid.uuid4().hex[:6].upper()}"

                rationale = (
                    f"Surge Rebalance: {target_fac.name} faces critical stockout "
                    f"({target_pred.days_of_supply_remaining}d supply, urgency {target_pred.urgency_score}/100). "
                    f"{donor_fac.name} holds {current_surplus} units in excess of {self.min_donor_retention_days}d reserve. "
                    f"Proximity: {dist_km} km ({transit_hours} hrs road transit)."
                )

                order = DispatchOrder(
                    dispatch_code=dispatch_code,
                    source_facility_id=donor_fac.facility_id,
                    source_facility_name=donor_fac.name,
                    target_facility_id=target_fac.facility_id,
                    target_facility_name=target_fac.name,
                    medicine_id=target_pred.medicine_id,
                    generic_name=target_pred.generic_name,
                    batch_number=donor_stock_record.batch_number,
                    transfer_quantity=transfer_qty,
                    transit_distance_km=dist_km,
                    estimated_transit_hours=transit_hours,
                    algorithmic_urgency_score=target_pred.urgency_score,
                    rationale=rationale
                )

                dispatches.append(order)

                # Deduct allocated stock from memory pool
                donor_available_pool[donor_key] -= transfer_qty
                deficit_qty -= transfer_qty

                if deficit_qty <= 0:
                    break  # Deficit satisfied

        return dispatches
