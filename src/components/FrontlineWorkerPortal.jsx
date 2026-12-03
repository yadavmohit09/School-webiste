import React, { useState, useEffect } from 'react';
import { 
  Mic, MicOff, Check, AlertCircle, Pill, BedDouble, 
  UserCheck, Send, Sparkles, Phone, Compass, Volume2, Plus, Minus,
  Wifi, WifiOff, RefreshCw, Database, CheckCircle2, Truck, Activity, X
} from 'lucide-react';
import { useSpeechRecognition } from '../hooks/useSpeechRecognition';
import { queueOfflineMutation } from '../utils/offlineDb';
import AiSymptomChecker from './AiSymptomChecker';
import AmbulanceFleetTracker from './AmbulanceFleetTracker';

export const FRONTLINE_FACILITIES = [
  { id: "fac-phc-01", name: "PHC Meghraj (Dengue Epicenter)" },
  { id: "fac-phc-02", name: "PHC Tintoi" },
  { id: "fac-phc-03", name: "PHC Khedbrahma" },
  { id: "fac-chc-02", name: "CHC Kadana (Surplus Hub)" }
];

export default function FrontlineWorkerPortal({ 
  stockList, 
  onDispenseDrug, 
  onAddSymptomLog, 
  facilities,
  offlineSyncState
}) {
  const [activeFacilityId, setActiveFacilityId] = useState("fac-phc-01");
  const [patientFootfallInput, setPatientFootfallInput] = useState(45);
  const [doctorPresentState, setDoctorPresentState] = useState(true);
  const [vacantBedsInput, setVacantBedsInput] = useState(2);
  const [selectedSyndrome, setSelectedSyndrome] = useState('Acute Diarrhea & Dehydration');
  const [detectedStockout, setDetectedStockout] = useState('Oral Rehydration Salts (ORS)');
  const [confirmationNotice, setConfirmationNotice] = useState('');
  const [showAiTriageModal, setShowAiTriageModal] = useState(false);
  const [showAmbulanceTrackerModal, setShowAmbulanceTrackerModal] = useState(false);

  // Speech Recognition Hook with Hindi (hi-IN)
  const [speechLanguage, setSpeechLanguage] = useState('hi-IN');
  const { 
    isListening, 
    transcript, 
    setTranscript, 
    isSupported, 
    startListening, 
    stopListening,
    errorMsg
  } = useSpeechRecognition({
    language: speechLanguage,
    onTranscriptFinalized: (finalText) => parseAndPopulateFields(finalText)
  });

  // Automatically parse unstructured speech into structured form fields
  const parseAndPopulateFields = (text) => {
    const tLower = text.toLowerCase();

    // 1. Footfall
    const matchFf = tLower.match(/(\d+)\s*(?:mareez|mariz|patients?|log|opd)/);
    if (matchFf) {
      setPatientFootfallInput(parseInt(matchFf[1], 10));
    }

    // 2. Doctor Presence
    if (tLower.includes('doctor sahab present') || tLower.includes('doctor present') || tLower.includes('doctor hai')) {
      setDoctorPresentState(true);
    } else if (tLower.includes('doctor absent') || tLower.includes('chutti') || tLower.includes('nahi aaye')) {
      setDoctorPresentState(false);
    }

    // 3. Vacant Beds
    const matchBed = tLower.match(/(\d+)\s*(?:bed|beds|palang)\s*(?:khaali|khali|vacant|free)/);
    if (matchBed) {
      setVacantBedsInput(parseInt(matchBed[1], 10));
    } else if (tLower.includes('bed full') || tLower.includes('bed nahi')) {
      setVacantBedsInput(0);
    }

    // 4. Stockouts
    if (tLower.includes('ors khatam') || tLower.includes('ors finished') || tLower.includes('ors nahi')) {
      setDetectedStockout('Oral Rehydration Salts (ORS)');
    } else if (tLower.includes('paracetamol khatam') || tLower.includes('paracetamol low')) {
      setDetectedStockout('Paracetamol IV Infusion');
    } else if (tLower.includes('artesunate')) {
      setDetectedStockout('Inj. Artesunate 60mg');
    }

    // 5. Syndromic Tag
    if (tLower.includes('dengue') || tLower.includes('platelet')) {
      setSelectedSyndrome('Suspected Dengue Viral Surge');
    } else if (tLower.includes('fever') || tLower.includes('bukhar')) {
      setSelectedSyndrome('Acute Febrile Illness (Malaria/Viral)');
    } else if (tLower.includes('dast') || tLower.includes('diarrhea') || tLower.includes('vomiting')) {
      setSelectedSyndrome('Acute Watery Diarrhea with Dehydration');
    }
  };

  const currentFacility = facilities.find(f => f.facility_id === activeFacilityId) || facilities[4];
  const facilityStock = stockList.filter(s => s.facility_id === activeFacilityId);

  // Quick Verbal Presets for Demonstration
  const voicePresets = [
    {
      label: "Benchmark: 'Aaj 45 mareez aaye, ORS khatam...'",
      text: "Aaj 45 mareez aaye, ORS khatam ho gaya, Doctor Sahab present hain, 2 bed khaali hain",
      ff: 45, mo: true, bed: 2, med: "Oral Rehydration Salts (ORS)", syn: "Acute Diarrhea & Dehydration"
    },
    {
      label: "Dengue Outbreak: '68 dengue mareez, paracetamol low...'",
      text: "68 dengue suspected mareez aaye hain, paracetamol injection bilkul low ho gaya hai, zero bed khaali hain",
      ff: 68, mo: true, bed: 0, med: "Paracetamol IV Infusion", syn: "Suspected Dengue Viral Surge"
    },
    {
      label: "Doctor Absence: 'MO chutti par hain, 35 mareez...'",
      text: "Doctor Sahab chutti par hain bina bataye, 35 mareez queue mein hain, 3 bed khaali hain",
      ff: 35, mo: false, bed: 3, med: "None (Adequate)", syn: "Routine OPD Backlog"
    }
  ];

  const handleSimulatePreset = (preset) => {
    setTranscript(preset.text);
    setPatientFootfallInput(preset.ff);
    setDoctorPresentState(preset.mo);
    setVacantBedsInput(preset.bed);
    setDetectedStockout(preset.med);
    setSelectedSyndrome(preset.syn);
  };

  // Single-Tap Confirmation Action with Offline Queue Support
  const handleSingleTapConfirm = async (e) => {
    e.preventDefault();

    const telemetryPayload = {
      facility_id: activeFacilityId,
      facility_name: currentFacility.name,
      footfall: patientFootfallInput,
      doctor_present: doctorPresentState,
      vacant_beds: vacantBedsInput,
      stockout: detectedStockout,
      syndrome: selectedSyndrome,
      raw_transcript: transcript,
      recorded_at: new Date().toISOString()
    };

    if (offlineSyncState && !offlineSyncState.isOnline) {
      // Offline mode: Queue to IndexedDB Outbox
      await queueOfflineMutation('TELEMETRY_LOG', telemetryPayload);
      if (offlineSyncState.refreshPendingCount) {
        offlineSyncState.refreshPendingCount();
      }
      setConfirmationNotice(
        `📡 OFFLINE: Stored in local IndexedDB outbox. Background Sync will reconcile upon network reconnect.`
      );
    } else {
      // Online mode: Commit immediately to district grid
      onAddSymptomLog({
        id: `sym-${Date.now()}`,
        facility: currentFacility.name,
        time: "Just now",
        syndrome: selectedSyndrome,
        patient: `Batch Intake (${patientFootfallInput} patients)`,
        severity: detectedStockout.includes('ORS') || detectedStockout.includes('Artesunate') ? 'CRITICAL' : 'URGENT',
        transcript: transcript || 'Vernacular Speech Form Intake',
        suggested_rx: `Extracted: Footfall=${patientFootfallInput}, Doctor=${doctorPresentState ? 'Present' : 'ABSENT'}, Beds=${vacantBedsInput} free, Stockout=${detectedStockout}`
      });

      setConfirmationNotice("✓ Confirmed & Broadcasted live to District Health Officer Command Grid!");
    }

    setTimeout(() => setConfirmationNotice(''), 5000);
  };

  const handleDispense = async (inventoryId, drugName) => {
    if (offlineSyncState && !offlineSyncState.isOnline) {
      await queueOfflineMutation('DISPENSE_DRUG', { inventoryId, drugName });
      if (offlineSyncState.refreshPendingCount) {
        offlineSyncState.refreshPendingCount();
      }
      setConfirmationNotice(`📡 OFFLINE: Dispensed 1 unit of ${drugName} logged in IndexedDB queue.`);
    } else {
      onDispenseDrug(inventoryId);
      setConfirmationNotice(`✓ Dispensed 1 unit of ${drugName}. Net stock decremented in district registry.`);
    }
    setTimeout(() => setConfirmationNotice(''), 3500);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '22px' }}>
      
      {/* 1. FACILITY BANNER & OFFLINE PWA RECONCILIATION BAR (Requirement 1) */}
      <div className="glass-panel" style={{ padding: '16px 20px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
          <div style={{ background: '#dcfce7', padding: '10px', borderRadius: '10px' }}>
            <Compass size={22} color="#15803d" />
          </div>
          <div>
            <div style={{ fontSize: '11px', color: 'var(--text-faint)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              FRONTLINE CLINIC KIOSK TERMINAL
            </div>
            <select 
              value={activeFacilityId} 
              onChange={(e) => setActiveFacilityId(e.target.value)}
              style={{
                background: '#fcfaf6',
                color: '#1c1917',
                border: '1px solid #d6ccbd',
                borderRadius: '6px',
                padding: '6px 10px',
                fontSize: '14px',
                fontWeight: 700,
                marginTop: '4px',
                cursor: 'pointer'
              }}
            >
              {FRONTLINE_FACILITIES.map(f => (
                <option key={f.id} value={f.id}>{f.name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* Offline / Online Network Sync Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          {offlineSyncState && (
            <div style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '20px',
              fontSize: '12px',
              fontWeight: 700,
              background: offlineSyncState.isOnline ? '#dcfce7' : '#fee2e2',
              color: offlineSyncState.isOnline ? '#15803d' : '#b91c1c',
              border: offlineSyncState.isOnline ? '1px solid #86efac' : '1px solid #fca5a5'
            }}>
              {offlineSyncState.isOnline ? <Wifi size={14} /> : <WifiOff size={14} />}
              {offlineSyncState.isOnline ? "Online (PWA Auto-Sync)" : "Network Outage (Offline Mode)"}
              {offlineSyncState.pendingCount > 0 && (
                <span style={{ background: '#b91c1c', color: 'white', padding: '1px 6px', borderRadius: '10px', fontSize: '10px' }}>
                  {offlineSyncState.pendingCount} Queued
                </span>
              )}
            </div>
          )}

          {/* Simulate Network Outage Toggle for Hackathon Demonstration */}
          {offlineSyncState && (
            <button
              onClick={offlineSyncState.toggleSimulateOffline}
              className="btn-subtle"
              style={{
                fontSize: '11px',
                padding: '6px 10px',
                background: offlineSyncState.isSimulatedOffline ? '#fee2e2' : '#f5ede1',
                borderColor: offlineSyncState.isSimulatedOffline ? '#fca5a5' : '#d6ccbd',
                color: offlineSyncState.isSimulatedOffline ? '#b91c1c' : '#57534e'
              }}
              title="Toggle to test offline IndexedDB mutations and background sync"
            >
              <Database size={13} /> {offlineSyncState.isSimulatedOffline ? "Restore Network" : "Simulate Outage"}
            </button>
          )}

          {offlineSyncState && offlineSyncState.pendingCount > 0 && offlineSyncState.isOnline && (
            <button
              onClick={offlineSyncState.syncNow}
              className="btn-primary"
              style={{ fontSize: '11px', padding: '6px 12px' }}
            >
              <RefreshCw size={12} /> Sync Outbox ({offlineSyncState.pendingCount})
            </button>
          )}

          {/* Quick AI Triage & Ambulance Referral Triggers */}
          <button
            onClick={() => setShowAiTriageModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1.5px solid #ea580c',
              background: '#fff7ed',
              color: '#9a3412',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            <Sparkles size={13} color="#ea580c" />
            <span>AI Clinical Triage</span>
          </button>

          <button
            onClick={() => setShowAmbulanceTrackerModal(true)}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              padding: '6px 12px',
              borderRadius: '8px',
              border: '1.5px solid #dc2626',
              background: '#fef2f2',
              color: '#991b1b',
              fontSize: '11px',
              fontWeight: 800,
              cursor: 'pointer'
            }}
          >
            <Truck size={13} color="#dc2626" />
            <span>108 Ambulance Referral</span>
          </button>
        </div>
      </div>

      {confirmationNotice && (
        <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '12px 18px', borderRadius: '8px', fontSize: '13px', fontWeight: 700, boxShadow: '0 2px 8px rgba(21, 128, 61, 0.15)' }}>
          {confirmationNotice}
        </div>
      )}

      {/* 2. ZERO-FRICTION VOICE LOGGING INTERFACE & PRE-POPULATED FORM (Requirement 2) */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
        
        {/* Left: Accessible Speech-to-JSON Module with Web Speech API */}
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ background: '#ffedd5', padding: '6px', borderRadius: '8px' }}>
                <Sparkles size={18} color="#ea580c" />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#1c1917' }}>Zero-Friction Voice Logging Kiosk</h3>
            </div>
            <span style={{ fontSize: '11px', color: '#ea580c', background: '#ffedd5', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, border: '1px solid #fed7aa' }}>
              Web Speech API
            </span>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Speak frontline updates in Hindi or English. The NLP engine transcribes speech and automatically pre-populates all form fields.
          </p>

          {/* Quick Speech Test Presets */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
            <span style={{ fontSize: '11px', color: 'var(--text-faint)', fontWeight: 700 }}>QUICK SPEECH SAMPLES:</span>
            {voicePresets.map((vp, idx) => (
              <button 
                key={idx}
                type="button"
                className="btn-subtle"
                onClick={() => handleSimulatePreset(vp)}
                style={{ fontSize: '12px', padding: '6px 10px', textAlign: 'left', justifyContent: 'flex-start' }}
              >
                🎙️ {vp.label}
              </button>
            ))}
          </div>

          {/* Big Accessible Microphone Button */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', margin: '8px 0' }}>
            <button
              type="button"
              onClick={isListening ? stopListening : startListening}
              style={{
                width: '74px',
                height: '74px',
                borderRadius: '50%',
                background: isListening ? '#dc2626' : 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
                border: '4px solid #fbf9f4',
                color: 'white',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                cursor: 'pointer',
                boxShadow: isListening ? '0 0 25px rgba(220, 38, 38, 0.5)' : '0 4px 14px rgba(234, 88, 12, 0.35)',
                transition: 'all 0.2s ease'
              }}
              title={isListening ? "Stop Listening" : "Tap to speak in Hindi/English"}
            >
              {isListening ? <MicOff size={32} /> : <Mic size={32} />}
            </button>
            <span style={{ fontSize: '12px', color: isListening ? '#b91c1c' : '#78716c', marginTop: '8px', fontWeight: 700 }}>
              {isListening ? "Listening live to clinical speech (Web Speech API)..." : "Tap mic to speak daily clinic log"}
            </span>
          </div>

          {errorMsg && (
            <div style={{ fontSize: '11px', color: '#b45309', background: '#fef3c7', padding: '6px 10px', borderRadius: '6px' }}>
              {errorMsg}
            </div>
          )}

          {/* Raw Transcript Area */}
          <div>
            <label style={{ fontSize: '11px', color: 'var(--text-faint)', fontWeight: 700, display: 'block', marginBottom: '4px' }}>
              LIVE SPOKEN TRANSCRIPTION
            </label>
            <textarea 
              value={transcript}
              onChange={(e) => {
                setTranscript(e.target.value);
                parseAndPopulateFields(e.target.value);
              }}
              rows={2}
              placeholder="Spoken words transcribe here..."
              style={{
                width: '100%',
                background: '#fcfaf6',
                border: '1px solid #d6ccbd',
                borderRadius: '8px',
                padding: '10px',
                color: '#1c1917',
                fontSize: '13px',
                fontFamily: 'inherit'
              }}
            />
          </div>

          {/* Pre-Populated Form with 1-Tap Confirmation */}
          <form onSubmit={handleSingleTapConfirm} style={{ display: 'flex', flexDirection: 'column', gap: '14px', background: '#fffaf5', padding: '16px', borderRadius: '10px', border: '1px solid #fed7aa' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span style={{ fontSize: '12px', color: '#c2410c', fontWeight: 800 }}>
                ⚡ PRE-POPULATED OPERATIONAL METRICS:
              </span>
              <span style={{ fontSize: '11px', color: '#15803d', background: '#dcfce7', padding: '2px 8px', borderRadius: '4px', fontWeight: 700 }}>
                Auto-Extracted
              </span>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {/* Footfall Field */}
              <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e7ded0' }}>
                <label style={{ fontSize: '10px', color: 'var(--text-faint)', fontWeight: 700, display: 'block' }}>FOOTFALL</label>
                <input 
                  type="number"
                  value={patientFootfallInput}
                  onChange={(e) => setPatientFootfallInput(parseInt(e.target.value, 10) || 0)}
                  style={{ width: '100%', border: 'none', background: 'transparent', fontSize: '16px', fontWeight: 800, color: '#1c1917', outline: 'none' }}
                />
              </div>

              {/* Doctor Duty Field */}
              <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e7ded0' }}>
                <label style={{ fontSize: '10px', color: 'var(--text-faint)', fontWeight: 700, display: 'block' }}>DOCTOR ON DUTY</label>
                <select
                  value={doctorPresentState ? 'PRESENT' : 'ABSENT'}
                  onChange={(e) => setDoctorPresentState(e.target.value === 'PRESENT')}
                  style={{ width: '100%', border: 'none', background: 'transparent', fontSize: '12px', fontWeight: 800, color: doctorPresentState ? '#15803d' : '#b91c1c', outline: 'none', marginTop: '2px' }}
                >
                  <option value="PRESENT">✓ PRESENT</option>
                  <option value="ABSENT">✕ ABSENT</option>
                </select>
              </div>

              {/* Vacant Beds Field */}
              <div style={{ background: '#ffffff', padding: '8px 10px', borderRadius: '8px', border: '1px solid #e7ded0' }}>
                <label style={{ fontSize: '10px', color: 'var(--text-faint)', fontWeight: 700, display: 'block' }}>VACANT BEDS</label>
                <input 
                  type="number"
                  value={vacantBedsInput}
                  onChange={(e) => setVacantBedsInput(parseInt(e.target.value, 10) || 0)}
                  style={{ width: '100%', border: 'none', background: 'transparent', fontSize: '16px', fontWeight: 800, color: '#ea580c', outline: 'none' }}
                />
              </div>
            </div>

            {/* Extracted Stockout Alert */}
            <div style={{ background: '#fee2e2', border: '1px solid #fca5a5', padding: '8px 12px', borderRadius: '6px', fontSize: '11px', color: '#991b1b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span><strong>Stock-out Flag:</strong> {detectedStockout}</span>
              <span style={{ fontSize: '10px', background: '#dc2626', color: 'white', padding: '2px 6px', borderRadius: '4px', fontWeight: 700 }}>
                ALERT
              </span>
            </div>

            {/* Single Confirmation Tap */}
            <button 
              type="submit" 
              className="btn-primary" 
              style={{ justifyContent: 'center', padding: '10px', fontSize: '14px', fontWeight: 800 }}
            >
              <CheckCircle2 size={16} /> 1-Tap Confirm Daily Telemetry
            </button>
          </form>
        </div>

        {/* Right: Rapid 1-Tap Medicine Dispensing & Stock Decrement */}
        <div className="glass-panel" style={{ padding: '22px', display: 'flex', flexDirection: 'column', gap: '16px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{ background: '#dcfce7', padding: '6px', borderRadius: '8px' }}>
                <Pill size={18} color="#15803d" />
              </div>
              <h3 style={{ fontSize: '16px', fontWeight: 700, color: '#1c1917' }}>Rapid 1-Tap Medicine Dispenser</h3>
            </div>
            <span style={{ fontSize: '11px', color: '#15803d', background: '#dcfce7', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, border: '1px solid #86efac' }}>
              Pharmacist Desk
            </span>
          </div>

          <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            One-touch medicine dispensing immediately recalculates facility burn-rate and syncs district stock levels (works completely offline).
          </p>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            {facilityStock.length === 0 ? (
              <div style={{ padding: '20px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '13px' }}>
                No active drugs loaded for this facility.
              </div>
            ) : (
              facilityStock.map((med) => {
                const isCrit = med.status === 'CRITICAL' || med.status === 'DEPLETED';
                return (
                  <div 
                    key={med.inventory_id}
                    style={{
                      background: '#ffffff',
                      border: isCrit ? '1px solid #fca5a5' : '1px solid #e7ded0',
                      borderRadius: '10px',
                      padding: '14px 16px',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '12px',
                      boxShadow: '0 2px 6px rgba(50, 35, 15, 0.03)'
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '14px', color: '#1c1917' }}>
                        {med.medicine_name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginTop: '4px' }}>
                        <span className="mono" style={{ fontSize: '12px', color: isCrit ? '#b91c1c' : '#15803d', fontWeight: 800 }}>
                          Stock: {med.netAvailable} {med.unit}
                        </span>
                        <span style={{ fontSize: '11px', color: 'var(--text-faint)' }}>
                          • {med.daysRemaining} Days left
                        </span>
                        {isCrit && (
                          <span style={{ fontSize: '10px', color: '#b91c1c', background: '#fee2e2', padding: '1px 6px', borderRadius: '4px', fontWeight: 700, border: '1px solid #fca5a5' }}>
                            DEPLETED
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      className="btn-primary"
                      onClick={() => handleDispense(med.inventory_id, med.medicine_name)}
                      disabled={med.netAvailable <= 0}
                      style={{
                        padding: '8px 14px',
                        fontSize: '12px',
                        opacity: med.netAvailable <= 0 ? 0.4 : 1
                      }}
                    >
                      <Minus size={13} /> Dispense 1 Dose
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </div>

      </div>

      {/* 3. EMERGENCY REFERRAL & REAL-TIME BED AVAILABILITY FINDER */}
      <div className="glass-panel" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: '#e0f2fe', padding: '6px', borderRadius: '8px' }}>
              <BedDouble size={18} color="#0369a1" />
            </div>
            <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#1c1917' }}>
              District Emergency Bed & Oxygen Referral Availability
            </h4>
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Real-time inter-facility capacity
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '14px' }}>
          {facilities.slice(0, 4).map((f) => (
            <div 
              key={f.facility_id}
              style={{
                background: '#ffffff',
                border: '1px solid #e7ded0',
                borderRadius: '10px',
                padding: '14px 16px',
                boxShadow: '0 2px 6px rgba(50, 35, 15, 0.03)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontWeight: 700, fontSize: '14px', color: '#1c1917' }}>
                  {f.name}
                </span>
                <span style={{ fontSize: '11px', color: '#ea580c', fontWeight: 700, background: '#ffedd5', padding: '2px 6px', borderRadius: '4px' }}>
                  {f.tier}
                </span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '10px', fontSize: '12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Total Inpatient Beds:</span>
                <span className="mono" style={{ fontWeight: 700 }}>{f.occupied_beds}/{f.total_beds}</span>
              </div>

              <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '4px', fontSize: '12px' }}>
                <span style={{ color: 'var(--text-muted)' }}>Oxygen Supported:</span>
                <span className="mono" style={{ color: '#15803d', fontWeight: 800 }}>{f.oxygen_beds_avail} Available</span>
              </div>

              <div style={{ marginTop: '12px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <a 
                  href={`tel:${f.phone}`}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    color: '#ea580c',
                    textDecoration: 'none',
                    fontSize: '12px',
                    fontWeight: 700
                  }}
                >
                  <Phone size={13} /> {f.phone}
                </a>
                <span style={{ fontSize: '11px', color: '#15803d', fontWeight: 600 }}>
                  108 Ambulance Ready
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* MODAL 1: AI CLINICAL TRIAGE ADVISOR */}
      {showAiTriageModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(14, 36, 57, 0.75)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2500,
          padding: '20px'
        }}>
          <div style={{
            maxWidth: '850px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            background: '#ffffff',
            borderRadius: '16px',
            position: 'relative',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '14px 20px',
              background: '#0e2439',
              color: 'white',
              borderTopLeftRadius: '14px',
              borderTopRightRadius: '14px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '14px' }}>
                <Sparkles size={18} color="#ea580c" />
                <span>AI Clinical Differential Triage & Requisition Advisor</span>
              </div>
              <button
                onClick={() => setShowAiTriageModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '16px' }}>
              <AiSymptomChecker
                facilities={facilities}
                onSendToFrontlineQueue={(triagedItem) => {
                  setSelectedSyndrome(triagedItem.syndrome);
                  if (triagedItem.suggested_rx) {
                    if (triagedItem.suggested_rx.includes('Artesunate')) setDetectedStockout('Inj. Artesunate 60mg');
                    else if (triagedItem.suggested_rx.includes('ORS')) setDetectedStockout('Oral Rehydration Salts (ORS)');
                    else if (triagedItem.suggested_rx.includes('Paracetamol')) setDetectedStockout('Paracetamol IV Infusion');
                  }
                  setShowAiTriageModal(false);
                  setConfirmationNotice(`✓ Auto-populated clinic form with triaged syndrome: ${triagedItem.syndrome}`);
                  setTimeout(() => setConfirmationNotice(''), 5000);
                }}
                onCallAmbulance={() => {
                  setShowAiTriageModal(false);
                  setShowAmbulanceTrackerModal(true);
                }}
                currentLang="hi"
              />
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: 108 AMBULANCE FLEET TRACKER & REFERRAL */}
      {showAmbulanceTrackerModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(14, 36, 57, 0.75)',
          backdropFilter: 'blur(5px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2500,
          padding: '20px'
        }}>
          <div style={{
            maxWidth: '900px',
            width: '100%',
            maxHeight: '90vh',
            overflowY: 'auto',
            background: '#ffffff',
            borderRadius: '16px',
            position: 'relative',
            boxShadow: '0 25px 50px -12px rgba(0,0,0,0.35)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              padding: '14px 20px',
              background: '#0e2439',
              color: 'white',
              borderTopLeftRadius: '14px',
              borderTopRightRadius: '14px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 800, fontSize: '14px' }}>
                <Truck size={18} color="#dc2626" />
                <span>108 Emergency Ambulance Referral & Deadhead Fleet Dispatch</span>
              </div>
              <button
                onClick={() => setShowAmbulanceTrackerModal(false)}
                style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer' }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: '16px' }}>
              <AmbulanceFleetTracker
                facilities={facilities}
                currentLang="hi"
              />
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
