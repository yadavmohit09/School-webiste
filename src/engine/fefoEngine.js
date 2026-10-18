// FEFO (First-Expired, First-Out) Medicine Wastage Prevention Engine
// Evaluates batch-level expiry risk and pre-emptively routes threatened supplies
// to neighboring facilities within 30 km experiencing sustained high consumption.

import { calculateHaversineDistanceKm } from './redistributionSolver.js';

/**
 * Evaluates individual batch inventory item for FEFO expiry risk
 * Equation: AtRiskQuantity = CurrentStock - [(ExpiryDate - CurrentDate) * AvgDailyBurnRate]
 */
export function evaluateFefoBatchRisk(item, currentDate = new Date('2026-10-18')) {
  const expiryDate = new Date(item.expiry);
  const diffTime = expiryDate.getTime() - currentDate.getTime();
  const daysUntilExpiry = Math.max(0, Math.ceil(diffTime / (1000 * 60 * 60 * 24)));

  const netAvailable = Math.max(0, (item.current_stock || 0) - (item.reserved_for_dispatch || 0));
  const dailyBurnRate = item.effectiveBurnRate || item.baseline_burn_rate || 1.0;
  
  // Projected units consumed locally prior to expiration
  const projectedLocalAbsorption = Math.round(daysUntilExpiry * dailyBurnRate * 10) / 10;
  
  let atRiskQuantity = 0;
  let fefoRiskTier = 'OPTIMAL';

  if (daysUntilExpiry <= 0) {
    atRiskQuantity = netAvailable;
    fefoRiskTier = 'EXPIRED';
  } else {
    const rawAtRisk = netAvailable - projectedLocalAbsorption;
    atRiskQuantity = Math.max(0, Math.ceil(rawAtRisk));
    if (atRiskQuantity > 0) {
      fefoRiskTier = 'AT_RISK_WASTAGE';
    } else if (daysUntilExpiry <= 90) {
      fefoRiskTier = 'MONITORED_NEAR_EXPIRY';
    } else {
      fefoRiskTier = 'OPTIMAL';
    }
  }

  const estimatedUnitCost = item.unit_cost_inr || (item.medicine_id?.includes('art') ? 120 : item.medicine_id?.includes('asv') ? 450 : 45);
  const financialLossRiskInr = Math.round(atRiskQuantity * estimatedUnitCost);

  return {
    ...item,
    daysUntilExpiry,
    projectedLocalAbsorption,
    atRiskQuantity,
    fefoRiskTier,
    financialLossRiskInr,
    estimatedUnitCost
  };
}

/**
 * Synthesizes automated FEFO rebalancing dispatches
 * Matches at-risk batches with high-burn facilities within a 30 km radius
 */
export function solveFefoRebalancing(facilities, inventory, medicines, currentDate = new Date('2026-10-18')) {
  const facilityMap = new Map(facilities.map(f => [f.facility_id, f]));
  const medMap = new Map(medicines.map(m => [m.medicine_id, m]));

  // First enrich all items with facility & medicine metadata
  const evaluatedBatches = inventory.map(item => {
    const fac = facilityMap.get(item.facility_id) || {};
    const med = medMap.get(item.medicine_id) || {};
    
    // Apply surge multiplier to burn rate if facility is active
    const localSurge = fac.active_surge ? (fac.surge_multiplier || 2.5) : 1.0;
    const effectiveBurnRate = Math.round(item.baseline_burn_rate * localSurge * 10) / 10;

    const enriched = {
      ...item,
      facility_name: fac.name,
      facility_tier: fac.tier,
      latitude: fac.latitude,
      longitude: fac.longitude,
      medicine_name: med.name,
      unit: med.unit,
      category: med.category,
      effectiveBurnRate,
      unit_cost_inr: med.medicine_id === 'med-art-60' ? 120 : med.medicine_id === 'med-asv-lyo' ? 450 : 55
    };

    return evaluateFefoBatchRisk(enriched, currentDate);
  });

  // Filter batches at risk of wastage
  const atRiskBatches = evaluatedBatches.filter(b => b.fefoRiskTier === 'AT_RISK_WASTAGE' && b.atRiskQuantity > 0);
  atRiskBatches.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

  const fefoDispatches = [];

  for (const sourceBatch of atRiskBatches) {
    let remainingAtRisk = sourceBatch.atRiskQuantity;

    // Find recipient facilities within 30 km radius with sustained high consumption of the same drug
    const candidates = [];
    for (const targetBatch of evaluatedBatches) {
      if (targetBatch.facility_id === sourceBatch.facility_id) continue;
      if (targetBatch.medicine_id !== sourceBatch.medicine_id) continue;

      const distKm = calculateHaversineDistanceKm(
        sourceBatch.latitude, sourceBatch.longitude,
        targetBatch.latitude, targetBatch.longitude
      );

      // Must be within 30-kilometer radius constraint
      if (distKm <= 30.0 && targetBatch.effectiveBurnRate > 0) {
        // How many units could target absorb before expiry?
        const targetAbsorptionCapacity = Math.floor(sourceBatch.daysUntilExpiry * targetBatch.effectiveBurnRate);
        const score = (targetBatch.effectiveBurnRate * 3.0) - (distKm * 0.4);
        candidates.push({
          targetBatch,
          distKm,
          targetAbsorptionCapacity,
          score
        });
      }
    }

    candidates.sort((a, b) => b.score - a.score);

    for (const cand of candidates) {
      if (remainingAtRisk <= 0) break;

      const transferUnits = Math.min(remainingAtRisk, Math.max(10, cand.targetAbsorptionCapacity));
      if (transferUnits <= 0) continue;

      const estHours = Math.round((cand.distKm / 35.0) * 10) / 10;
      const dispatchCode = `FEFO-${Math.floor(100000 + Math.random() * 900000)}`;
      const financialSalvageInr = Math.round(transferUnits * sourceBatch.unit_cost_inr);

      fefoDispatches.push({
        dispatch_id: dispatchCode,
        dispatch_code: dispatchCode,
        dispatch_type: 'FEFO_WASTAGE_PREVENTION',
        source_facility_id: sourceBatch.facility_id,
        source_name: sourceBatch.facility_name,
        target_facility_id: cand.targetBatch.facility_id,
        target_name: cand.targetBatch.facility_name,
        medicine_id: sourceBatch.medicine_id,
        medicine_name: sourceBatch.medicine_name,
        unit: sourceBatch.unit,
        batch_number: sourceBatch.batch_number,
        transfer_quantity: transferUnits,
        distance_km: cand.distKm,
        est_hours: estHours,
        days_until_expiry: sourceBatch.daysUntilExpiry,
        expiry_date: sourceBatch.expiry,
        financial_salvage_inr: financialSalvageInr,
        urgency_score: 88,
        rationale: `FEFO Pre-emptive Reroute: Batch ${sourceBatch.batch_number} (${sourceBatch.medicine_name}) expires in ${sourceBatch.daysUntilExpiry} days. Local consumption of ${sourceBatch.effectiveBurnRate}/day would cause ${sourceBatch.atRiskQuantity} units to expire. Transferring ${transferUnits} ${sourceBatch.unit} to ${cand.targetBatch.facility_name} (${cand.distKm} km, burn rate: ${cand.targetBatch.effectiveBurnRate}/day) absorbs inventory and prevents ₹${financialSalvageInr.toLocaleString('en-IN')} in expiration loss.`,
        status: 'PROPOSED_FEFO'
      });

      remainingAtRisk -= transferUnits;
    }
  }

  return {
    evaluatedBatches,
    atRiskBatches,
    fefoDispatches
  };
}
