"""
Spatial Disease Outbreak & Epidemic Anomaly Detection Subsystem
==============================================================
Author: Principal Digital Health Architect & Senior Full-Stack Engineer
Purpose: Aggregates real-time symptom-categorized footfall logs across adjacent
         facilities within administrative blocks, evaluates 3-day rolling averages
         against 30-day historical baselines, and flags multi-clinic surges exceeding +50%.
"""

from __future__ import annotations
import math
from dataclasses import dataclass, field
from datetime import datetime, date, timedelta
from typing import List, Dict, Optional, Tuple


@dataclass
class FacilitySymptomMetric:
    facility_id: str
    facility_name: str
    subdistrict_block: str
    syndrome_cluster: str  # 'ACUTE_FEBRILE_ILLNESS', 'ACUTE_DIARRHEAL_DISEASE', 'RESPIRATORY_DISTRESS', 'SUSPECTED_DENGUE'
    cases_last_3_days: int
    cases_last_30_days: int

    @property
    def rolling_3d_avg(self) -> float:
        return round(self.cases_last_3_days / 3.0, 2)

    @property
    def baseline_30d_avg(self) -> float:
        return max(0.5, round(self.cases_last_30_days / 30.0, 2))

    @property
    def percentage_change(self) -> float:
        return round(((self.rolling_3d_avg - self.baseline_30d_avg) / self.baseline_30d_avg) * 100.0, 1)


@dataclass
class SpatialBlockOutbreakAlert:
    subdistrict_block: str
    syndrome_cluster: str
    affected_clinics_count: int
    affected_clinic_names: List[str]
    aggregate_3d_rolling_avg: float
    aggregate_30d_baseline_avg: float
    surge_percentage: float
    is_multi_clinic_surge: bool
    alert_severity: str  # 'EPIDEMIC_SURGE_CRITICAL', 'BLOCK_WATCH_ELEVATED', 'ROUTINE_BASELINE'
    recommended_interventions: List[str]
    detected_at: datetime = field(default_factory=datetime.utcnow)


class SpatialEpidemicAnomalyDetector:
    def __init__(self, surge_threshold_pct: float = 50.0, min_adjacent_clinics: int = 2):
        self.surge_threshold_pct = surge_threshold_pct
        self.min_adjacent_clinics = min_adjacent_clinics

    def analyze_block_anomalies(
        self,
        metrics: List[FacilitySymptomMetric]
    ) -> List[SpatialBlockOutbreakAlert]:
        """
        Groups symptom metrics by (subdistrict_block, syndrome_cluster), evaluates rolling averages,
        and triggers high-priority alerts when >= 2 adjacent clinics in a block exceed +50% surge.
        """
        grouped: Dict[Tuple[str, str], List[FacilitySymptomMetric]] = {}
        for m in metrics:
            key = (m.subdistrict_block, m.syndrome_cluster)
            grouped.setdefault(key, []).append(m)

        alerts: List[SpatialBlockOutbreakAlert] = []

        for (block, syndrome), clinic_list in grouped.items():
            # Clinics in this block that individually exceed surge threshold
            surging_clinics = [c for c in clinic_list if c.percentage_change >= self.surge_threshold_pct]
            
            total_3d = sum(c.rolling_3d_avg for c in clinic_list)
            total_30d = sum(c.baseline_30d_avg for c in clinic_list)
            block_surge_pct = round(((total_3d - total_30d) / total_30d) * 100.0, 1)

            is_outbreak = len(surging_clinics) >= self.min_adjacent_clinics and block_surge_pct >= self.surge_threshold_pct

            if is_outbreak:
                severity = "EPIDEMIC_SURGE_CRITICAL" if block_surge_pct >= 100.0 else "BLOCK_WATCH_ELEVATED"
                
                # Protocolized actionable interventions
                interventions = [
                    f"Authorize Municipal Vector-Control Fogging Team for {block} (Targeting 12 high-risk villages)",
                    f"Immediate Emergency Allocation of 500 units IV Fluids (Ringer's Lactate / NS) from District Strategic Reserve",
                    f"Pre-emptive Push of 350 Rapid Diagnostic Test (RDT) Antigen Kits to {', '.join([c.facility_name for c in surging_clinics])}",
                    f"Deploy Epidemic Rapid Response Team (RRT) MO to supervise triage"
                ]

                alerts.append(SpatialBlockOutbreakAlert(
                    subdistrict_block=block,
                    syndrome_cluster=syndrome,
                    affected_clinics_count=len(surging_clinics),
                    affected_clinic_names=[c.facility_name for c in surging_clinics],
                    aggregate_3d_rolling_avg=round(total_3d, 1),
                    aggregate_30d_baseline_avg=round(total_30d, 1),
                    surge_percentage=block_surge_pct,
                    is_multi_clinic_surge=True,
                    alert_severity=severity,
                    recommended_interventions=interventions
                ))

        alerts.sort(key=lambda a: a.surge_percentage, reverse=True)
        return alerts


# Test run demonstration
if __name__ == "__main__":
    detector = SpatialEpidemicAnomalyDetector(surge_threshold_pct=50.0, min_adjacent_clinics=2)

    sample_metrics = [
        # Kadana Block: Both PHC Meghraj and PHC Tintoi surging with Malaria / Dengue (>50%)
        FacilitySymptomMetric(
            facility_id="fac-phc-01",
            facility_name="PHC Meghraj",
            subdistrict_block="Kadana Block",
            syndrome_cluster="ACUTE_FEBRILE_ILLNESS",
            cases_last_3_days=114,  # ~38/day
            cases_last_30_days=270   # 9/day -> +322% surge!
        ),
        FacilitySymptomMetric(
            facility_id="fac-phc-02",
            facility_name="PHC Tintoi",
            subdistrict_block="Kadana Block",
            syndrome_cluster="ACUTE_FEBRILE_ILLNESS",
            cases_last_3_days=69,   # ~23/day
            cases_last_30_days=240   # 8/day -> +187% surge!
        ),
        # Balaram Block: Single clinic, normal seasonal baseline
        FacilitySymptomMetric(
            facility_id="fac-chc-01",
            facility_name="CHC Balaram",
            subdistrict_block="Balaram Block",
            syndrome_cluster="ACUTE_FEBRILE_ILLNESS",
            cases_last_3_days=24,   # 8/day
            cases_last_30_days=210   # 7/day -> +14% (normal)
        ),
        FacilitySymptomMetric(
            facility_id="fac-phc-04",
            facility_name="PHC Ratanpur",
            subdistrict_block="Balaram Block",
            syndrome_cluster="ACUTE_FEBRILE_ILLNESS",
            cases_last_3_days=15,   # 5/day
            cases_last_30_days=150   # 5/day -> 0%
        )
    ]

    outbreaks = detector.analyze_block_anomalies(sample_metrics)
    print(f"Detected {len(outbreaks)} Spatial Outbreak Alerts:")
    for o in outbreaks:
        print(f"\n🚨 [{o.alert_severity}] Block: {o.subdistrict_block} | Syndrome: {o.syndrome_cluster}")
        print(f"   Affected Clinics ({o.affected_clinics_count}): {', '.join(o.affected_clinic_names)}")
        print(f"   3-Day Rolling Avg: {o.aggregate_3d_rolling_avg}/day vs 30-Day Baseline: {o.aggregate_30d_baseline_avg}/day (+{o.surge_percentage}%)")
        print("   Actionable Interventions:")
        for idx, act in enumerate(o.recommended_interventions, 1):
            print(f"     {idx}. {act}")
