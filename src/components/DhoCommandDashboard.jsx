import React, { useState, useMemo } from 'react';
import { 
  AlertTriangle, ShieldAlert, ShieldCheck, Truck, Activity, Users, BedDouble, 
  MapPin, CheckCircle2, RefreshCw, Volume2, ArrowRight, Clock,
  FileText, Sparkles, Navigation, HeartPulse, ChevronRight, Phone,
  Send, ExternalLink, Printer, Check, Calendar, Pill, Flame, Bug, Droplets, Fuel, PackageCheck
} from 'lucide-react';
import { 
  ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, 
  BarChart, Bar, Cell 
} from 'recharts';
import { HOURLY_FOOTFALL_TRENDS, MEDICINES, INITIAL_INVENTORY } from '../data/districtData';
import DispatchSlipModal from './DispatchSlipModal';
import OutbreakAlertModal from './OutbreakAlertModal';
import { createEscalationDispatch } from '../utils/escalationDispatcher';
import { solveFefoRebalancing } from '../engine/fefoEngine';
import { detectSpatialOutbreaks } from '../engine/spatialOutbreakDetector';
import { matchDeadheadAmbulance } from '../engine/deadheadRouter';
import GrievanceManagement from './GrievanceManagement';
import AmbulanceFleetTracker from './AmbulanceFleetTracker';

export default function DhoCommandDashboard({ 
  facilities, 
  stockList, 
  dispatches, 
  onApproveDispatch, 
  onRefreshSimulation,
  symptomLogs,
  inventory,
  onAuthorizeFefoDispatch,
  onExecuteOutbreakProtocol,
  grievances = [],
  onResolveGrievance
}) {
  const [selectedLanguage, setSelectedLanguage] = useState('en');
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeRagFilter, setActiveRagFilter] = useState('ALL'); // 'ALL' | 'RED' | 'AMBER' | 'GREEN'
  const [selectedSlipDispatch, setSelectedSlipDispatch] = useState(null);
  const [escalationToast, setEscalationToast] = useState('');
  const [activeEscalationModal, setActiveEscalationModal] = useState(null);
  const [activeOutbreakModal, setActiveOutbreakModal] = useState(null);
  const [approvedFefoIds, setApprovedFefoIds] = useState({});
  const [fefoToast, setFefoToast] = useState('');
  const [dhoActionToast, setDhoActionToast] = useState('');

  const showDhoToast = (msg) => {
    setDhoActionToast(msg);
    setTimeout(() => setDhoActionToast(''), 4500);
  };

  const scrollToSection = (id) => {
    if (typeof document !== 'undefined') {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    }
  };

  // Architectural Enhancement 1: FEFO Medicine Wastage Prevention Data
  const rawInventory = inventory || INITIAL_INVENTORY;
  const fefoData = useMemo(() => {
    return solveFefoRebalancing(facilities, rawInventory, MEDICINES);
  }, [facilities, rawInventory]);

  // Architectural Enhancement 2: Spatial Outbreak Detection Subsystem
  const spatialOutbreaks = useMemo(() => {
    return detectSpatialOutbreaks(facilities, symptomLogs);
  }, [facilities, symptomLogs]);

  // Key District Macro Metrics
  const criticalStockouts = stockList.filter(s => s.status === 'CRITICAL' || s.status === 'DEPLETED');
  const watchlistStockouts = stockList.filter(s => s.status === 'WATCHLIST');
  const normalStockouts = stockList.filter(s => s.status === 'NORMAL');

  const totalDoctors = facilities.reduce((acc, f) => acc + (f.doctors_total || 0), 0);
  const presentDoctors = facilities.reduce((acc, f) => acc + (f.doctors_present || 0), 0);
  const totalBeds = facilities.reduce((acc, f) => acc + (f.total_beds || 0), 0);
  const occupiedBeds = facilities.reduce((acc, f) => acc + (f.occupied_beds || 0), 0);
  const bedOccupancyRate = Math.round((occupiedBeds / totalBeds) * 100);
  const totalOxygenBeds = facilities.reduce((acc, f) => acc + (f.oxygen_beds_avail || 0), 0);


  // Multi-lingual LLM Administrative Daily Digest Content
  const digestContent = {
    en: {
      headline: "Daily Epidemiological & Supply Chain Briefing - Devgadh District",
      summary: "CRITICAL ALERT: PHC Meghraj reports a 340% surge in Acute Febrile Illness (P. falciparum). IV Artesunate inventory has collapsed to 1.8 days of supply. Immediate inter-facility transfer from CHC Kadana (14.2 km) has been algorithmically proposed. PHC Khedbrahma faces solo Medical Officer absenteeism; tele-triage backup activated.",
      actions: ["Authorize 120-vial Artesunate transfer from CHC Kadana", "Dispatch Mobile Medical Unit to PHC Meghraj", "Deploy backup MO to Khedbrahma"]
    },
    hi: {
      headline: "दैनिक महामारी एवं आपूर्ति श्रृंखला रिपोर्ट - देवगढ़ जिला",
      summary: "गंभीर चेतावनी: प्राथमिक स्वास्थ्य केंद्र (PHC) मेघराज में मलेरिया के मामलों में 340% की वृद्धि दर्ज की गई है। आर्टीसुनेट इंजेक्शन का स्टॉक मात्र 1.8 दिन का बचा है। निकटतम सीएचसी कडाना (14.2 किमी) से तत्काल स्टॉक ट्रांसफर प्रस्तावित किया गया है। खेड़ब्रह्मा पीएचसी में डॉक्टर अनुपस्थित हैं, टेली-परामर्श चालू किया गया।",
      actions: ["सीएचसी कडाना से मेघराज के लिए 120 वायल तुरंत स्वीकृत करें", "मेघराज में मोबाइल मेडिकल यूनिट रवाना करें", "खेड़ब्रह्मा में वैकल्पिक डॉक्टर तैनात करें"]
    },
    gu: {
      headline: "દૈનિક આરોગ્ય અને પુરવઠા બ્રીફિંગ - દેવગઢ જિલ્લો",
      summary: "તાકીદની ચેતવણી: PHC મેઘરજમાં મેલેરિયા તાવના કેસોમાં 340% નો ઉછાળો આવ્યો છે. આર્ટેસુનેટ દવા ફક્ત 1.8 દિવસની બચી છે. નજીકના CHC કડાણા (14.2 કિમી) થી તાત્કાલિક દવાનો જથ્થો મોકલવાની ભલામણ છે. ખેડબ્રહ્મામાં તબીબ ગેરહાજર હોવાથી ટેલી-કન્સલ્ટેશન શરૂ કરાયું.",
      actions: ["કડાણાથી મેઘરજ 120 વાયલ મોકલવાની મંજૂરી આપો", "મેઘરજ ખાતે મોબાઇલ ટીમ મોકલો", "ખેડબ્રહ્મામાં વૈકલ્પિક વ્યવસ્થા કરો"]
    }
  };

  const handleSpeakDigest = () => {
    if (!('speechSynthesis' in window)) return;
    if (isSpeaking) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
      return;
    }
    const currentText = `${digestContent[selectedLanguage].headline}. ${digestContent[selectedLanguage].summary}`;
    const utterance = new SpeechSynthesisUtterance(currentText);
    utterance.lang = selectedLanguage === 'hi' ? 'hi-IN' : selectedLanguage === 'gu' ? 'gu-IN' : 'en-US';
    utterance.rate = 1.0;
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);
    setIsSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  // Trigger manual test WhatsApp / SMS escalation dispatch
  const handleTriggerEscalation = (alertType, facility) => {
    const payload = createEscalationDispatch({
      alertType,
      facilityName: facility.name,
      facilityCode: facility.facility_code || 'PHC-MEG-01',
      details: {
        drugName: 'Inj. Artesunate 60mg',
        availableQty: 24,
        transferQty: 120,
        donorName: 'CHC Kadana',
        distanceKm: 14.2,
        footfall: 45
      }
    });

    setActiveEscalationModal(payload);
    setEscalationToast(`✓ Dispatched signed ${alertType} emergency WhatsApp alert to CMO (+91 98250 12345)!`);
    setTimeout(() => setEscalationToast(''), 4500);
  };

  // Compute Rich Diagnostic Reasons for Each Facility to Power RAG Triage
  const facilitiesWithRag = facilities.map(f => {
    const isDoctorAbsent = f.doctors_present < f.doctors_total;
    const isSurge = Boolean(f.active_surge);
    const isBedSaturated = (f.occupied_beds / f.total_beds) >= 0.95;
    const isBedWatch = (f.occupied_beds / f.total_beds) >= 0.7 && !isBedSaturated;

    const facilityMedStockouts = stockList.filter(s => s.facility_id === f.facility_id && (s.status === 'CRITICAL' || s.status === 'DEPLETED'));

    let tier = 'GREEN';
    const reasons = [];

    // Red Tier Criteria: Surge, Doctor Absence, or Critical Stockout
    if (isSurge || isDoctorAbsent || isBedSaturated || facilityMedStockouts.length > 0) {
      tier = 'RED';
      if (isSurge) reasons.push(f.surge_syndrome ? `🚨 Outbreak: ${f.surge_syndrome}` : '🚨 Active Outbreak Surge (+340%)');
      if (facilityMedStockouts.length > 0) {
        facilityMedStockouts.forEach(m => reasons.push(`🚨 ${m.medicine_name} Depleted (${m.daysRemaining}d supply remaining)`));
      }
      if (isDoctorAbsent) reasons.push(`🚨 Doctor Absenteeism: ${f.doctors_present}/${f.doctors_total} Medical Officers on duty`);
      if (isBedSaturated) reasons.push(`🚨 Bed Saturation: ${f.occupied_beds}/${f.total_beds} (100% Saturated)`);
    } else if (isBedWatch) {
      tier = 'AMBER';
      reasons.push(`⚠️ Maternity Bed Saturation: ${f.occupied_beds}/${f.total_beds} (${Math.round((f.occupied_beds / f.total_beds) * 100)}% capacity limit)`);
      reasons.push(`✓ Strategic Medicine Buffer Ready`);
    } else {
      tier = 'GREEN';
      reasons.push(`🟢 Full Doctor Attendance (${f.doctors_present}/${f.doctors_total})`);
      reasons.push(`🟢 Inpatient Beds Available (${f.total_beds - f.occupied_beds} Free)`);
      reasons.push(`🟢 Optimal Medicine Runway (>25 Days Buffer)`);
    }

    return {
      ...f,
      rag_tier: tier,
      rag_reasons: reasons,
      facilityMedStockouts
    };
  });

  const redAlertCount = facilitiesWithRag.filter(f => f.rag_tier === 'RED').length;
  const amberWarningCount = facilitiesWithRag.filter(f => f.rag_tier === 'AMBER').length;
  const greenOptimalCount = facilitiesWithRag.filter(f => f.rag_tier === 'GREEN').length;

  const filteredFacilities = facilitiesWithRag.filter(f => {
    if (activeRagFilter === 'RED') return f.rag_tier === 'RED';
    if (activeRagFilter === 'AMBER') return f.rag_tier === 'AMBER';
    if (activeRagFilter === 'GREEN') return f.rag_tier === 'GREEN';
    return true;
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '24px' }}>

      {/* ARCHITECTURAL ENHANCEMENT 2: SPATIAL DISEASE OUTBREAK & EPIDEMIC ANOMALY BANNER */}
      {spatialOutbreaks.length > 0 && (
        <div style={{
          background: 'linear-gradient(135deg, #fef2f2 0%, #fee2e2 100%)',
          border: '2px solid #ef4444',
          borderRadius: '14px',
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '14px',
          boxShadow: '0 4px 16px rgba(239, 68, 68, 0.15)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: '#dc2626',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0,
              boxShadow: '0 2px 8px rgba(220, 38, 38, 0.4)'
            }}>
              <ShieldAlert size={24} color="#ffffff" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{
                  background: '#b91c1c',
                  color: 'white',
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '4px',
                  letterSpacing: '0.04em'
                }}>
                  🚨 SPATIAL EPIDEMIC ANOMALY
                </span>
                <span style={{ fontSize: '15px', fontWeight: 800, color: '#991b1b' }}>
                  {spatialOutbreaks[0].subdistrict_block}: +{spatialOutbreaks[0].surge_percentage}% Surge across {spatialOutbreaks[0].affected_clinics_count} Adjacent Facilities
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#7f1d1d', marginTop: '3px' }}>
                3-day rolling average ({spatialOutbreaks[0].aggregate_3d_rolling_avg}/day) exceeds 30-day baseline ({spatialOutbreaks[0].aggregate_30d_baseline_avg}/day). Affected clinics: <strong>{spatialOutbreaks[0].epicenter_names}</strong>.
              </div>
            </div>
          </div>

          <button
            onClick={() => setActiveOutbreakModal(spatialOutbreaks[0])}
            style={{
              padding: '9px 18px',
              background: '#b91c1c',
              color: '#ffffff',
              border: 'none',
              borderRadius: '8px',
              fontSize: '12px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: '0 2px 8px rgba(185, 28, 28, 0.35)',
              transition: 'all 0.15s ease'
            }}
          >
            <Flame size={15} /> 1-Click Outbreak Intervention Protocols →
          </button>
        </div>
      )}

      {/* DHO OPERATIONAL ACTION CONFIRMATION TOAST */}
      {dhoActionToast && (
        <div style={{
          background: 'linear-gradient(90deg, #15803d 0%, #166534 100%)',
          color: '#ffffff',
          padding: '12px 22px',
          borderRadius: '10px',
          fontSize: '13px',
          fontWeight: 700,
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          boxShadow: '0 4px 14px rgba(21, 128, 61, 0.25)',
          animation: 'fadeIn 0.2s ease-in-out'
        }}>
          <CheckCircle2 size={18} color="#ffffff" />
          <span>{dhoActionToast}</span>
        </div>
      )}

      {/* KEY DISTRICT HEALTH OFFICER (DHO) OPERATIONAL COMMAND SUITE */}
      <div style={{
        background: 'linear-gradient(135deg, #0e2439 0%, #163654 100%)',
        borderRadius: '14px',
        padding: '18px 22px',
        color: '#ffffff',
        border: '1px solid #233952',
        boxShadow: '0 4px 16px rgba(14, 36, 57, 0.25)',
        display: 'flex',
        flexDirection: 'column',
        gap: '14px'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: '#ea580c', padding: '6px 8px', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <ShieldAlert size={18} color="#ffffff" />
            </div>
            <div>
              <div style={{ fontSize: '15px', fontWeight: 800, letterSpacing: '-0.01em', display: 'flex', alignItems: 'center', gap: '8px' }}>
                District Health Officer (DHO) Key Command Options
                <span style={{ fontSize: '10px', background: 'rgba(234, 88, 12, 0.25)', color: '#fed7aa', border: '1px solid rgba(254, 215, 170, 0.4)', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                  Active Operational Grid
                </span>
              </div>
              <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                Direct 1-click execution for all primary administrative, epidemiological & logistics workflows
              </div>
            </div>
          </div>

          <div style={{ fontSize: '12px', color: '#94a3b8' }}>
            Devgadh District • 8 Active Centres Connected
          </div>
        </div>

        {/* 6 Key DHO Action Shortcut Buttons */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
          
          <button
            onClick={() => {
              setActiveRagFilter('RED');
              scrollToSection('facility-grid-section');
              showDhoToast(`🚨 Triage Filter: Showing ${redAlertCount} Critical Severity Health Centres`);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#fca5a5',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <ShieldAlert size={16} color="#ef4444" />
            <span>1. Critical Triage ({redAlertCount})</span>
          </button>

          <button
            onClick={() => {
              scrollToSection('mutual-aid-section');
              showDhoToast(`🚚 Navigating to 1-Click Haversine Mutual-Aid Transfer Flow (${dispatches.length} proposals)`);
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(234, 88, 12, 0.15)',
              border: '1px solid rgba(234, 88, 12, 0.4)',
              color: '#fed7aa',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Truck size={16} color="#ea580c" />
            <span>2. Mutual-Aid ({dispatches.length})</span>
          </button>

          <button
            onClick={() => {
              if (spatialOutbreaks.length > 0) {
                setActiveOutbreakModal(spatialOutbreaks[0]);
              } else {
                showDhoToast('✓ No active spatial epidemic anomalies detected in district.');
              }
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(220, 38, 38, 0.2)',
              border: '1px solid #ef4444',
              color: '#ffffff',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Flame size={16} color="#f87171" />
            <span>3. Outbreak Protocols</span>
          </button>

          <button
            onClick={() => {
              scrollToSection('fefo-section');
              showDhoToast('💊 Navigating to Intelligent FEFO Expiry Prevention Engine');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(56, 189, 248, 0.12)',
              border: '1px solid rgba(56, 189, 248, 0.35)',
              color: '#bae6fd',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Calendar size={16} color="#38bdf8" />
            <span>4. FEFO Rebalance</span>
          </button>

          <button
            onClick={() => handleTriggerEscalation('CRITICAL_STOCKOUT', facilities[4])}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(34, 197, 94, 0.15)',
              border: '1px solid rgba(34, 197, 94, 0.4)',
              color: '#bbf7d0',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Send size={16} color="#4ade80" />
            <span>5. Escalation Alert</span>
          </button>

          <button
            onClick={handleSpeakDigest}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: isSpeaking ? '#ea580c' : 'rgba(245, 158, 11, 0.15)',
              border: '1px solid rgba(245, 158, 11, 0.4)',
              color: '#fef08a',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Volume2 size={16} color="#facc15" />
            <span>6. {isSpeaking ? 'Stop Audio' : 'Audio Digest'}</span>
          </button>

          <button
            onClick={() => {
              scrollToSection('grievances-section');
              showDhoToast('⚖️ Navigating to Citizen Public Health Grievances & Quality Oversight');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(59, 130, 246, 0.15)',
              border: '1px solid rgba(59, 130, 246, 0.4)',
              color: '#93c5fd',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <FileText size={16} color="#60a5fa" />
            <span>7. Grievances ({grievances.length})</span>
          </button>

          <button
            onClick={() => {
              scrollToSection('ambulance-section');
              showDhoToast('🚑 Navigating to 108 Emergency Ambulance & Deadhead Logistics');
            }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '8px',
              padding: '10px 14px',
              borderRadius: '8px',
              background: 'rgba(239, 68, 68, 0.15)',
              border: '1px solid rgba(239, 68, 68, 0.4)',
              color: '#fca5a5',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              transition: 'all 0.15s ease'
            }}
          >
            <Truck size={16} color="#f87171" />
            <span>8. Ambulance Grid</span>
          </button>

        </div>
      </div>

      {/* 5-SECOND WHOLE-DISTRICT RAG STATUS SCANNER RIBBON (Requirement 5) */}
      <div style={{
        background: '#ffffff',
        border: '1px solid #e7ded0',
        borderRadius: '14px',
        padding: '16px 20px',
        boxShadow: '0 2px 12px rgba(50, 35, 15, 0.05)',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '14px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '14px',
            height: '14px',
            borderRadius: '50%',
            background: activeRagFilter === 'RED' ? '#dc2626' : activeRagFilter === 'AMBER' ? '#d97706' : activeRagFilter === 'GREEN' ? '#15803d' : '#ea580c',
            boxShadow: '0 0 10px rgba(220, 38, 38, 0.4)'
          }} />
          <div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917', letterSpacing: '-0.01em' }}>
              5-Second District Triage Status Scanner
            </div>
            <div style={{ fontSize: '11px', color: '#78716c' }}>
              Click any button below to filter health centres by operational severity
            </div>
          </div>
        </div>

        {/* Interactive RAG Filter Chips */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
          <button
            onClick={() => {
              setActiveRagFilter('ALL');
              scrollToSection('facility-grid-section');
              showDhoToast('✓ Showing All 8 Monitored Health Centres');
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: activeRagFilter === 'ALL' ? '2px solid #0e2439' : '1px solid #d6ccbd',
              background: activeRagFilter === 'ALL' ? '#0e2439' : '#fcfaf6',
              color: activeRagFilter === 'ALL' ? 'white' : '#57534e',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              boxShadow: activeRagFilter === 'ALL' ? '0 4px 12px rgba(14, 36, 57, 0.25)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            All Health Centres ({facilities.length})
          </button>

          <button
            onClick={() => {
              setActiveRagFilter('RED');
              scrollToSection('facility-grid-section');
              showDhoToast(`🚨 Filtered to ${redAlertCount} RED CRITICAL Health Centres`);
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: activeRagFilter === 'RED' ? '2px solid #b91c1c' : '1px solid #fca5a5',
              background: activeRagFilter === 'RED' ? '#b91c1c' : '#fee2e2',
              color: activeRagFilter === 'RED' ? 'white' : '#991b1b',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeRagFilter === 'RED' ? '0 4px 14px rgba(185, 28, 28, 0.35)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: activeRagFilter === 'RED' ? 'white' : '#dc2626' }} />
            🔴 RED CRITICAL ({redAlertCount})
          </button>

          <button
            onClick={() => {
              setActiveRagFilter('AMBER');
              scrollToSection('facility-grid-section');
              showDhoToast(`🟡 Filtered to ${amberWarningCount} AMBER WATCH Health Centre`);
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: activeRagFilter === 'AMBER' ? '2px solid #b45309' : '1px solid #fde68a',
              background: activeRagFilter === 'AMBER' ? '#b45309' : '#fef3c7',
              color: activeRagFilter === 'AMBER' ? 'white' : '#92400e',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeRagFilter === 'AMBER' ? '0 4px 14px rgba(180, 83, 9, 0.35)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: activeRagFilter === 'AMBER' ? 'white' : '#d97706' }} />
            🟡 AMBER WATCH ({amberWarningCount})
          </button>

          <button
            onClick={() => {
              setActiveRagFilter('GREEN');
              scrollToSection('facility-grid-section');
              showDhoToast(`🟢 Filtered to ${greenOptimalCount} GREEN OPTIMAL Health Centres`);
            }}
            style={{
              padding: '8px 16px',
              borderRadius: '20px',
              border: activeRagFilter === 'GREEN' ? '2px solid #15803d' : '1px solid #86efac',
              background: activeRagFilter === 'GREEN' ? '#15803d' : '#dcfce7',
              color: activeRagFilter === 'GREEN' ? 'white' : '#166534',
              fontSize: '13px',
              fontWeight: 800,
              cursor: 'pointer',
              display: 'inline-flex',
              alignItems: 'center',
              gap: '6px',
              boxShadow: activeRagFilter === 'GREEN' ? '0 4px 14px rgba(21, 128, 61, 0.35)' : 'none',
              transition: 'all 0.15s ease'
            }}
          >
            <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: activeRagFilter === 'GREEN' ? 'white' : '#15803d' }} />
            🟢 GREEN OPTIMAL ({greenOptimalCount})
          </button>
        </div>
      </div>

      {/* DYNAMIC DISTRICT HEALTH CENTRES STATUS GRID (Directly Controlled by RAG Buttons) */}
      <div id="facility-grid-section" className="glass-panel" style={{ padding: '20px 22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px', flexWrap: 'wrap', gap: '10px' }}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1c1917' }}>
                {activeRagFilter === 'ALL' && `All District Health Centres (${filteredFacilities.length} Monitored)`}
                {activeRagFilter === 'RED' && `🔴 Critical Emergency Health Centres (${filteredFacilities.length} Requiring Action)`}
                {activeRagFilter === 'AMBER' && `🟡 Watchlist Centres (${filteredFacilities.length} Approaching Capacity Limit)`}
                {activeRagFilter === 'GREEN' && `🟢 Optimal Operating Centres (${filteredFacilities.length} with Safe Reserves)`}
              </h3>
              <span style={{
                fontSize: '11px',
                fontWeight: 800,
                padding: '2px 8px',
                borderRadius: '6px',
                background: activeRagFilter === 'RED' ? '#fee2e2' : activeRagFilter === 'AMBER' ? '#fef3c7' : activeRagFilter === 'GREEN' ? '#dcfce7' : '#f5ede1',
                color: activeRagFilter === 'RED' ? '#b91c1c' : activeRagFilter === 'AMBER' ? '#b45309' : activeRagFilter === 'GREEN' ? '#15803d' : '#57534e',
                border: '1px solid currentColor'
              }}>
                FILTER ACTIVE: {activeRagFilter}
              </span>
            </div>
            <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginTop: '2px' }}>
              Real-time operational readiness telemetry per Primary & Community Health Centre.
            </p>
          </div>

          {activeRagFilter !== 'ALL' && (
            <button 
              className="btn-subtle" 
              onClick={() => setActiveRagFilter('ALL')}
              style={{ fontSize: '11px', padding: '4px 10px' }}
            >
              ✕ Clear Filter (Show All 8)
            </button>
          )}
        </div>

        {/* Facility Cards Grid */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
          {filteredFacilities.map((fac) => {
            const isRed = fac.rag_tier === 'RED';
            const isAmber = fac.rag_tier === 'AMBER';
            const isGreen = fac.rag_tier === 'GREEN';

            const cardBg = isRed ? '#fffdfd' : isAmber ? '#fffdf7' : '#ffffff';
            const cardBorder = isRed ? '1px solid #fca5a5' : isAmber ? '1px solid #fde68a' : '1px solid #86efac';

            return (
              <div
                key={fac.facility_id}
                style={{
                  background: cardBg,
                  border: cardBorder,
                  borderRadius: '12px',
                  padding: '16px',
                  boxShadow: '0 2px 8px rgba(50, 35, 15, 0.04)',
                  display: 'flex',
                  flexDirection: 'column',
                  justifyContent: 'space-between',
                  gap: '12px'
                }}
              >
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px', marginBottom: '8px' }}>
                    <div>
                      <div style={{ fontWeight: 800, fontSize: '15px', color: '#1c1917' }}>
                        {fac.name}
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginTop: '2px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 800, background: '#f5ede1', padding: '1px 6px', borderRadius: '4px', color: '#57534e' }}>
                          {fac.tier}
                        </span>
                        <span className="mono" style={{ fontSize: '11px', color: '#78716c' }}>
                          {fac.facility_code}
                        </span>
                      </div>
                    </div>

                    <span style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '4px',
                      fontSize: '11px',
                      fontWeight: 800,
                      padding: '3px 8px',
                      borderRadius: '12px',
                      background: isRed ? '#fee2e2' : isAmber ? '#fef3c7' : '#dcfce7',
                      color: isRed ? '#b91c1c' : isAmber ? '#b45309' : '#15803d',
                      border: isRed ? '1px solid #fca5a5' : isAmber ? '1px solid #fde68a' : '1px solid #86efac'
                    }}>
                      <span style={{ width: '6px', height: '6px', borderRadius: '50%', background: isRed ? '#dc2626' : isAmber ? '#d97706' : '#15803d' }} />
                      {isRed ? 'RED CRITICAL' : isAmber ? 'AMBER WATCH' : 'GREEN OPTIMAL'}
                    </span>
                  </div>

                  {/* Diagnostic Specific Reasons */}
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px', margin: '8px 0' }}>
                    {fac.rag_reasons.map((r, rIdx) => (
                      <div 
                        key={rIdx} 
                        style={{
                          fontSize: '11px',
                          fontWeight: 600,
                          color: isRed ? '#991b1b' : isAmber ? '#92400e' : '#166534',
                          background: isRed ? 'rgba(239, 68, 68, 0.08)' : isAmber ? 'rgba(245, 158, 11, 0.08)' : 'rgba(21, 128, 61, 0.08)',
                          padding: '4px 8px',
                          borderRadius: '6px'
                        }}
                      >
                        {r}
                      </div>
                    ))}
                  </div>

                  {/* Facility Quick Telemetry Grid */}
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px', background: '#fbf9f4', padding: '8px 10px', borderRadius: '6px', fontSize: '11px', marginTop: '6px', border: '1px solid #e7ded0' }}>
                    <div>
                      <span style={{ color: 'var(--text-faint)' }}>Doctors on Duty:</span>
                      <div style={{ fontWeight: 800, color: fac.doctors_present < fac.doctors_total ? '#b91c1c' : '#15803d' }}>
                        {fac.doctors_present}/{fac.doctors_total} {fac.doctors_present < fac.doctors_total ? '(ABSENT)' : '(Full)'}
                      </div>
                    </div>
                    <div>
                      <span style={{ color: 'var(--text-faint)' }}>Beds Occupancy:</span>
                      <div style={{ fontWeight: 800, color: fac.occupied_beds >= fac.total_beds ? '#b91c1c' : '#1c1917' }}>
                        {fac.occupied_beds}/{fac.total_beds} ({Math.round((fac.occupied_beds / fac.total_beds) * 100)}%)
                      </div>
                    </div>
                  </div>
                </div>

                {/* Direct Action Link */}
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '8px', borderTop: '1px solid #f0e9df', marginTop: '6px' }}>
                  <a 
                    href={`tel:${fac.phone}`}
                    style={{ fontSize: '11px', color: '#ea580c', textDecoration: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '4px' }}
                  >
                    <Phone size={11} /> {fac.phone}
                  </a>

                  {isRed && (
                    <button
                      className="btn-emergency"
                      onClick={() => handleTriggerEscalation('CRITICAL_STOCKOUT', fac)}
                      style={{ padding: '4px 8px', fontSize: '10px' }}
                    >
                      📲 Escalate to CMO
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {escalationToast && (
        <div style={{
          background: '#dcfce7',
          border: '1px solid #86efac',
          color: '#166534',
          padding: '12px 20px',
          borderRadius: '8px',
          fontSize: '13px',
          fontWeight: 700,
          boxShadow: '0 2px 8px rgba(21, 128, 61, 0.2)'
        }}>
          {escalationToast}
        </div>
      )}

      {/* 1. TOP COMMAND TELEMETRY RIBBON - KEY DHO INTERACTIVE TELEMETRY OPTIONS */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(230px, 1fr))', gap: '16px' }}>
        
        {/* District Readiness */}
        <div 
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveRagFilter('ALL');
            scrollToSection('facility-grid-section');
            showDhoToast('✓ District Health Readiness: 78.4% across all 8 Monitored Facilities (Filter: ALL)');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setActiveRagFilter('ALL');
              scrollToSection('facility-grid-section');
              showDhoToast('✓ District Health Readiness: 78.4% across all 8 Monitored Facilities (Filter: ALL)');
            }
          }}
          className="glass-panel" 
          style={{ 
            padding: '18px 20px', 
            position: 'relative', 
            overflow: 'hidden',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            userSelect: 'none'
          }}
          title="Click to view all 8 monitored district facilities"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 700 }}>DISTRICT HEALTH READINESS</span>
            <div style={{ background: '#ffedd5', padding: '6px', borderRadius: '8px' }}>
              <HeartPulse size={18} color="#ea580c" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '12px' }}>
            <span className="mono" style={{ fontSize: '32px', fontWeight: 800, color: '#ea580c' }}>78.4%</span>
            <span style={{ fontSize: '12px', color: '#15803d', fontWeight: 700 }}>▲ +2.1% sync</span>
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-faint)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>8 Health Centres Active on Telemetry Grid</span>
            <span style={{ fontSize: '11px', color: '#ea580c', fontWeight: 700 }}>View All →</span>
          </div>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: 'linear-gradient(90deg, #ea580c, #c2410c)' }} />
        </div>

        {/* Stockout Risk */}
        <div 
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveRagFilter('RED');
            scrollToSection('facility-grid-section');
            showDhoToast('🚨 Critical Stockout Risk: Filtered to 5 Critical Facilities requiring immediate intervention');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setActiveRagFilter('RED');
              scrollToSection('facility-grid-section');
              showDhoToast('🚨 Critical Stockout Risk: Filtered to 5 Critical Facilities requiring immediate intervention');
            }
          }}
          className="glass-panel glow-emergency" 
          style={{ 
            padding: '18px 20px', 
            position: 'relative',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            userSelect: 'none'
          }}
          title="Click to view facilities with critical stockouts (<3d supply)"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: '#b91c1c', fontWeight: 700 }}>CRITICAL STOCKOUT RISK</span>
            <span className="pulse-emergency" style={{ display: 'inline-flex', padding: '3px 8px', borderRadius: '12px', background: '#fee2e2', color: '#b91c1c', fontSize: '11px', fontWeight: 800, border: '1px solid #fca5a5' }}>
              ACTION REQUIRED →
            </span>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '10px', marginTop: '12px' }}>
            <span className="mono" style={{ fontSize: '32px', fontWeight: 800, color: '#b91c1c' }}>
              {criticalStockouts.length}
            </span>
            <span style={{ fontSize: '12px', color: '#b91c1c', fontWeight: 600 }}>
              Depleted Medicines (&lt;3d buffer)
            </span>
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#991b1b', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>Inj. Artesunate & Paracetamol IV</span>
            <span style={{ fontSize: '11px', color: '#dc2626', fontWeight: 800 }}>Filter RED →</span>
          </div>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: '#dc2626' }} />
        </div>

        {/* Doctor Attendance */}
        <div 
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveRagFilter('RED');
            scrollToSection('facility-grid-section');
            showDhoToast('⚠️ Doctor Attendance: 1 Absentee Gap at PHC Khedbrahma (Tele-triage backup active)');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setActiveRagFilter('RED');
              scrollToSection('facility-grid-section');
              showDhoToast('⚠️ Doctor Attendance: 1 Absentee Gap at PHC Khedbrahma (Tele-triage backup active)');
            }
          }}
          className="glass-panel" 
          style={{ 
            padding: '18px 20px', 
            position: 'relative',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            userSelect: 'none'
          }}
          title="Click to inspect PHC Khedbrahma doctor absenteeism"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 700 }}>DOCTOR ATTENDANCE</span>
            <div style={{ background: '#e0f2fe', padding: '6px', borderRadius: '8px' }}>
              <Users size={18} color="#0369a1" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '12px' }}>
            <span className="mono" style={{ fontSize: '32px', fontWeight: 800, color: '#1e3a8a' }}>
              {presentDoctors}/{totalDoctors}
            </span>
            <span style={{ fontSize: '12px', color: '#b45309', fontWeight: 800, background: '#fef3c7', padding: '2px 6px', borderRadius: '4px' }}>
              1 Absentee Gap
            </span>
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: 'var(--text-faint)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>PHC Khedbrahma MO on unannounced leave</span>
            <span style={{ fontSize: '11px', color: '#0369a1', fontWeight: 700 }}>Inspect Gap →</span>
          </div>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: '#1e3a8a' }} />
        </div>

        {/* Bed & Oxygen Capacity */}
        <div 
          role="button"
          tabIndex={0}
          onClick={() => {
            setActiveRagFilter('AMBER');
            scrollToSection('facility-grid-section');
            showDhoToast(`✓ Bed & Oxygen: ${bedOccupancyRate}% occupancy (${occupiedBeds}/${totalBeds} beds). ${totalOxygenBeds} oxygen beds available.`);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              setActiveRagFilter('AMBER');
              scrollToSection('facility-grid-section');
              showDhoToast(`✓ Bed & Oxygen: ${bedOccupancyRate}% occupancy (${occupiedBeds}/${totalBeds} beds). ${totalOxygenBeds} oxygen beds available.`);
            }
          }}
          className="glass-panel" 
          style={{ 
            padding: '18px 20px', 
            position: 'relative',
            cursor: 'pointer',
            transition: 'all 0.2s ease',
            userSelect: 'none'
          }}
          title="Click to view capacity-strained centers (AMBER watch tier)"
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span style={{ fontSize: '13px', color: 'var(--text-muted)', fontWeight: 700 }}>BED OCCUPANCY & OXYGEN</span>
            <div style={{ background: '#dcfce7', padding: '6px', borderRadius: '8px' }}>
              <BedDouble size={18} color="#15803d" />
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: '8px', marginTop: '12px' }}>
            <span className="mono" style={{ fontSize: '32px', fontWeight: 800, color: '#15803d' }}>
              {bedOccupancyRate}%
            </span>
            <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
              ({occupiedBeds}/{totalBeds} Beds Occupied)
            </span>
          </div>
          <div style={{ marginTop: '8px', fontSize: '12px', color: '#166534', fontWeight: 600, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <span>{totalOxygenBeds} Oxygen Beds Available</span>
            <span style={{ fontSize: '11px', color: '#15803d', fontWeight: 700 }}>Filter AMBER →</span>
          </div>
          <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '3px', background: '#15803d' }} />
        </div>

      </div>

      {/* 2. AUTOMATED MUTUAL-AID REDISTRIBUTION ORCHESTRATOR (Requirement 4) */}
      <div id="mutual-aid-section" className="glass-panel-elevated" style={{ padding: '24px', border: '1px solid #fed7aa' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: '#ffedd5', padding: '10px', borderRadius: '10px' }}>
              <Truck size={24} color="#ea580c" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 700, color: '#1c1917' }}>
                  1-Click District Mutual-Aid Transfer Flow
                </h3>
                <span style={{ background: '#dcfce7', color: '#15803d', fontSize: '11px', fontWeight: 700, padding: '3px 8px', borderRadius: '6px', border: '1px solid #86efac' }}>
                  ✓ HAVERSINE SOLVER ACTIVE
                </span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Algorithmically matched donor centers (&gt;30d reserve within 35 km) with depleted health facilities (&lt;3d reserve).
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', gap: '8px' }}>
            <button 
              className="btn-subtle"
              onClick={() => handleTriggerEscalation('CRITICAL_STOCKOUT', facilities[4])}
              style={{ background: '#fffbeb', color: '#92400e', borderColor: '#fde68a' }}
            >
              📲 Test WhatsApp Escalation
            </button>
            <button className="btn-subtle" onClick={onRefreshSimulation}>
              <RefreshCw size={14} /> Recalculate Optimization
            </button>
          </div>
        </div>

        {/* Transfer Proposals Table */}
        {dispatches.length === 0 ? (
          <div style={{ padding: '30px', textAlign: 'center', color: 'var(--text-muted)' }}>
            <CheckCircle2 size={36} color="#15803d" style={{ margin: '0 auto 10px' }} />
            <div style={{ fontWeight: 600 }}>All facilities are currently within safe buffer thresholds.</div>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            {dispatches.map((disp) => {
              const isApproved = disp.status === 'DHO_APPROVED';
              return (
                <div 
                  key={disp.dispatch_id}
                  style={{
                    background: isApproved ? '#f0fdf4' : '#ffffff',
                    border: isApproved ? '2px solid #86efac' : '1px solid #e7ded0',
                    borderRadius: '12px',
                    padding: '18px 20px',
                    display: 'flex',
                    flexDirection: 'column',
                    gap: '12px',
                    boxShadow: '0 2px 8px rgba(50, 35, 15, 0.04)',
                    transition: 'all 0.2s ease'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
                      <span className="mono" style={{ fontSize: '12px', background: '#f5ede1', padding: '4px 8px', borderRadius: '4px', color: '#57534e', fontWeight: 700 }}>
                        {disp.dispatch_code}
                      </span>
                      <span style={{ fontWeight: 800, fontSize: '16px', color: '#1c1917' }}>
                        {disp.transfer_quantity} {disp.unit} of {disp.medicine_name}
                      </span>
                      <span className="mono" style={{ fontSize: '11px', color: '#78716c' }}>
                        Batch: {disp.batch_number}
                      </span>
                    </div>

                    <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                      <span style={{ fontSize: '12px', color: '#b45309', fontWeight: 700, background: '#fef3c7', padding: '4px 10px', borderRadius: '4px' }}>
                        Urgency: {disp.urgency_score}/100
                      </span>

                      {isApproved ? (
                        <div style={{ display: 'flex', gap: '8px' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#15803d', color: 'white', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: 700 }}>
                            <CheckCircle2 size={14} /> DISPATCH COMMITTED
                          </span>

                          <button
                            className="btn-subtle"
                            onClick={() => setSelectedSlipDispatch(disp)}
                            style={{ padding: '6px 12px', fontSize: '12px', background: '#ffffff', borderColor: '#15803d', color: '#15803d' }}
                          >
                            <FileText size={14} /> View Official Dispatch Voucher
                          </button>
                        </div>
                      ) : (
                        <button 
                          className="btn-emergency"
                          onClick={() => {
                            onApproveDispatch(disp.dispatch_id);
                            setSelectedSlipDispatch(disp);
                          }}
                          style={{ padding: '7px 16px', fontSize: '13px' }}
                        >
                          <CheckCircle2 size={15} /> 1-Click Approve & Generate Manifest
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Road Logistics Route */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: '16px', background: '#fcfaf6', padding: '10px 14px', borderRadius: '8px', fontSize: '13px', border: '1px solid #e7ded0' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#15803d', fontWeight: 800 }}>
                      <MapPin size={16} /> Surplus Center: {disp.source_name}
                    </div>
                    <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <div style={{ height: '2px', flex: 1, background: 'linear-gradient(90deg, #15803d, #ea580c)' }} />
                      <span className="mono" style={{ fontSize: '12px', color: '#ea580c', fontWeight: 700, padding: '2px 8px', background: '#ffedd5', borderRadius: '10px', border: '1px solid #fed7aa' }}>
                        {disp.distance_km} km (~{disp.est_hours} hrs road transit)
                      </span>
                      <div style={{ height: '2px', flex: 1, background: 'linear-gradient(90deg, #ea580c, #dc2626)' }} />
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#b91c1c', fontWeight: 800 }}>
                      <MapPin size={16} /> Depleted Clinic: {disp.target_name}
                    </div>
                  </div>

                  {/* Deadhead Ambulance Return Trip Match (Architectural Enhancement 3) */}
                  {(() => {
                    const deadhead = matchDeadheadAmbulance(disp);
                    if (!deadhead) return null;
                    return (
                      <div style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '10px',
                        background: '#f0fdf4',
                        border: '1px solid #bbf7d0',
                        padding: '8px 12px',
                        borderRadius: '8px',
                        fontSize: '12px',
                        color: '#166534',
                        flexWrap: 'wrap'
                      }}>
                        <Truck size={15} color="#15803d" />
                        <span>
                          <strong>108 Deadhead Ambulance Return Trip Linked:</strong> Vehicle <strong>{deadhead.vehiclePlate}</strong> ({deadhead.driverCallSign}) heading back from DH to {deadhead.destinationName}.
                        </span>
                        <span style={{
                          marginLeft: 'auto',
                          background: '#dcfce7',
                          color: '#15803d',
                          padding: '2px 8px',
                          borderRadius: '4px',
                          fontWeight: 800,
                          fontSize: '11px',
                          border: '1px solid #86efac'
                        }}>
                          ZERO-COST TRANSIT • SAVED ₹{deadhead.fuelSavedInr}
                        </span>
                      </div>
                    );
                  })()}

                  <div style={{ fontSize: '12px', color: 'var(--text-muted)', lineHeight: '1.4' }}>
                    <strong>Algorithmic Justification:</strong> {disp.rationale}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ARCHITECTURAL ENHANCEMENT 1: FEFO MEDICINE WASTAGE PREVENTION ENGINE */}
      <div id="fefo-section" className="glass-panel-elevated" style={{ padding: '24px', border: '1.5px solid #fed7aa', background: '#fffcf9' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '14px', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div style={{ background: '#ffedd5', padding: '10px', borderRadius: '10px' }}>
              <Calendar size={24} color="#ea580c" />
            </div>
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#1c1917' }}>
                  Intelligent FEFO (First-Expired, First-Out) Medicine Wastage Prevention Engine
                </h3>
                <span style={{ background: '#ffedd5', color: '#c2410c', fontSize: '11px', fontWeight: 800, padding: '2px 8px', borderRadius: '6px', border: '1px solid #fed7aa' }}>
                  PREDICTIVE RISK CALCULATION ACTIVE
                </span>
              </div>
              <p style={{ fontSize: '13px', color: 'var(--text-muted)', marginTop: '2px' }}>
                Equation: <code style={{ background: '#f5ede1', padding: '2px 6px', borderRadius: '4px', fontSize: '11px', color: '#0e2439', fontWeight: 700 }}>
                  AtRiskQuantity = CurrentStock - [(ExpiryDate - CurrentDate) × AvgDailyBurnRate]
                </code>
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '11px', color: '#78716c', fontWeight: 700 }}>PREVENTABLE LOSS AT RISK</div>
              <div style={{ fontSize: '20px', fontWeight: 800, color: '#b91c1c' }}>
                ₹{fefoData.atRiskBatches.reduce((sum, b) => sum + (b.financialLossRiskInr || 0), 0).toLocaleString('en-IN')}
              </div>
            </div>
          </div>
        </div>

        {/* FEFO Toast */}
        {fefoToast && (
          <div style={{ background: '#dcfce7', border: '1px solid #86efac', color: '#166534', padding: '10px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700, marginBottom: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CheckCircle2 size={16} /> {fefoToast}
          </div>
        )}

        {/* At-Risk Batches Summary Cards */}
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(310px, 1fr))', gap: '12px', marginBottom: '18px' }}>
          {fefoData.atRiskBatches.map(b => (
            <div key={b.inventory_id} style={{
              background: '#ffffff',
              border: '1px solid #fecaca',
              borderRadius: '10px',
              padding: '14px 16px',
              borderLeft: '4px solid #ef4444'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                <div>
                  <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>{b.medicine_name}</div>
                  <div className="mono" style={{ fontSize: '11px', color: '#78716c' }}>Batch: {b.batch_number} • {b.facility_name}</div>
                </div>
                <span style={{ background: '#fee2e2', color: '#991b1b', fontSize: '11px', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                  Expires in {b.daysUntilExpiry}d
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px', marginTop: '10px', fontSize: '11px', background: '#fcfaf6', padding: '8px', borderRadius: '6px' }}>
                <div>
                  <span style={{ color: '#78716c' }}>Stock on Hand:</span> <strong>{b.current_stock} {b.unit}</strong>
                </div>
                <div>
                  <span style={{ color: '#78716c' }}>Burn Rate:</span> <strong>{b.effectiveBurnRate} / day</strong>
                </div>
                <div>
                  <span style={{ color: '#78716c' }}>Local Absorption:</span> <strong>{b.projectedLocalAbsorption} {b.unit}</strong>
                </div>
                <div>
                  <span style={{ color: '#b91c1c', fontWeight: 800 }}>At-Risk Wastage:</span> <strong style={{ color: '#b91c1c' }}>{b.atRiskQuantity} {b.unit}</strong>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Pre-emptive Rebalancing Dispatches within 30 km radius */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
            <Truck size={16} color="#ea580c" />
            <span style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>
              Synthesized Pre-emptive Rebalancing Transfers (&le; 30 km Radius)
            </span>
            <span style={{ fontSize: '11px', color: '#78716c' }}>
              Automatically reroutes threatened supplies to neighbor clinics with sustained high burn rates
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {fefoData.fefoDispatches.map(disp => {
              const isApproved = approvedFefoIds[disp.dispatch_id];
              return (
                <div key={disp.dispatch_id} style={{
                  background: isApproved ? '#f0fdf4' : '#ffffff',
                  border: isApproved ? '1.5px solid #86efac' : '1px solid #e7ded0',
                  borderRadius: '10px',
                  padding: '14px 16px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '12px'
                }}>
                  <div style={{ maxWidth: '650px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                      <span className="mono" style={{ fontSize: '11px', background: '#ffedd5', color: '#ea580c', fontWeight: 800, padding: '2px 6px', borderRadius: '4px' }}>
                        {disp.dispatch_code}
                      </span>
                      <strong style={{ fontSize: '14px', color: '#1c1917' }}>
                        Reroute {disp.transfer_quantity} {disp.unit} of {disp.medicine_name} (Batch {disp.batch_number})
                      </strong>
                      <span style={{ fontSize: '11px', color: '#15803d', fontWeight: 700, background: '#dcfce7', padding: '2px 6px', borderRadius: '4px' }}>
                        Salvages ₹{disp.financial_salvage_inr.toLocaleString('en-IN')} Value
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', color: '#57534e', marginTop: '6px', lineHeight: '1.4' }}>
                      {disp.rationale}
                    </div>

                    <div style={{ fontSize: '11px', color: '#78716c', marginTop: '4px', display: 'flex', gap: '14px' }}>
                      <span>Origin: <strong>{disp.source_name}</strong></span>
                      <span>→</span>
                      <span>Target: <strong>{disp.target_name}</strong> ({disp.distance_km} km)</span>
                      <span>• Shelf-Life: <strong>{disp.days_until_expiry} days remaining</strong></span>
                    </div>
                  </div>

                  <div>
                    {isApproved ? (
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: '6px', background: '#15803d', color: 'white', padding: '7px 14px', borderRadius: '6px', fontSize: '12px', fontWeight: 800 }}>
                        <CheckCircle2 size={14} /> FEFO TRANSFER COMMITTED
                      </span>
                    ) : (
                      <button
                        onClick={() => {
                          setApprovedFefoIds(prev => ({ ...prev, [disp.dispatch_id]: true }));
                          setFefoToast(`✓ Authorized FEFO transfer ${disp.dispatch_code}: Rerouted ${disp.transfer_quantity} ${disp.unit} from ${disp.source_name} to ${disp.target_name}!`);
                          if (onAuthorizeFefoDispatch) onAuthorizeFefoDispatch(disp);
                          setTimeout(() => setFefoToast(''), 4500);
                        }}
                        style={{
                          padding: '8px 16px',
                          background: '#ea580c',
                          color: '#ffffff',
                          border: 'none',
                          borderRadius: '8px',
                          fontSize: '12px',
                          fontWeight: 800,
                          cursor: 'pointer',
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px',
                          boxShadow: '0 2px 8px rgba(234, 88, 12, 0.3)'
                        }}
                      >
                        <ShieldCheck size={14} /> 1-Click Authorize FEFO Rebalance
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3. CHARTS ROW: SURGE FOOTFALL & INVENTORY DAYS-OF-SUPPLY */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(420px, 1fr))', gap: '20px' }}>
        
        {/* Footfall Surge S-Curve */}
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#1c1917' }}>Epidemic Footfall Surge Curve (Hourly)</h4>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>PHC Meghraj outbreak surge vs district baselines</p>
            </div>
            <span style={{ fontSize: '11px', color: '#b91c1c', background: '#fee2e2', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, border: '1px solid #fca5a5' }}>
              +340% MALARIA PEAK
            </span>
          </div>

          <div style={{ height: '240px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={HOURLY_FOOTFALL_TRENDS}>
                <defs>
                  <linearGradient id="meghrajGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#dc2626" stopOpacity={0.6}/>
                    <stop offset="95%" stopColor="#dc2626" stopOpacity={0.0}/>
                  </linearGradient>
                  <linearGradient id="kadanaGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.4}/>
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0.0}/>
                  </linearGradient>
                </defs>
                <XAxis dataKey="hour" stroke="#78716c" fontSize={11} />
                <YAxis stroke="#78716c" fontSize={11} />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e7ded0', borderRadius: '8px', color: '#1c1917', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                />
                <Area type="monotone" dataKey="Meghraj" stroke="#dc2626" strokeWidth={2.5} fillOpacity={1} fill="url(#meghrajGrad)" name="PHC Meghraj (Outbreak)" />
                <Area type="monotone" dataKey="Kadana" stroke="#ea580c" strokeWidth={1.5} fillOpacity={1} fill="url(#kadanaGrad)" name="CHC Kadana" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Days of Stock Remaining */}
        <div className="glass-panel" style={{ padding: '20px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
            <div>
              <h4 style={{ fontSize: '15px', fontWeight: 700, color: '#1c1917' }}>Medicine Buffer Days Remaining</h4>
              <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Target threshold: Minimum 15-day safe reserve</p>
            </div>
            <span style={{ fontSize: '11px', color: '#ea580c', background: '#ffedd5', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, border: '1px solid #fed7aa' }}>
              SEASONAL ADJUSTED
            </span>
          </div>

          <div style={{ height: '240px', width: '100%' }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockList.slice(0, 6)} layout="vertical">
                <XAxis type="number" stroke="#78716c" fontSize={11} />
                <YAxis 
                  dataKey="facility_name" 
                  type="category" 
                  stroke="#57534e" 
                  fontSize={11} 
                  width={120} 
                  tickFormatter={(val) => val.split(' ')[1] || val}
                />
                <Tooltip 
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e7ded0', borderRadius: '8px', color: '#1c1917', boxShadow: '0 4px 12px rgba(0,0,0,0.1)' }}
                  formatter={(val, name, props) => [`${val} Days`, `${props.payload.medicine_name}`]}
                />
                <Bar dataKey="daysRemaining" radius={[0, 4, 4, 0]}>
                  {stockList.slice(0, 6).map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.daysRemaining <= 3 ? '#dc2626' : entry.daysRemaining <= 7 ? '#d97706' : '#15803d'} 
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* 4. AI MULTILINGUAL ADMINISTRATIVE DIGEST GENERATOR */}
      <div id="ai-briefing-section" className="glass-panel" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '12px', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: '#ffedd5', padding: '6px', borderRadius: '8px' }}>
              <Sparkles size={18} color="#ea580c" />
            </div>
            <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#1c1917' }}>
              AI Daily Administrative Situational Briefing
            </h4>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button 
              className="btn-subtle"
              onClick={() => setSelectedLanguage('en')}
              style={{ background: selectedLanguage === 'en' ? '#ea580c' : '#f5ede1', color: selectedLanguage === 'en' ? '#ffffff' : '#292524' }}
            >
              English
            </button>
            <button 
              className="btn-subtle"
              onClick={() => setSelectedLanguage('hi')}
              style={{ background: selectedLanguage === 'hi' ? '#ea580c' : '#f5ede1', color: selectedLanguage === 'hi' ? '#ffffff' : '#292524' }}
            >
              हिन्दी
            </button>
            <button 
              className="btn-subtle"
              onClick={() => setSelectedLanguage('gu')}
              style={{ background: selectedLanguage === 'gu' ? '#ea580c' : '#f5ede1', color: selectedLanguage === 'gu' ? '#ffffff' : '#292524' }}
            >
              ગુજરાતી
            </button>

            <button 
              className="btn-primary"
              onClick={handleSpeakDigest}
              style={{ marginLeft: '6px' }}
            >
              <Volume2 size={16} /> {isSpeaking ? 'Stop Audio Brief' : 'Read Audio Brief'}
            </button>
          </div>
        </div>

        <div style={{ background: '#fffaf5', padding: '16px 20px', borderRadius: '10px', borderLeft: '4px solid #ea580c', border: '1px solid #fed7aa', borderLeftWidth: '4px' }}>
          <div style={{ fontWeight: 700, fontSize: '15px', color: '#1c1917', marginBottom: '6px' }}>
            {digestContent[selectedLanguage].headline}
          </div>
          <p style={{ fontSize: '13px', color: '#44403c', lineHeight: '1.6' }}>
            {digestContent[selectedLanguage].summary}
          </p>

          <div style={{ marginTop: '14px' }}>
            <div style={{ fontSize: '11px', fontWeight: 800, color: '#9a3412', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '8px' }}>
              ⚡ 1-Click Administrative Execution Actions:
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
              {digestContent[selectedLanguage].actions.map((act, i) => (
                <button 
                  key={i}
                  onClick={() => {
                    if (i === 0) {
                      scrollToSection('mutual-aid-section');
                      if (dispatches.length > 0 && dispatches[0].status !== 'DHO_APPROVED') {
                        onApproveDispatch(dispatches[0].dispatch_id);
                        setSelectedSlipDispatch(dispatches[0]);
                      }
                      showDhoToast('✓ Authorized 120-vial Artesunate transfer from CHC Kadana to PHC Meghraj!');
                    } else if (i === 1) {
                      showDhoToast('✓ Dispatched Mobile Medical Unit MMU-04 to PHC Meghraj (ETA: 22 mins). Field team acknowledged!');
                    } else if (i === 2) {
                      showDhoToast('✓ Deployed backup Medical Officer (Dr. R. Varma) to PHC Khedbrahma via Tele-Triage & Shift Reassignment!');
                    }
                  }}
                  style={{
                    background: '#ffedd5',
                    color: '#c2410c',
                    padding: '7px 14px',
                    borderRadius: '8px',
                    fontSize: '12px',
                    fontWeight: 700,
                    border: '1px solid #fed7aa',
                    cursor: 'pointer',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '6px',
                    boxShadow: '0 2px 6px rgba(234, 88, 12, 0.12)',
                    transition: 'all 0.15s ease'
                  }}
                  onMouseEnter={e => {
                    e.currentTarget.style.background = '#fed7aa';
                    e.currentTarget.style.transform = 'translateY(-1px)';
                  }}
                  onMouseLeave={e => {
                    e.currentTarget.style.background = '#ffedd5';
                    e.currentTarget.style.transform = 'translateY(0)';
                  }}
                >
                  <Check size={14} color="#ea580c" /> {act} <ArrowRight size={13} color="#ea580c" />
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* 5. LIVE SYNDROMIC INTAKE TELEMETRY STREAM */}
      <div className="glass-panel" style={{ padding: '22px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{ background: '#fee2e2', padding: '6px', borderRadius: '8px' }}>
              <Activity size={18} color="#b91c1c" />
            </div>
            <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#1c1917' }}>
              Live Frontline Syndromic Intake Telemetry
            </h4>
          </div>
          <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
            Real-time feeds from frontline Asha/PHC kiosks
          </span>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
          {symptomLogs.map((log) => (
            <div 
              key={log.id}
              style={{
                background: '#ffffff',
                border: log.severity === 'CRITICAL' ? '1px solid #fca5a5' : '1px solid #e7ded0',
                borderRadius: '10px',
                padding: '14px 16px',
                boxShadow: '0 2px 6px rgba(50, 35, 15, 0.03)'
              }}
            >
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                <span style={{ fontWeight: 700, fontSize: '14px', color: '#1c1917' }}>
                  {log.facility}
                </span>
                <span className="mono" style={{ fontSize: '11px', color: '#78716c' }}>
                  {log.time}
                </span>
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '8px' }}>
                <span style={{ 
                  background: log.severity === 'CRITICAL' ? '#fee2e2' : '#fef3c7', 
                  color: log.severity === 'CRITICAL' ? '#b91c1c' : '#b45309', 
                  fontSize: '11px', 
                  fontWeight: 700, 
                  padding: '2px 6px', 
                  borderRadius: '4px',
                  border: log.severity === 'CRITICAL' ? '1px solid #fca5a5' : '1px solid #fde68a'
                }}>
                  {log.syndrome}
                </span>
                <span style={{ fontSize: '12px', color: 'var(--text-muted)' }}>
                  {log.patient}
                </span>
              </div>
              <p style={{ fontSize: '12px', color: '#44403c', fontStyle: 'italic', marginBottom: '8px', lineHeight: '1.5' }}>
                "{log.transcript}"
              </p>
              <div style={{ fontSize: '11px', color: '#ea580c', fontWeight: 700 }}>
                Suggested Action: {log.suggested_rx}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 6. WHATSAPP & SMS AUTOMATED ESCALATION DISPATCH FEED (Requirement 3) */}
      <div className="glass-panel" style={{ padding: '22px', border: '1px solid #86efac' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px', flexWrap: 'wrap', gap: '10px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ fontSize: '20px' }}>📲</span>
            <h4 style={{ fontSize: '16px', fontWeight: 700, color: '#15803d' }}>
              WhatsApp & SMS Automated Escalation Dispatch Feed
            </h4>
          </div>
          <span style={{ fontSize: '11px', color: '#15803d', background: '#dcfce7', padding: '3px 8px', borderRadius: '4px', fontWeight: 700, border: '1px solid #86efac' }}>
            ESCALATION GATEWAY: ONLINE
          </span>
        </div>

        <p style={{ fontSize: '12px', color: 'var(--text-muted)', marginBottom: '14px' }}>
          Triggers authenticated emergency notifications with signed, 1-click authorization links directly to the Chief Medical Officer's phone for urgent stockouts and absenteeism.
        </p>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '14px' }}>
          
          {/* Dispatch 1: Emergency Stockout & Transfer */}
          <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '10px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#15803d' }}>🟢 WhatsApp Gateway: CMO (+91 98250 12345)</span>
              <span className="mono" style={{ fontSize: '10px', color: '#78716c' }}>SENT 10:14 AM</span>
            </div>
            <div style={{ fontSize: '12px', color: '#166534', background: '#ffffff', padding: '12px', borderRadius: '6px', lineHeight: '1.5', border: '1px solid #bbf7d0' }}>
              <strong>[SMARTHEALTH EMERGENCY ESCALATION]</strong><br/>
              <strong>CRITICAL DEFICIT:</strong> PHC Meghraj Artesunate Stock &lt; 1.8 Days.<br/>
              <strong>PROPOSED TRANSFER:</strong> 120 Vials from CHC Kadana (14.2 km).<br/>
              <div style={{ marginTop: '6px', color: '#0369a1', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ExternalLink size={12} /> Signed 1-Click Auth Link Active
              </div>
            </div>

            <button
              className="btn-subtle"
              onClick={() => handleTriggerEscalation('CRITICAL_STOCKOUT', facilities[4])}
              style={{ marginTop: '10px', width: '100%', justifyContent: 'center', fontSize: '12px', background: '#ffffff', borderColor: '#86efac', color: '#15803d' }}
            >
              <Send size={13} /> Re-send Signed WhatsApp Alert
            </button>
          </div>

          {/* Dispatch 2: Doctor Absenteeism Escalation */}
          <div style={{ background: '#fffbeb', border: '1px solid #fde68a', borderRadius: '10px', padding: '16px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '8px' }}>
              <span style={{ fontSize: '12px', fontWeight: 700, color: '#b45309' }}>🟡 SMS Gateway: DHO Escalation Desk</span>
              <span className="mono" style={{ fontSize: '10px', color: '#78716c' }}>SENT 10:05 AM</span>
            </div>
            <div style={{ fontSize: '12px', color: '#92400e', background: '#ffffff', padding: '12px', borderRadius: '6px', lineHeight: '1.5', border: '1px solid #fef3c7' }}>
              <strong>[STAFFING CRISIS ALERT]</strong><br/>
              <strong>FACILITY:</strong> PHC Khedbrahma (Solo MO Absent).<br/>
              <strong>QUEUE:</strong> 35 patients waiting (Wait &gt; 75 mins).<br/>
              <div style={{ marginTop: '6px', color: '#0369a1', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <ExternalLink size={12} /> Signed Tele-Consult Failover Link
              </div>
            </div>

            <button
              className="btn-subtle"
              onClick={() => handleTriggerEscalation('DOCTOR_ABSENTEEISM', facilities[6])}
              style={{ marginTop: '10px', width: '100%', justifyContent: 'center', fontSize: '12px', background: '#ffffff', borderColor: '#fde68a', color: '#b45309' }}
            >
              <Send size={13} /> Re-send Staffing Alert to CMO
            </button>
          </div>

        </div>
      </div>

      {/* CITIZEN PUBLIC HEALTH GRIEVANCES & QUALITY CELL (DHO Oversight) */}
      <div id="grievances-section">
        <GrievanceManagement
          facilities={facilities}
          isOfficerMode={true}
          grievances={grievances}
          onResolveGrievance={onResolveGrievance}
        />
      </div>

      {/* 108 AMBULANCE FLEET & DEADHEAD ZERO-COST LOGISTICS GRID */}
      <div id="ambulance-section">
        <AmbulanceFleetTracker
          facilities={facilities}
          dispatches={dispatches}
        />
      </div>

      {/* DISPATCH SLIP MODAL (Requirement 4) */}
      {selectedSlipDispatch && (
        <DispatchSlipModal
          dispatch={selectedSlipDispatch}
          onClose={() => setSelectedSlipDispatch(null)}
        />
      )}

      {/* SIGNED ESCALATION AUDIT MODAL (Requirement 3) */}
      {activeEscalationModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(10, 15, 25, 0.75)',
          backdropFilter: 'blur(8px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2100,
          padding: '20px'
        }}>
          <div style={{ background: '#ffffff', borderRadius: '16px', maxWidth: '580px', width: '100%', padding: '24px', border: '2px solid #0e2439' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
              <div style={{ fontWeight: 800, fontSize: '16px', color: '#0e2439' }}>
                📲 Real-Time Escalation Notification Generated
              </div>
              <button 
                onClick={() => setActiveEscalationModal(null)}
                style={{ background: 'transparent', border: 'none', cursor: 'pointer', fontSize: '16px' }}
              >
                ✕
              </button>
            </div>

            <div style={{ fontSize: '12px', color: '#57534e', marginBottom: '12px' }}>
              Cryptographically signed dispatch routed to Chief Medical Officer:
            </div>

            <div style={{ background: '#f5ede1', padding: '12px', borderRadius: '8px', fontSize: '12px', fontFamily: 'monospace', marginBottom: '12px', wordBreak: 'break-all' }}>
              <strong>1-CLICK AUTH URL:</strong><br />
              <span style={{ color: '#0369a1' }}>{activeEscalationModal.authUrl}</span>
            </div>

            <div style={{ background: '#f0fdf4', border: '1px solid #86efac', borderRadius: '8px', padding: '14px', fontSize: '12px', color: '#166534', whiteSpace: 'pre-line' }}>
              {activeEscalationModal.whatsappMessage}
            </div>

            <button 
              className="btn-primary" 
              onClick={() => setActiveEscalationModal(null)}
              style={{ width: '100%', marginTop: '16px', justifyContent: 'center' }}
            >
              Dismiss / Back to Operations
            </button>
          </div>
        </div>
      )}

      {/* SPATIAL OUTBREAK INTERVENTION MODAL (Architectural Enhancement 2) */}
      {activeOutbreakModal && (
        <OutbreakAlertModal
          alert={activeOutbreakModal}
          onClose={() => setActiveOutbreakModal(null)}
          onExecuteProtocol={(protocolKey, alertData, details) => {
            if (onExecuteOutbreakProtocol) {
              onExecuteOutbreakProtocol(protocolKey, alertData, details);
            }
          }}
        />
      )}

    </div>
  );
}
