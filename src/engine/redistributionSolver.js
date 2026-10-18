// Browser-executable Haversine & Predictive Stock Rebalance Solver

export function calculateHaversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371; // Earth radius in km
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLon = ((lon2 - lon1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  const roadFactor = 1.25; // Rural terrain road detour multiplier
  return Math.round(R * c * roadFactor * 10) / 10;
}

export function computeStockVulnerabilities(facilities, inventory, medicines) {
  const facilityMap = new Map(facilities.map(f => [f.facility_id, f]));
  const medMap = new Map(medicines.map(m => [m.medicine_id, m]));

  return inventory.map(item => {
    const fac = facilityMap.get(item.facility_id) || {};
    const med = medMap.get(item.medicine_id) || {};
    
    // Apply seasonal multiplier + local syndromic surge multiplier
    const isMonsoonDrug = ["med-art-60", "med-pcm-iv"].includes(item.medicine_id);
    const climateFactor = isMonsoonDrug ? 2.2 : 1.0;
    const localSurge = fac.active_surge ? (fac.surge_multiplier || 2.5) : 1.0;
    
    const effectiveBurnRate = Math.round(item.baseline_burn_rate * climateFactor * localSurge * 10) / 10;
    const netAvailable = Math.max(0, item.current_stock - (item.reserved_for_dispatch || 0));
    const daysRemaining = effectiveBurnRate > 0 ? Math.round((netAvailable / effectiveBurnRate) * 10) / 10 : 999;
    
    // Critical safety thresholds
    const leadTime = med.lead_time_days || 3;
    const minSafetyDays = med.min_safety_days || 15;
    
    let status = "NORMAL";
    let urgencyScore = 0;

    if (netAvailable <= 0) {
      status = "DEPLETED";
      urgencyScore = 100;
    } else if (daysRemaining <= 2.5) {
      status = "CRITICAL";
      urgencyScore = Math.min(98, Math.round(85 + (2.5 - daysRemaining) * 5));
    } else if (daysRemaining <= 6.0) {
      status = "WATCHLIST";
      urgencyScore = Math.min(75, Math.round(50 + (6.0 - daysRemaining) * 5));
    } else {
      status = "NORMAL";
      urgencyScore = Math.max(0, Math.round(30 - daysRemaining));
    }

    const targetStock = Math.ceil(effectiveBurnRate * 22);
    const deficitQty = Math.max(0, targetStock - netAvailable);

    return {
      ...item,
      facility_name: fac.name,
      facility_tier: fac.tier,
      latitude: fac.latitude,
      longitude: fac.longitude,
      medicine_name: med.name,
      unit: med.unit,
      category: med.category,
      effectiveBurnRate,
      netAvailable,
      daysRemaining,
      status,
      urgencyScore,
      deficitQty
    };
  });
}

export function solveDistrictMutualAid(facilities, stockList, medicines) {
  const facilityMap = new Map(facilities.map(f => [f.facility_id, f]));
  const medMap = new Map(medicines.map(m => [m.medicine_id, m]));

  // Find depleted/critical receivers
  const deficits = stockList.filter(s => (s.status === "CRITICAL" || s.status === "DEPLETED") && s.deficitQty > 0);
  deficits.sort((a, b) => b.urgencyScore - a.urgencyScore);

  const dispatches = [];
  // Track mutable pool for candidate donors
  const donorStockPool = new Map();
  stockList.forEach(s => {
    // A facility is a donor if it has > 18 days of supply after donation
    const donorSafeBuffer = Math.ceil(s.effectiveBurnRate * 18);
    const surplus = Math.max(0, s.netAvailable - donorSafeBuffer);
    donorStockPool.set(`${s.facility_id}_${s.medicine_id}`, surplus);
  });

  const tierWeight = {
    DISTRICT_HOSPITAL: 100,
    SDH: 80,
    CHC: 60,
    PHC: 20
  };

  for (const target of deficits) {
    let remainingNeed = target.deficitQty;
    const targetFac = facilityMap.get(target.facility_id);
    if (!targetFac) continue;

    // Identify candidate donors with surplus within 45 km radius
    const candidates = [];
    for (const donorItem of stockList) {
      if (donorItem.facility_id === target.facility_id) continue;
      if (donorItem.medicine_id !== target.medicine_id) continue;

      const poolKey = `${donorItem.facility_id}_${donorItem.medicine_id}`;
      const availableSurplus = donorStockPool.get(poolKey) || 0;
      if (availableSurplus < 10) continue;

      const distKm = calculateHaversineDistanceKm(
        targetFac.latitude, targetFac.longitude,
        donorItem.latitude, donorItem.longitude
      );

      if (distKm <= 45.0) {
        const tWeight = tierWeight[donorItem.facility_tier] || 10;
        const rankingScore = (tWeight * 2.0) - (distKm * 1.5) + (availableSurplus * 0.05);
        candidates.push({
          donorItem,
          distKm,
          availableSurplus,
          rankingScore
        });
      }
    }

    candidates.sort((a, b) => b.rankingScore - a.rankingScore);

    for (const cand of candidates) {
      if (remainingNeed <= 0) break;
      const poolKey = `${cand.donorItem.facility_id}_${cand.donorItem.medicine_id}`;
      const currentSurplus = donorStockPool.get(poolKey) || 0;
      if (currentSurplus <= 0) continue;

      const transferUnits = Math.min(remainingNeed, currentSurplus);
      const estHours = Math.round((cand.distKm / 35.0) * 10) / 10;
      const dispatchCode = `DISP-${Math.floor(100000 + Math.random() * 900000)}`;

      dispatches.push({
        dispatch_id: dispatchCode,
        dispatch_code: dispatchCode,
        source_facility_id: cand.donorItem.facility_id,
        source_name: cand.donorItem.facility_name,
        target_facility_id: target.facility_id,
        target_name: target.facility_name,
        medicine_id: target.medicine_id,
        medicine_name: target.medicine_name,
        unit: target.unit,
        batch_number: cand.donorItem.batch_number,
        transfer_quantity: transferUnits,
        distance_km: cand.distKm,
        est_hours: estHours,
        urgency_score: target.urgencyScore,
        rationale: `Rapid Rebalance: ${target.facility_name} critically depleted (${target.daysRemaining}d supply remaining). ${cand.donorItem.facility_name} has ${currentSurplus} surplus units available above mandatory 18d district reserve. Transit road route: ${cand.distKm} km (~${estHours} hrs).`,
        status: "PROPOSED_AUTOMATED"
      });

      donorStockPool.set(poolKey, currentSurplus - transferUnits);
      remainingNeed -= transferUnits;
    }
  }

  return dispatches;
}
