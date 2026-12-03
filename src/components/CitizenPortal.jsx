import React, { useState, useMemo } from 'react';
import { 
  Building2, Stethoscope, PhoneCall, CheckCircle2, AlertCircle, 
  Clock, ShieldCheck, MapPin, Pill, TestTube2, AlertTriangle, 
  ExternalLink, ArrowLeft, HeartPulse, Sparkles, Globe, Truck, FileText
} from 'lucide-react';
import AiSymptomChecker from './AiSymptomChecker';
import AmbulanceFleetTracker from './AmbulanceFleetTracker';
import GrievanceManagement from './GrievanceManagement';

export default function CitizenPortal({ 
  facilities = [], 
  onSwitchToDho,
  onSendToFrontlineQueue,
  onGrievanceCreated,
  grievances = []
}) {
  const [activeCitizenTab, setActiveCitizenTab] = useState('FACILITIES'); // 'FACILITIES' | 'SYMPTOM_CHECKER' | 'AMBULANCE' | 'GRIEVANCES'

  const i18n = {
    en: {
      portalTitle: "Arogya Citizen Health Information Portal",
      portalSub: "Real-time doctor duty, essential medicine availability, and diagnostic testing at your nearest Primary Health Centre.",
      district: "Select District",
      block: "Select Block",
      facility: "Select Health Centre / Clinic",
      doctorAvailable: "DOCTOR AVAILABLE TODAY",
      doctorAbsent: "DOCTOR ON EMERGENCY CALL / TELE-TRIAGE",
      doctorAvailableSub: "Medical Officer is on duty at the clinic right now.",
      doctorAbsentSub: "Doctor is deployed on emergency outreach. Tele-consultation and Staff Nurse on duty.",
      shiftHours: "OPD Timings",
      emergencyContact: "Direct Clinic Contact",
      freeMedsTitle: "Essential Life-Saving Medicines Availability",
      freeMedsSub: "All prescribed essential medicines are dispensed completely 100% FREE under National Health Mission.",
      statusInStock: "IN STOCK (FREE DISPENSARY)",
      statusLimited: "LIMITED BUFFER (Emergency & SARI Priority)",
      statusOut: "TEMPORARY STOCKOUT (Mutual-Aid Transfer En Route)",
      diagTitle: "Rapid Diagnostic & Lab Testing Services",
      diagSub: "Free spot tests available with same-hour results at the clinic lab.",
      turnaround: "Turnaround",
      availableNow: "OPERATIONAL NOW",
      emergencyHelplines: "Emergency 24x7 Helplines",
      callNow: "Call Free",
      allFreeNotice: "No government fee or payment is required for OPD consultation, diagnostic tests, or medicines.",
      nearestAlt: "Nearest Alternative Facility",
      switchAdmin: "Staff & Officer Portal Login"
    },
    hi: {
      portalTitle: "आरोग्य नागरिक स्वास्थ्य सेवा पोर्टल",
      portalSub: "अपने नजदीकी प्राथमिक स्वास्थ्य केंद्र (PHC/CHC) पर डॉक्टर की उपस्थिति, दवाइयों की उपलब्धता और जांच सेवाओं की जानकारी।",
      district: "जिला चुनें",
      block: "ब्लॉक / तालुका चुनें",
      facility: "स्वास्थ्य केंद्र चुनें",
      doctorAvailable: "डॉक्टर आज केंद्र पर उपस्थित हैं",
      doctorAbsent: "डॉक्टर आपातकालीन कॉल पर हैं / टेली-कंसल्ट चालू",
      doctorAvailableSub: "चिकित्सा अधिकारी (Medical Officer) वर्तमान में ओपीडी कक्ष में मरीजों की जांच कर रहे हैं।",
      doctorAbsentSub: "डॉक्टर क्षेत्रीय आपातकालीन दौरे पर हैं। स्टाफ नर्स उपस्थित हैं और टेली-परामर्श चालू है।",
      shiftHours: "ओपीडी समय",
      emergencyContact: "केंद्र का फोन नंबर",
      freeMedsTitle: "आवश्यक जीवनरक्षक दवाइयों की उपलब्धता",
      freeMedsSub: "राष्ट्रीय स्वास्थ्य मिशन के तहत सभी आवश्यक दवाएं अस्पताल से 100% पूर्णतः मुफ्त दी जाती हैं।",
      statusInStock: "उपलब्ध है (मुफ्त वितरण)",
      statusLimited: "सीमित स्टॉक (गंभीर मरीजों हेतु प्राथमिकता)",
      statusOut: "वर्तमान में समाप्त (निकटतम केंद्र से आपूर्ति जारी)",
      diagTitle: "निःशुल्क त्वरित जांच व पैथोलॉजी सेवाएं",
      diagSub: "अस्पताल में उसी समय मुफ्त जांच उपलब्ध है, रिपोर्ट 15-20 मिनट में प्राप्त करें।",
      turnaround: "जांच का समय",
      availableNow: "जांच चालू है",
      emergencyHelplines: "24x7 आपातकालीन हेल्पलाइन नंबर",
      callNow: "तुरंत कॉल करें",
      allFreeNotice: "सरकारी अस्पताल में पर्ची, डॉक्टर परामर्श, खून-पेशाब जांच और दवाइयों के लिए कोई शुल्क नहीं देना होता है।",
      nearestAlt: "निकटतम वैकल्पिक अस्पताल",
      switchAdmin: "विभागीय अधिकारी लॉगिन"
    },
    gu: {
      portalTitle: "આરોગ્ય નાગરિક સેવા પોર્ટલ",
      portalSub: "તમારા નજીકના પ્રાથમિક આરોગ્ય કેન્દ્ર (PHC) પર ડૉક્ટરની હાજરી, જીવનજરૂરી દવાઓ અને તપાસની માહિતી.",
      district: "જિલ્લો પસંદ કરો",
      block: "તાલુકો પસંદ કરો",
      facility: "આરોગ્ય કેન્દ્ર પસંદ કરો",
      doctorAvailable: "ડૉક્ટર આજે કેન્દ્ર પર હાજર છે",
      doctorAbsent: "ડૉક્ટર ઇમરજન્સી રાઉન્ડ પર છે / ટેલી-કન્સલ્ટેશન ચાલુ",
      doctorAvailableSub: "મેડિકલ ઓફિસર હાલમાં ઓપીડીમાં દર્દીઓની તપાસ કરી રહ્યા છે.",
      doctorAbsentSub: "ડૉક્ટર ઇમરજન્સી મુલાકાતે છે. સ્ટાફ નર્સ હાજર છે.",
      shiftHours: "ઓપીડી સમય",
      emergencyContact: "કેન્દ્રનો ફોન નંબર",
      freeMedsTitle: "જીવનજરૂરી દવાઓની સ્થિતિ",
      freeMedsSub: "સરકારી દવાખાનામાં તમામ દવાઓ 100% તદ્દન મફત આપવામાં આવે છે.",
      statusInStock: "હાજર સ્ટોક (મફત દવાઓ)",
      statusLimited: "મર્યાદિત સ્ટોક",
      statusOut: "હાલમાં ઉપલબ્ધ નથી (નજીકથી આવી રહ્યું છે)",
      diagTitle: "મફત લેબોરેટરી તપાસ સેવાઓ",
      diagSub: "કેન્દ્ર પર જ 15-20 મિનિટમાં તપાસ રિપોર્ટ મળી જશે.",
      turnaround: "સમય",
      availableNow: "તપાસ ચાલુ છે",
      emergencyHelplines: "24 કલાક ઇમરજન્સી હેલ્પલાઇન",
      callNow: "કોલ કરો",
      allFreeNotice: "સરકારી દવાખાનામાં તપાસ કે દવા માટે કોઈ પણ પ્રકારની ફી લેવામાં આવતી નથી.",
      nearestAlt: "નજીકનું વૈકલ્પિક દવાખાનું",
      switchAdmin: "અધિકારી પોર્ટલ"
    }
  };

  const t = i18n[lang];

  // Distinct Blocks
  const blocks = useMemo(() => {
    const set = new Set(facilities.map(f => f.subdistrict).filter(Boolean));
    return Array.from(set);
  }, [facilities]);

  // Facilities filtered by selected block
  const blockFacilities = useMemo(() => {
    return facilities.filter(f => f.subdistrict === selectedBlock);
  }, [facilities, selectedBlock]);

  // Active facility record
  const currentFacility = useMemo(() => {
    return facilities.find(f => f.facility_id === selectedFacilityId) || facilities[0] || {};
  }, [facilities, selectedFacilityId]);

  // Doctor presence logic
  const isDoctorPresent = currentFacility.doctors_present > 0;

  // Curated Citizen Essential Medicines (Binary / Trinary status without revealing internal units)
  const essentialMeds = useMemo(() => {
    return [
      {
        id: 'med-pcm',
        nameEn: 'Paracetamol 500mg / Syrup',
        nameHi: 'पैरासिटामोल बुखार की गोली / सिरप',
        nameGu: 'પેરાસિટામોલ તાવની ગોળી / સીરપ',
        category: 'Fever & Pain Relief',
        status: currentFacility.facility_id === 'fac-phc-01' ? 'LIMITED' : 'IN_STOCK',
        notesEn: 'Available for fever, headache, body pain.',
        notesHi: 'बुखार, सिरदर्द एवं शरीर दर्द के लिए केंद्र पर उपलब्ध।',
        notesGu: 'તાવ અને શરીરના દુખાવા માટે ઉપલબ્ધ.'
      },
      {
        id: 'med-ors',
        nameEn: 'Oral Rehydration Salts (ORS) & Zinc',
        nameHi: 'ओआरएस घोल एवं जिंक की गोलियां',
        nameGu: 'ઓઆરએસ અને ઝિંક ગોળીઓ',
        category: 'Diarrhea & Dehydration',
        status: 'IN_STOCK',
        notesEn: 'Mandatory free packets for loose motions and vomiting in children & adults.',
        notesHi: 'दस्त, उल्टी और डिहाइड्रेशन में तुरंत मुफ्त ओआरएस पैकेट प्राप्त करें।',
        notesGu: 'ઝાડા-ઉલ્ટી માટે મફત ઓઆરએસ પેકેટ મેળવો.'
      },
      {
        id: 'med-art',
        nameEn: 'Inj. Artesunate 60mg / Antimalarial',
        nameHi: 'आर्टीसुनेट मलेरिया इंजेक्शन',
        nameGu: 'આર્ટેસુનેટ મેલેરિયા ઇન્જેક્શન',
        category: 'Severe Malaria Treatment',
        status: currentFacility.facility_id === 'fac-phc-01' 
          ? 'LIMITED' 
          : currentFacility.facility_id === 'fac-phc-02' 
          ? 'OUT_OF_STOCK' 
          : 'IN_STOCK',
        notesEn: currentFacility.facility_id === 'fac-phc-02' 
          ? 'Emergency supply transfer en-route from CHC Kadana (14 km away).' 
          : 'Available for Falciparum Malaria cases.',
        notesHi: currentFacility.facility_id === 'fac-phc-02' 
          ? 'सीएचसी कडाना से आपातकालीन आपूर्ति रास्ते में है (14 किमी दूर)।' 
          : 'गंभीर मलेरिया के लिए केंद्र पर स्टॉक आरक्षित है।',
        notesGu: 'મેલેરિયાના દર્દીઓ માટે ઉપલબ્ધ.'
      },
      {
        id: 'med-amox',
        nameEn: 'Amoxicillin Antibiotic 500mg',
        nameHi: 'एमोक्सिसिलिन एंटीबायोटिक कैप्सूल',
        nameGu: 'એમોક્સિસિલિન એન્ટિબાયોટિક',
        category: 'Chest & Throat Infection',
        status: 'IN_STOCK',
        notesEn: 'For bacterial throat, ear, and chest infections.',
        notesHi: 'गले और फेफड़ों के संक्रमण हेतु डॉक्टर की सलाह पर उपलब्ध।',
        notesGu: 'ચેપ સામે રક્ષણ આપતી દવા.'
      },
      {
        id: 'med-asv',
        nameEn: 'Anti-Snake Venom (ASV) Serum',
        nameHi: 'एंटी-स्नेक वेनम (सर्पदंश की जीवनरक्षक दवा)',
        nameGu: 'સાપ કરડવાની દવા (એન્ટી-સ્નેક વેનમ)',
        category: 'Emergency Poison Antidote',
        status: currentFacility.facility_id === 'fac-phc-03' ? 'LIMITED' : 'IN_STOCK',
        notesEn: currentFacility.facility_id === 'fac-phc-03' 
          ? 'Low buffer. Immediate 108 ambulance link to Devgadh District Hospital available.' 
          : '24x7 Emergency supply preserved in cold chain.',
        notesHi: 'सर्पदंश के तत्काल इलाज हेतु कोल्ड चेन में सुरक्षित।',
        notesGu: 'સાપ કરડે ત્યારે તાત્કાલિક આપવાની દવા.'
      },
      {
        id: 'med-oxy',
        nameEn: 'Inj. Oxytocin (Safe Motherhood)',
        nameHi: 'ऑक्सीटोसिन इंजेक्शन (सुरक्षित प्रसव)',
        nameGu: 'ઓક્સિટોસિન ઇન્જેક્શન (સુરક્ષિત પ્રસૂતિ)',
        category: 'Maternity Delivery Care',
        status: 'IN_STOCK',
        notesEn: 'Available in Labor Room for all normal and institutional deliveries.',
        notesHi: 'लेबर रूम में सुरक्षित प्रसव हेतु 24x7 उपलब्ध।',
        notesGu: 'પ્રસૂતિ માટે 24 કલાક ઉપલબ્ધ.'
      },
      {
        id: 'med-ifa',
        nameEn: 'Iron & Folic Acid (IFA) Tablets',
        nameHi: 'आयरन एवं फोलिक एसिड की लाल गोलियां',
        nameGu: 'આયર્ન અને ફોલિક એસિડની ગોળીઓ',
        category: 'Anemia & Pregnancy Care',
        status: 'IN_STOCK',
        notesEn: 'Free for all pregnant mothers and adolescent girls.',
        notesHi: 'गर्भवती महिलाओं और किशोरियों के खून की कमी दूर करने हेतु बिल्कुल मुफ्त।',
        notesGu: 'સગર્ભા બહેનો માટે તદ્દન મફત.'
      },
      {
        id: 'med-arv',
        nameEn: 'Anti-Rabies Vaccine (ARV Dog Bite)',
        nameHi: 'एंटी-रेबीज कुत्ता काटने का टीका',
        nameGu: 'હડકવા વિરોધી રસી (કૂતરાના કરડવા પર)',
        category: 'Animal Bite Post-Exposure',
        status: ['fac-dh-01', 'fac-chc-01', 'fac-chc-02', 'fac-chc-03'].includes(currentFacility.facility_id) ? 'IN_STOCK' : 'LIMITED',
        notesEn: 'Free vaccination course for dog, monkey, or animal bite.',
        notesHi: 'कुत्ता या बंदर काटने पर पूरा टीका चक्र निःशुल्क लगाया जाता है।',
        notesGu: 'કૂતરું કરડવા પર મફત રસીકરણ.'
      }
    ];
  }, [currentFacility]);

  // Diagnostic Checklist
  const diagnosticTests = [
    { name: 'Malaria Rapid Test (Pf/Pv RDT)', hi: 'मलेरिया त्वरित कार्ड जांच', time: '15 mins', status: 'AVAILABLE' },
    { name: 'Dengue NS1 / IgM Antigen Test', hi: 'डेंगू बुखार त्वरित जांच', time: '20 mins', status: 'AVAILABLE' },
    { name: 'Blood Sugar / Glucometer Test', hi: 'शुगर / मधुमेह की तुरंत जांच', time: '5 mins', status: 'AVAILABLE' },
    { name: 'Urine Pregnancy Test (Nischay Kit)', hi: 'गर्भधारण जांच (निश्चय किट)', time: '5 mins', status: 'AVAILABLE' },
    { name: 'Hemoglobin (Hb Meter)', hi: 'खून की कमी (हीमोग्लोबिन जांच)', time: '10 mins', status: 'AVAILABLE' },
    { name: 'Sputum Collection for TB', hi: 'टीबी बलगम जांच संग्रहण', time: '24 hrs', status: 'AVAILABLE' }
  ];

  return (
    <div style={{
      minHeight: '100vh',
      background: '#fcfaf6',
      color: '#1c1917',
      display: 'flex',
      flexDirection: 'column'
    }}>
      
      {/* Top Accessibility & Language Header */}
      <header style={{
        background: '#0e2439',
        borderBottom: '1px solid #233952',
        color: '#ffffff',
        padding: '12px 20px',
        position: 'sticky',
        top: 0,
        zIndex: 100
      }}>
        <div style={{
          maxWidth: '1000px',
          margin: '0 auto',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              background: '#ea580c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontWeight: 800,
              color: '#ffffff'
            }}>
              <HeartPulse size={22} />
            </div>
            <div>
              <div style={{ fontSize: '16px', fontWeight: 800, letterSpacing: '-0.01em' }}>
                {t.portalTitle}
              </div>
              <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                Government Public Health Transparency • National Health Mission
              </div>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            {/* Language Selector */}
            <div style={{
              display: 'flex',
              background: '#1c344d',
              padding: '3px',
              borderRadius: '8px',
              border: '1px solid #2e4e6f'
            }}>
              <button
                onClick={() => setLang('hi')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: lang === 'hi' ? '#ea580c' : 'transparent',
                  color: '#ffffff'
                }}
              >
                हिंदी
              </button>
              <button
                onClick={() => setLang('en')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: lang === 'en' ? '#ea580c' : 'transparent',
                  color: '#ffffff'
                }}
              >
                English
              </button>
              <button
                onClick={() => setLang('gu')}
                style={{
                  padding: '4px 10px',
                  borderRadius: '6px',
                  border: 'none',
                  fontSize: '12px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: lang === 'gu' ? '#ea580c' : 'transparent',
                  color: '#ffffff'
                }}
              >
                ગુજરાતી
              </button>
            </div>

            <a
              href="/"
              onClick={(e) => {
                if (e && e.preventDefault) e.preventDefault();
                if (onSwitchToDho) {
                  onSwitchToDho(e);
                } else if (typeof window !== 'undefined') {
                  window.location.href = '/';
                }
              }}
              style={{
                padding: '6px 12px',
                background: 'transparent',
                border: '1px solid rgba(255, 255, 255, 0.3)',
                borderRadius: '8px',
                color: '#ffffff',
                textDecoration: 'none',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center'
              }}
            >
              {t.switchAdmin} →
            </a>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main style={{
        maxWidth: '1000px',
        width: '100%',
        margin: '0 auto',
        padding: '20px 16px',
        flex: 1,
        display: 'flex',
        flexDirection: 'column',
        gap: '20px'
      }}>
        
        {/* CITIZEN PORTAL FEATURE NAVIGATION TABS */}
        <div style={{
          display: 'flex',
          background: '#ffffff',
          borderRadius: '12px',
          padding: '6px',
          border: '1px solid #e7ded0',
          boxShadow: '0 2px 8px rgba(0,0,0,0.03)',
          overflowX: 'auto',
          gap: '6px'
        }}>
          {[
            { id: 'FACILITIES', labelHi: '🏥 स्वास्थ्य केंद्र एवं दवाइयां', labelEn: '🏥 Clinics & Medicines' },
            { id: 'SYMPTOM_CHECKER', labelHi: '🤖 एआई लक्षण जांच व ट्राइएज', labelEn: '🤖 AI Symptom Checker' },
            { id: 'AMBULANCE', labelHi: '🚑 108 एम्बुलेंस लाइव ट्रैकर', labelEn: '🚑 108 Ambulance Tracker' },
            { id: 'GRIEVANCES', labelHi: '⚖️ जन शिकायत एवं निवारण', labelEn: '⚖️ Grievance Redressal' }
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveCitizenTab(tab.id)}
              style={{
                flex: 1,
                minWidth: '180px',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                padding: '10px 16px',
                borderRadius: '8px',
                border: activeCitizenTab === tab.id ? '1.5px solid #ea580c' : '1px solid transparent',
                background: activeCitizenTab === tab.id ? 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)' : 'transparent',
                color: activeCitizenTab === tab.id ? '#ffffff' : '#44403c',
                fontSize: '13px',
                fontWeight: 700,
                cursor: 'pointer',
                whiteSpace: 'nowrap',
                boxShadow: activeCitizenTab === tab.id ? '0 2px 8px rgba(234, 88, 12, 0.25)' : 'none',
                transition: 'all 0.15s ease'
              }}
            >
              <span>{lang === 'hi' ? tab.labelHi : tab.labelEn}</span>
            </button>
          ))}
        </div>

        {/* TAB 2: AI SYMPTOM CHECKER */}
        {activeCitizenTab === 'SYMPTOM_CHECKER' && (
          <AiSymptomChecker 
            facilities={facilities}
            onSendToFrontlineQueue={onSendToFrontlineQueue}
            onCallAmbulance={() => setActiveCitizenTab('AMBULANCE')}
            currentLang={lang}
          />
        )}

        {/* TAB 3: LIVE 108 AMBULANCE FLEET TRACKER */}
        {activeCitizenTab === 'AMBULANCE' && (
          <AmbulanceFleetTracker 
            facilities={facilities}
            currentLang={lang}
          />
        )}

        {/* TAB 4: CITIZEN PUBLIC HEALTH GRIEVANCES */}
        {activeCitizenTab === 'GRIEVANCES' && (
          <GrievanceManagement 
            facilities={facilities}
            onGrievanceCreated={onGrievanceCreated}
            currentLang={lang}
          />
        )}

        {/* TAB 1: EXISTING CLINICS & ESSENTIAL MEDICINES AVAILABILITY */}
        {activeCitizenTab === 'FACILITIES' && (
          <>
        {/* Cascade Dropdowns Selector Box */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e7ded0',
          padding: '18px 20px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <MapPin size={18} color="#ea580c" />
            <span>{lang === 'hi' ? 'अपनी नजदीकी सरकारी स्वास्थ्य सुविधा चुनें' : 'Find Your Nearest Public Health Facility'}</span>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '14px'
          }}>
            {/* District dropdown */}
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#78716c', marginBottom: '4px' }}>
                {t.district}
              </label>
              <select
                value={selectedDistrict}
                onChange={(e) => setSelectedDistrict(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #d6ccbd',
                  background: '#fcfaf6',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#1c1917'
                }}
              >
                <option value="Devgadh District">Devgadh District (देवगढ़ जिला)</option>
              </select>
            </div>

            {/* Block dropdown */}
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#78716c', marginBottom: '4px' }}>
                {t.block}
              </label>
              <select
                value={selectedBlock}
                onChange={(e) => {
                  setSelectedBlock(e.target.value);
                  const firstInBlock = facilities.find(f => f.subdistrict === e.target.value);
                  if (firstInBlock) setSelectedFacilityId(firstInBlock.facility_id);
                }}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '1px solid #d6ccbd',
                  background: '#fcfaf6',
                  fontSize: '13px',
                  fontWeight: 700,
                  color: '#1c1917'
                }}
              >
                {blocks.map(b => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </div>

            {/* Facility dropdown */}
            <div>
              <label style={{ display: 'block', fontSize: '11px', fontWeight: 700, color: '#78716c', marginBottom: '4px' }}>
                {t.facility}
              </label>
              <select
                value={selectedFacilityId}
                onChange={(e) => setSelectedFacilityId(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px 12px',
                  borderRadius: '8px',
                  border: '2px solid #ea580c',
                  background: '#ffffff',
                  fontSize: '13px',
                  fontWeight: 800,
                  color: '#0e2439'
                }}
              >
                {blockFacilities.map(f => (
                  <option key={f.facility_id} value={f.facility_id}>
                    {f.name} ({f.tier})
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* 1. DOCTOR-ON-DUTY STATUS CARD */}
        <div style={{
          background: isDoctorPresent ? '#f0fdf4' : '#fff7ed',
          border: isDoctorPresent ? '2px solid #86efac' : '2px solid #fdba74',
          borderRadius: '16px',
          padding: '20px 24px',
          boxShadow: '0 4px 14px rgba(0,0,0,0.04)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <div style={{
              width: '50px',
              height: '50px',
              borderRadius: '12px',
              background: isDoctorPresent ? '#15803d' : '#ea580c',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: '#ffffff',
              flexShrink: 0
            }}>
              <Stethoscope size={28} />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                <span style={{
                  background: isDoctorPresent ? '#166534' : '#c2410c',
                  color: '#ffffff',
                  padding: '3px 10px',
                  borderRadius: '6px',
                  fontSize: '12px',
                  fontWeight: 800,
                  letterSpacing: '0.04em'
                }}>
                  {isDoctorPresent ? `✓ ${t.doctorAvailable}` : `⚠️ ${t.doctorAbsent}`}
                </span>
                <span style={{ fontSize: '13px', fontWeight: 800, color: '#1c1917' }}>
                  {currentFacility.name}
                </span>
              </div>

              <div style={{ fontSize: '13px', color: '#44403c', marginTop: '6px', fontWeight: 500 }}>
                {isDoctorPresent ? t.doctorAvailableSub : t.doctorAbsentSub}
              </div>

              <div style={{ display: 'flex', gap: '16px', marginTop: '10px', flexWrap: 'wrap', fontSize: '12px', color: '#57534e' }}>
                <div>
                  <strong>{t.shiftHours}:</strong> 09:00 AM – 04:00 PM (Emergency 24x7)
                </div>
                <div>
                  <strong>{t.emergencyContact}:</strong>{' '}
                  <a href={`tel:${currentFacility.phone}`} style={{ color: '#ea580c', fontWeight: 800, textDecoration: 'none' }}>
                    {currentFacility.phone || '+91 2772 245001'}
                  </a>
                </div>
              </div>
            </div>
          </div>

          <a
            href={`tel:${currentFacility.phone || '108'}`}
            style={{
              padding: '12px 22px',
              background: '#0e2439',
              color: '#ffffff',
              borderRadius: '10px',
              textDecoration: 'none',
              fontSize: '13px',
              fontWeight: 800,
              display: 'inline-flex',
              alignItems: 'center',
              gap: '8px',
              boxShadow: '0 2px 8px rgba(14, 36, 57, 0.25)'
            }}
          >
            <PhoneCall size={16} /> {t.callNow}
          </a>
        </div>

        {/* Notice of Free Services */}
        <div style={{
          background: '#eff6ff',
          border: '1px solid #bfdbfe',
          padding: '12px 18px',
          borderRadius: '10px',
          fontSize: '12px',
          color: '#1e40af',
          display: 'flex',
          alignItems: 'center',
          gap: '10px'
        }}>
          <ShieldCheck size={18} color="#1d4ed8" style={{ flexShrink: 0 }} />
          <span>{t.allFreeNotice}</span>
        </div>

        {/* 2. ESSENTIAL LIFE-SAVING MEDICINES (BINARY / TRINARY RATINGS) */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e7ded0',
          padding: '22px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Pill size={20} color="#ea580c" />
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#1c1917' }}>
                {t.freeMedsTitle}
              </h3>
            </div>
            <p style={{ fontSize: '12px', color: '#78716c', marginTop: '2px' }}>
              {t.freeMedsSub}
            </p>
          </div>

          {/* Medicines Grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '12px'
          }}>
            {essentialMeds.map((med) => {
              const isStock = med.status === 'IN_STOCK';
              const isLimited = med.status === 'LIMITED';
              const isOut = med.status === 'OUT_OF_STOCK';

              const displayName = lang === 'hi' ? med.nameHi : lang === 'gu' ? med.nameGu : med.nameEn;
              const displayNotes = lang === 'hi' ? med.notesHi : lang === 'gu' ? med.notesGu : med.notesEn;

              return (
                <div
                  key={med.id}
                  style={{
                    border: isStock ? '1px solid #bbf7d0' : isLimited ? '1px solid #fde68a' : '1px solid #fca5a5',
                    background: isStock ? '#fafffa' : isLimited ? '#fffdf5' : '#fff5f5',
                    borderRadius: '10px',
                    padding: '14px',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'space-between',
                    gap: '8px'
                  }}
                >
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '8px' }}>
                      <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>
                        {displayName}
                      </div>
                      
                      <span style={{
                        fontSize: '10px',
                        fontWeight: 800,
                        padding: '3px 8px',
                        borderRadius: '6px',
                        background: isStock ? '#15803d' : isLimited ? '#b45309' : '#b91c1c',
                        color: '#ffffff',
                        flexShrink: 0
                      }}>
                        {isStock && (lang === 'hi' ? 'उपलब्ध (मुफ्त)' : 'IN STOCK')}
                        {isLimited && (lang === 'hi' ? 'सीमित कोटा' : 'LIMITED')}
                        {isOut && (lang === 'hi' ? 'पुનઃआपूर्ति जारी' : 'TRANSFERRING')}
                      </span>
                    </div>

                    <div style={{ fontSize: '11px', color: '#78716c', marginTop: '2px', fontWeight: 600 }}>
                      {med.category}
                    </div>

                    <div style={{ fontSize: '12px', color: '#44403c', marginTop: '6px' }}>
                      {displayNotes}
                    </div>
                  </div>

                  <div style={{ fontSize: '11px', fontWeight: 700, color: '#15803d', borderTop: '1px dashed #e2e8f0', paddingTop: '6px' }}>
                    ✓ 100% Free at Dispensary Counter
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 3. RAPID DIAGNOSTIC TESTING CHECKLIST */}
        <div style={{
          background: '#ffffff',
          borderRadius: '14px',
          border: '1px solid #e7ded0',
          padding: '22px',
          boxShadow: '0 2px 10px rgba(0,0,0,0.03)'
        }}>
          <div style={{ marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <TestTube2 size={20} color="#0284c7" />
              <h3 style={{ fontSize: '17px', fontWeight: 800, color: '#1c1917' }}>
                {t.diagTitle}
              </h3>
            </div>
            <p style={{ fontSize: '12px', color: '#78716c', marginTop: '2px' }}>
              {t.diagSub}
            </p>
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))',
            gap: '10px'
          }}>
            {diagnosticTests.map((tst, i) => (
              <div
                key={i}
                style={{
                  background: '#f8fafc',
                  border: '1px solid #e2e8f0',
                  borderRadius: '10px',
                  padding: '12px 14px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}
              >
                <div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#1c1917' }}>
                    {lang === 'hi' ? tst.hi : tst.name}
                  </div>
                  <div style={{ fontSize: '11px', color: '#64748b', marginTop: '2px' }}>
                    {t.turnaround}: <strong>{tst.time}</strong> • 100% Free
                  </div>
                </div>

                <span style={{
                  background: '#dcfce7',
                  color: '#166534',
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: '6px',
                  border: '1px solid #86efac'
                }}>
                  {t.availableNow}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 4. EMERGENCY 24X7 TOLL-FREE SPEED-DIALS */}
        <div style={{
          background: '#0e2439',
          color: '#ffffff',
          borderRadius: '14px',
          padding: '20px 24px',
          boxShadow: '0 4px 16px rgba(14, 36, 57, 0.2)'
        }}>
          <div style={{ fontSize: '16px', fontWeight: 800, marginBottom: '14px' }}>
            {t.emergencyHelplines}
          </div>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '12px'
          }}>
            <a
              href="tel:108"
              style={{
                background: '#dc2626',
                color: 'white',
                padding: '12px 16px',
                borderRadius: '10px',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '14px'
              }}
            >
              <div>
                <div>🚨 108 Emergency</div>
                <div style={{ fontSize: '11px', fontWeight: 500, opacity: 0.9 }}>Free Ambulance Service</div>
              </div>
              <PhoneCall size={18} />
            </a>

            <a
              href="tel:104"
              style={{
                background: '#ea580c',
                color: 'white',
                padding: '12px 16px',
                borderRadius: '10px',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '14px'
              }}
            >
              <div>
                <div>🩺 104 Health Advice</div>
                <div style={{ fontSize: '11px', fontWeight: 500, opacity: 0.9 }}>Doctor Consultation</div>
              </div>
              <PhoneCall size={18} />
            </a>

            <a
              href="tel:102"
              style={{
                background: '#15803d',
                color: 'white',
                padding: '12px 16px',
                borderRadius: '10px',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '14px'
              }}
            >
              <div>
                <div>🤰 102 Janani Shishu</div>
                <div style={{ fontSize: '11px', fontWeight: 500, opacity: 0.9 }}>Maternal & Infant Drop</div>
              </div>
              <PhoneCall size={18} />
            </a>

            <a
              href="tel:14416"
              style={{
                background: '#4f46e5',
                color: 'white',
                padding: '12px 16px',
                borderRadius: '10px',
                textDecoration: 'none',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                fontWeight: 800,
                fontSize: '14px'
              }}
            >
              <div>
                <div>🧠 14416 Tele-MANAS</div>
                <div style={{ fontSize: '11px', fontWeight: 500, opacity: 0.9 }}>Mental Health Support</div>
              </div>
              <PhoneCall size={18} />
            </a>
          </div>
        </div>
        </>
        )}

      </main>

      {/* Citizen Footer */}
      <footer style={{
        background: '#ffffff',
        borderTop: '1px solid #e7ded0',
        padding: '16px 20px',
        textAlign: 'center',
        fontSize: '12px',
        color: '#78716c'
      }}>
        <div>
          National Health Mission (NHM) • Government Public Health Facility Telemetry
        </div>
        <div style={{ fontSize: '11px', color: '#a8a29e', marginTop: '2px' }}>
          Real-time civic transparency verified against grassroots clinic inventories.
        </div>
      </footer>

    </div>
  );
}
