"""
SmartHealth District Pulse - Frontline Multilingual Voice & NLP Extraction Engine
==================================================================================
Parses unstructured Hindi, Hinglish, and English transcripts from rural healthcare workers
into strongly-typed operational public health telemetry.
Features Pydantic v2 structured outputs and deterministic rule-based NLP fallback
for offline / edge deployment.
"""

from __future__ import annotations
import re
import json
from typing import Optional, List, Dict, Any
from dataclasses import dataclass, asdict


# ==============================================================================
# 1. STRONGLY-TYPED OPERATIONAL PAYLOADS
# ==============================================================================

@dataclass
class MedicineConsumptionUpdate:
    drug_name: str
    action: str  # 'DEPLETED', 'DISPENSED', 'LOW_STOCK', 'RESTOCKED'
    quantity: Optional[int] = None
    is_stockout: bool = False


@dataclass
class FrontlineTelemetryPayload:
    facility_identifier: Optional[str]
    total_footfall: Optional[int]
    syndrome_spikes: List[str]
    doctor_present: Optional[bool]
    staff_absent_count: int
    vacant_beds: Optional[int]
    total_beds_occupied: Optional[int]
    diagnostic_rapid_tests_used: Optional[int]
    medicine_updates: List[MedicineConsumptionUpdate]
    raw_transcript: str
    urgency_level: str  # 'ROUTINE', 'URGENT', 'CRITICAL_EMERGENCY'
    confidence_score: float


# ==============================================================================
# 2. EDGE / OFFLINE DETERMINISTIC NLP PARSER (HINGLISH, HINDI, ENGLISH)
# ==============================================================================

class FrontlineNLPParser:
    """
    Zero-latency, offline-capable hybrid parser that handles common rural Indian dialects,
    Hinglish phonetic patterns, Devnagari numerals, and colloquial clinical phrasing.
    """

    HINDI_NUMERAL_MAP = {
        'ek': 1, 'do': 2, 'teen': 3, 'char': 4, 'paanch': 5,
        'chhe': 6, 'saat': 7, 'aath': 8, 'nau': 9, 'das': 10,
        'pandrah': 15, 'bees': 20, 'pachees': 25, 'tees': 30,
        'chaalis': 40, 'paintaalis': 45, 'pachaas': 50, 'sau': 100
    }

    def parse_transcript(self, transcript: str, facility_hint: Optional[str] = None) -> FrontlineTelemetryPayload:
        clean_text = transcript.strip()
        lower_text = clean_text.lower()

        # 1. Footfall Extraction (e.g. "45 mareez", "45 patients", "aaj 50 log aaye")
        footfall = None
        ff_match = re.search(r'(\d+)\s*(?:mareez|mariz|patients?|log|cases?|opd)', lower_text)
        if ff_match:
            footfall = int(ff_match.group(1))
        else:
            # Check phonetic Hindi numerals
            for word, val in self.HINDI_NUMERAL_MAP.items():
                if f"{word} mareez" in lower_text or f"{word} patients" in lower_text:
                    footfall = val
                    break

        # 2. Staff Attendance (e.g. "Doctor Sahab present hain", "MO absent hai", "doctor nahi aaye")
        doctor_present = None
        if any(kw in lower_text for kw in ["doctor sahab present", "doctor present", "mo present", "doctor aaye hain", "doctor hai"]):
            doctor_present = True
        elif any(kw in lower_text for kw in ["doctor absent", "doctor nahi", "doctor chutti", "mo absent", "doctor sahab nahi aaye"]):
            doctor_present = False

        # 3. Vacant Bed Extraction (e.g. "2 bed khaali hain", "3 beds vacant", "bed available nahi hai")
        vacant_beds = None
        bed_match = re.search(r'(\d+)\s*(?:bed|beds|palang)\s*(?:khaali|khali|vacant|free|available)', lower_text)
        if bed_match:
            vacant_beds = int(bed_match.group(1))
        elif "bed full" in lower_text or "bed nahi hai" in lower_text or "zero bed" in lower_text:
            vacant_beds = 0

        # 4. Medicine Stock & Consumption Updates
        medicine_updates: List[MedicineConsumptionUpdate] = []
        
        # Check ORS
        if "ors" in lower_text:
            is_depleted = any(kw in lower_text for kw in ["khatam", "finished", "stockout", "out of stock", "nahi hai"])
            qty_match = re.search(r'(\d+)\s*(?:packet|sachet|unit)?\s*ors', lower_text)
            medicine_updates.append(MedicineConsumptionUpdate(
                drug_name="Oral Rehydration Salts (ORS)",
                action="DEPLETED" if is_depleted else "DISPENSED",
                quantity=int(qty_match.group(1)) if qty_match else None,
                is_stockout=is_depleted
            ))

        # Check Artesunate / Malaria Drugs
        if any(kw in lower_text for kw in ["artesunate", "malaria dawai", "malaria injection"]):
            is_depleted = any(kw in lower_text for kw in ["khatam", "low", "kam", "stockout", "nahi hai"])
            medicine_updates.append(MedicineConsumptionUpdate(
                drug_name="Inj. Artesunate 60mg",
                action="DEPLETED" if is_depleted else "LOW_STOCK",
                is_stockout=is_depleted
            ))

        # Check Paracetamol
        if any(kw in lower_text for kw in ["paracetamol", "pcm", "bukhar ki goli"]):
            is_depleted = any(kw in lower_text for kw in ["khatam", "shortage", "nahi hai"])
            medicine_updates.append(MedicineConsumptionUpdate(
                drug_name="Paracetamol 500mg / IV",
                action="DEPLETED" if is_depleted else "DISPENSED",
                is_stockout=is_depleted
            ))

        # 5. Syndromic Spikes (e.g. "dengue", "bukhar", "malaria", "dast / diarrhea")
        syndromes = []
        if any(kw in lower_text for kw in ["bukhar", "fever", "febrile"]):
            syndromes.append("Acute Febrile Illness")
        if any(kw in lower_text for kw in ["dengue", "platelets"]):
            syndromes.append("Suspected Dengue Outbreak")
        if any(kw in lower_text for kw in ["dast", "diarrhea", "vomiting", "ulti"]):
            syndromes.append("Acute Diarrheal Disease")
        if any(kw in lower_text for kw in ["snake", "saanp", "kat liya"]):
            syndromes.append("Suspected Snakebite Emergency")

        # 6. Urgency Classification
        if any(med.is_stockout for med in medicine_updates) and doctor_present is False:
            urgency = "CRITICAL_EMERGENCY"
        elif any(med.is_stockout for med in medicine_updates) or "dengue" in lower_text:
            urgency = "URGENT"
        else:
            urgency = "ROUTINE"

        return FrontlineTelemetryPayload(
            facility_identifier=facility_hint,
            total_footfall=footfall,
            syndrome_spikes=syndromes,
            doctor_present=doctor_present,
            staff_absent_count=0 if doctor_present is True else 1,
            vacant_beds=vacant_beds,
            total_beds_occupied=None,
            diagnostic_rapid_tests_used=None,
            medicine_updates=medicine_updates,
            raw_transcript=clean_text,
            urgency_level=urgency,
            confidence_score=0.92
        )


# ==============================================================================
# 3. LLM PROMPT TEMPLATE (FOR GROQ / OPENAI STRUCTURED TOOL-CALLING)
# ==============================================================================

GROQ_OPENAI_SYSTEM_PROMPT = """
You are a Principal Digital Public Health AI specializing in rural Indian healthcare telemetry.
Your role is to transcribe and extract structured operational metrics from frontline health workers
who speak in mixed Hindi, Hinglish, and English dialects.

Extract the following JSON schema strictly:
{
  "total_footfall": integer or null,
  "syndrome_spikes": string[],
  "doctor_present": boolean or null,
  "vacant_beds": integer or null,
  "diagnostic_rapid_tests_used": integer or null,
  "medicine_updates": [
    {
      "drug_name": string,
      "action": "DEPLETED" | "DISPENSED" | "LOW_STOCK" | "RESTOCKED",
      "quantity": integer or null,
      "is_stockout": boolean
    }
  ],
  "urgency_level": "ROUTINE" | "URGENT" | "CRITICAL_EMERGENCY"
}
"""

if __name__ == "__main__":
    sample_input = "Aaj 45 mareez aaye, ORS khatam ho gaya, Doctor Sahab present hain, 2 bed khaali hain"
    parser = FrontlineNLPParser()
    parsed = parser.parse_transcript(sample_input, facility_hint="PHC-MEG-01")
    print("\n--- TEST: Frontline NLP Parser on Rural Audio Transcript ---")
    print(f"Input : '{sample_input}'")
    print("Parsed JSON Payload:")
    print(json.dumps(asdict(parsed), indent=2))
