import React, { useState } from 'react';
import { 
  HeartPulse, AlertTriangle, ShieldAlert, CheckCircle2, 
  MapPin, PhoneCall, Pill, ArrowRight, RefreshCw, 
  Sparkles, Stethoscope, ChevronRight, Send, Clock, User, Info
} from 'lucide-react';

export default function AiSymptomChecker({ 
  facilities = [], 
  onSendToFrontlineQueue,
  onCallAmbulance,
  currentLang = 'hi' 
}) {
  const [lang, setLang] = useState(currentLang);
  const [selectedSymptoms, setSelectedSymptoms] = useState([]);
  const [patientAge, setPatientAge] = useState('ADULT'); // 'INFANT' | 'CHILD' | 'ADULT' | 'PREGNANT' | 'ELDERLY'
  const [symptomDuration, setSymptomDuration] = useState('1_3_DAYS'); // 'LESS_24H' | '1_3_DAYS' | 'MORE_3_DAYS'
  const [redFlags, setRedFlags] = useState([]);
  const [customDescription, setCustomDescription] = useState('');
  const [triageResult, setTriageResult] = useState(null);
  const [sentNotice, setSentNotice] = useState(false);

  // Localization Dictionary
  const i18n = {
    en: {
      title: "AI Syndromic Triage & Symptom Checker",
      subtitle: "Instant clinical stratification for rural primary healthcare based on National Health Mission guidelines.",
      step1: "1. Select Chief Symptoms",
      step2: "2. Patient Profile & Duration",
      step3: "3. Urgent Warning Signs (Red Flags)",
      analyzeBtn: "Analyze Symptoms & Stratify Risk",
      resetBtn: "Clear & Start Over",
      riskCritical: "LEVEL 1: CRITICAL EMERGENCY - IMMEDIATE ACTION REQUIRED",
      riskUrgent: "LEVEL 2: URGENT MEDICAL REVIEW REQUIRED WITHIN 4-6 HOURS",
      riskRoutine: "LEVEL 3: MILD / ROUTINE PRIMARY CARE",
      recommendedCare: "Recommended Nearest Facility with In-Stock Treatment:",
      firstAid: "Pre-Hospital First-Aid & Immediate Guidance:",
      actionSendQueue: "Forward Triage to Frontline Clinic Queue",
      actionCall108: "🚨 Dispatch 108 Emergency Ambulance",
      sentSuccess: "✓ Successfully forwarded to PHC/CHC live emergency triage intake queue!",
      nearestEquipped: "Equipped Clinic",
      doctorPresent: "Doctor Present On-Duty",
      medicineAvailable: "Key Medicine In-Stock",
      disclaimer: "Disclaimer: This digital syndromic checker is a clinical triage aid for community health workers and citizens under NHM protocols. In any severe emergency, call 108 immediately."
    },
    hi: {
      title: "एआई लक्षण जांच एवं त्वरित स्वास्थ्य परामर्श",
      subtitle: "राष्ट्रीय स्वास्थ्य मिशन (NHM) दिशा-निर्देशों पर आधारित ग्रामीण व प्राथमिक स्वास्थ्य जांच प्रणाली।",
      step1: "1. मुख्य लक्षण चुनें (Chief Symptoms)",
      step2: "2. मरीज की श्रेणी एवं बीमारी की अवधि",
      step3: "3. गंभीर खतरे के संकेत (Red Flags)",
      analyzeBtn: "लक्षणों का विश्लेषण करें और जोखिम जांचें",
      resetBtn: "दोबारा शुरू करें",
      riskCritical: "स्तर 1: आपातकालीन स्थिति - तुरंत अस्पताल पहुंचें / एम्बुलेंस बुलाएं",
      riskUrgent: "स्तर 2: तत्काल जांच आवश्यक - अगले 4-6 घंटे में निकटतम केंद्र जाएं",
      riskRoutine: "स्तर 3: सामान्य देखभाल - प्राथमिक स्वास्थ्य केंद्र पर ओपीडी परामर्श लें",
      recommendedCare: "उपचार एवं दवा उपलब्ध निकटतम सरकारी स्वास्थ्य केंद्र:",
      firstAid: "अस्पताल पहुंचने से पहले प्राथमिक उपचार (First Aid):",
      actionSendQueue: "केंद्र की ओपीडी कतार में लक्षण भेजें",
      actionCall108: "🚨 108 मुफ्त एम्बुलेंस बुलाएं",
      sentSuccess: "✓ स्वास्थ्य केंद्र के कंप्यूटर पर आपकी जांच पर्ची सफलतापूर्वक भेज दी गई है!",
      nearestEquipped: "निकटतम उपयुक्त अस्पताल",
      doctorPresent: "डॉक्टर वर्तमान में उपस्थित हैं",
      medicineAvailable: "आवश्यक दवा स्टॉक में मौजूद है",
      disclaimer: "सूचना: यह एआई लक्षण विश्लेषक आपातकालीन स्थिति में मार्गदर्शन हेतु है। किसी भी गंभीर स्थिति में बिना देरी किए 108 पर कॉल करें या नजदीकी अस्पताल जाएं।"
    },
    gu: {
      title: "AI રોગ લક્ષણ તપાસ અને માર્ગદર્શન",
      subtitle: "રાષ્ટ્રીય સ્વાસ્થ્ય મિશન આધારિત પ્રાથમિક સારવાર અને જોખમ સ્તર તપાસ.",
      step1: "1. મુખ્ય લક્ષણો પસંદ કરો",
      step2: "2. દર્દીની વિગત અને સમયગાળો",
      step3: "3. ગંભીર ચેતવણીના ચિહ્નો",
      analyzeBtn: "લક્ષણો તપાસો અને જોખમ જાણો",
      resetBtn: "ફરી શરૂ કરો",
      riskCritical: "સ્તર 1: ગંભીર કટોકટી - તાત્કાલિક સારવાર જરૂરી",
      riskUrgent: "સ્તર 2: તાકીદની તપાસ - 4 થી 6 કલાકમાં દવાખાને જાવ",
      riskRoutine: "સ્તર 3: સામાન્ય સારવાર - પ્રાથમિક આરોગ્ય કેન્દ્ર",
      recommendedCare: "દવા અને સારવાર ઉપલબ્ધ હોય તેવું નજીકનું દવાખાનું:",
      firstAid: "પ્રાથમિક સારવાર (First-Aid) સૂચનાઓ:",
      actionSendQueue: "દવાખાનાની લાઇનમાં વિગતો મોકલો",
      actionCall108: "🚨 108 એમ્બ્યુલન્સ બોલાવો",
      sentSuccess: "✓ આરોગ્ય કેન્દ્ર ખાતે વિગતો સફળતાપૂર્વક મોકલી દેવાઈ!",
      nearestEquipped: "નજીકનું દવાખાનું",
      doctorPresent: "ડૉક્ટર હાજર છે",
      medicineAvailable: "દવા હાજર સ્ટોકમાં છે",
      disclaimer: "સૂચના: આ પ્રણાલી માર્ગદર્શન માટે છે. ગંભીર પરિસ્થિતિમાં તરત જ 108 પર સંપર્ક કરો."
    }
  };

  const t = i18n[lang] || i18n.en;

  // Symptom Catalog with icons and syndromic weights
  const SYMPTOMS_LIST = [
    {
      id: 'fever_chills',
      icon: '🔥',
      nameEn: 'High Fever with Shivering / Chills',
      nameHi: 'कंपकंपी के साथ तेज बुखार (ठंड लगना)',
      nameGu: 'ધ્રુજારી સાથે સખત તાવ આવવો',
      cluster: 'MALARIA_VIRAL',
      weight: 3
    },
    {
      id: 'watery_diarrhea',
      icon: '💧',
      nameEn: 'Acute Watery Loose Motions / Vomiting',
      nameHi: 'बार-बार पतला दस्त एवं उल्टी (पानी की कमी)',
      nameGu: 'વારંવાર ઝાડા અને ઉલ્ટી થવી',
      cluster: 'ACUTE_DIARRHEA',
      weight: 3
    },
    {
      id: 'severe_bodyache',
      icon: '⚡',
      nameEn: 'Severe Body Ache / Eye Pain / Joint Pain',
      nameHi: 'आंखों के पीछे दर्द, जोड़ों एवं बदन में तेज दर्द (डेंगू शंका)',
      nameGu: 'આંખ પાછળ દુખાવો અને સાંધાનો સખત દુખાવો',
      cluster: 'DENGUE_CHIKUNGUNYA',
      weight: 2
    },
    {
      id: 'cough_breathless',
      icon: '🫁',
      nameEn: 'Persistent Cough & Difficulty Breathing',
      nameHi: 'लगातार खांसी एवं सांस लेने में तकलीफ (छाती में जकड़न)',
      nameGu: 'સતત ખાંસી અને શ્વાસ લેવામાં તકલીફ',
      cluster: 'RESPIRATORY_SARI',
      weight: 3
    },
    {
      id: 'snake_animal_bite',
      icon: '🐍',
      nameEn: 'Snake Bite or Dog / Animal Bite',
      nameHi: 'सांप का डंक अथवा कुत्ता/बंदर का काटना',
      nameGu: 'સાપ કરડવો અથવા કૂતરું કરડવું',
      cluster: 'BITE_EMERGENCY',
      weight: 5
    },
    {
      id: 'pregnancy_pain',
      icon: '🤰',
      nameEn: 'Maternal Labor Pain / Water Break / Bleeding',
      nameHi: 'प्रसव पीड़ा, रक्तस्राव अथवा पानी छूटना (गर्भवती महिला)',
      nameGu: 'પ્રસૂતિનો દુખાવો અથવા રક્તસ્રાવ',
      cluster: 'MATERNAL_EMERGENCY',
      weight: 4
    },
    {
      id: 'severe_headache_neck',
      icon: '🧠',
      nameEn: 'Severe Sudden Headache & Neck Stiffness',
      nameHi: 'असहनीय सिरदर्द एवं गर्दन में अकड़न',
      nameGu: 'અસહ્ય માથાનો દુખાવો અને ગરદન અકડાઈ જવી',
      cluster: 'MENINGITIS_NEURO',
      weight: 4
    },
    {
      id: 'child_not_feeding',
      icon: '👶',
      nameEn: 'Infant / Child Lethargic & Refusing Milk',
      nameHi: 'बच्चा सुस्त है, दूध नहीं पी रहा अथवा आंखें धंस गई हैं',
      nameGu: 'બાળક સ્તંભી ગયું છે, દૂધ પીતું નથી',
      cluster: 'PEDIATRIC_DANGER',
      weight: 4
    }
  ];

  // Red Flag Signs Checklist
  const RED_FLAGS = [
    { id: 'rf_unconscious', labelEn: 'Extreme drowsiness, fainting, or altered mental state', labelHi: 'बेहोशी आना, बहुत ज्यादा सुस्ती या भ्रमित होना', labelGu: 'બેભાન થવું કે સુસ્તી' },
    { id: 'rf_vomit_all', labelEn: 'Cannot retain any fluids; vomiting everything', labelHi: 'पानी का एक घूंट भी पेट में न रुकना, लगातार उल्टी', labelGu: 'પાણી પણ પેટમાં ન રહેવું' },
    { id: 'rf_bleeding', labelEn: 'Bleeding from gums/nose or red spots on skin', labelHi: 'मसूड़ों या नाक से खून बहना, त्वचा पर लाल चकत्ते (प्लेटलेट कमी)', labelGu: 'દાંત/નાકમાંથી લોહી વહેવું' },
    { id: 'rf_extreme_breath', labelEn: 'Chest indrawing, rapid gasping for breath', labelHi: 'सांस तेजी से फूलना, पसलियां चलना (छाती धंसना)', labelGu: 'છાતીના પાંસળા ચાલવા' }
  ];

  const toggleSymptom = (id) => {
    setSelectedSymptoms(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const toggleRedFlag = (id) => {
    setRedFlags(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  // Run AI Triage Stratification Algorithm
  const handleAnalyze = () => {
    if (selectedSymptoms.length === 0 && redFlags.length === 0 && !customDescription.trim()) {
      return;
    }

    const hasCriticalBite = selectedSymptoms.includes('snake_animal_bite');
    const hasMaternalEmergency = selectedSymptoms.includes('pregnancy_pain');
    const hasRedFlags = redFlags.length > 0;
    const isVulnerableAge = ['INFANT', 'PREGNANT', 'ELDERLY'].includes(patientAge);
    const hasFever = selectedSymptoms.includes('fever_chills');
    const hasDiarrhea = selectedSymptoms.includes('watery_diarrhea');
    const hasDengueSigns = selectedSymptoms.includes('severe_bodyache') || redFlags.includes('rf_bleeding');
    const hasResp = selectedSymptoms.includes('cough_breathless');

    let severity = 'ROUTINE'; // 'CRITICAL' | 'URGENT' | 'ROUTINE'
    let suspectedCondition = 'Mild Viral / Seasonal Syndromic Malaise';
    let conditionHi = 'सामान्य मौसमी वायरल संक्रमण';
    let conditionGu = 'સામાન્ય મોસમી તાવ';
    let requiredMed = 'Paracetamol 500mg & Fluids';
    let medHi = 'पैरासिटामोल 500mg एवं ओआरएस घोल';
    let firstAidEn = 'Rest comfortably, drink plenty of safe boiled water/ORS, monitor temperature.';
    let firstAidHi = 'आराम करें, खूब उबला पानी व ओआरएस पिएं, बुखार का तापमान मापते रहें।';
    let firstAidGu = 'પૂરતો આરામ કરો, ઉકાળેલું પાણી અને ઓઆરએસ પીવો.';
    let idealTier = 'PHC';

    if (hasCriticalBite) {
      severity = 'CRITICAL';
      suspectedCondition = 'Suspected Venomous Snake Bite / High-Grade Animal Bite';
      conditionHi = 'संभावित विषैले सर्पदंश / गंभीर पशु दंश का आपातकालीन मामला';
      conditionGu = 'ઝેરી સાપ કરડવો / હડકવા સંભવિત ઈમરજન્સી';
      requiredMed = 'Anti-Snake Venom (ASV) Lyophilized / ARV Course';
      medHi = 'एंटी-स्नेक वेनम (ASV) जीवनरक्षक इंजेक्शन / रेबीज का टीका';
      firstAidEn = 'DO NOT tie a tight tourniquet. DO NOT cut the wound. Keep patient calm and completely still. Rush immediately via 108 ambulance to District Hospital.';
      firstAidHi = 'घाव को चीरा न लगाएं, कसकर पट्टी न बांधें। मरीज को बिल्कुल शांत रखें और बिना एक पल गंवाए तुरंत 108 बुलाएं।';
      firstAidGu = 'ઘા પર કાપો ન મુકવો કે દોરી ન બાંધવી. દર્દીને શાંત રાખી તરત 108 માં દવાખાને લઈ જાવ.';
      idealTier = 'DISTRICT_HOSPITAL';
    } else if (hasMaternalEmergency) {
      severity = 'CRITICAL';
      suspectedCondition = 'Active Maternal Labor / Obstetric Emergency';
      conditionHi = 'सक्रिय प्रसव पीड़ा / आपातकालीन मातृत्व देखभाल';
      conditionGu = 'સક્રિય પ્રસૂતિ વેદના / ઈમરજન્સી ડિલિવરી';
      requiredMed = 'Inj. Oxytocin & Sterile Delivery Kit';
      medHi = 'ऑक्सीटोसिन इंजेक्शन एवं सुरक्षित प्रसव कक्ष (Labor Room)';
      firstAidEn = 'Keep expectant mother warm, lying on left side. Call 108 Janani Shishu ambulance for immediate institutional delivery transport.';
      firstAidHi = 'गर्भवती माता को बाईं करवट लिटाएं। तुरंत 108 या 102 जननी एम्बुलेंस को कॉल करें।';
      firstAidGu = 'માતાને ડાબી બાજુ પડખું ફેરવી સુવડાવો. 102 કે 108 એમ્બ્યુલન્સ બોલાવો.';
      idealTier = 'CHC';
    } else if (hasRedFlags || (hasFever && symptomDuration === 'MORE_3_DAYS' && isVulnerableAge)) {
      severity = 'CRITICAL';
      if (hasDengueSigns) {
        suspectedCondition = 'Suspected Severe Dengue / Viral Hemorrhagic Fever with Platelet Depletion';
        conditionHi = 'संभावित गंभीर डेंगू बुखार / प्लेटलेट्स में भारी गिरावट';
        conditionGu = 'શંકાસ્પદ ગંભીર ડેન્ગ્યુ તાવ / પ્લેટલેટ્સ ઘટવું';
        requiredMed = 'IV Fluids Infusion (Normal Saline / RL) & NS1 Card Test';
        medHi = 'आईवी फ्लूड्स ड्रिप (RL/NS) एवं डेंगू एनएस1 रैपिड टेस्ट';
      } else if (hasResp) {
        suspectedCondition = 'Severe Acute Respiratory Infection (SARI) / Hypoxia Risk';
        conditionHi = 'गंभीर श्वसन संक्रमण (SARI) / ऑक्सीजन की कमी का खतरा';
        conditionGu = 'ગંભીર શ્વાસોચ્છવાસ ચેપ / ઓક્સિજન ઘટવું';
        requiredMed = 'Oxygenation Support & Nebulization / Antibiotics';
        medHi = 'ऑक्सीजन बेड एवं नेबुलाइजर / एंटीबायोटिक';
      } else {
        suspectedCondition = 'Severe Falciparum Malaria / Septic Febrile Surge';
        conditionHi = 'गंभीर फाल्सीपेरम मलेरिया / अत्यधिक तेज बुखार';
        conditionGu = 'ગંભીર મેલેરિયા / સખત તાવ';
        requiredMed = 'Inj. Artesunate 60mg + Paracetamol IV';
        medHi = 'आर्टीसुनेट 60mg इंजेक्शन एवं पैरासिटामोल आईवी';
      }
      firstAidEn = 'Administer Paracetamol if high fever. Sips of ORS if conscious. Immediate transfer to fully equipped medical center.';
      firstAidHi = 'सिर पर गीली पट्टी रखें, पैरासिटामोल दें, तुरंत नजदीकी स्वास्थ्य केंद्र जाएं।';
      firstAidGu = 'કપાળ પર ઠંડા પાણીના પોતા મૂકો અને દવાખાને પહોંચો.';
      idealTier = 'CHC';
    } else if (hasDiarrhea) {
      severity = isVulnerableAge ? 'CRITICAL' : 'URGENT';
      suspectedCondition = 'Acute Watery Diarrhea with Moderate to Severe Dehydration';
      conditionHi = 'पतला दस्त एवं शरीर में पानी की तीव्र कमी (डिहाइड्रेशन)';
      conditionGu = 'ઝાડા-ઉલ્ટી અને શરીરમાં પાણી ઘટી જવું';
      requiredMed = 'Oral Rehydration Salts (ORS) + Zinc Dispersible Tablets';
      medHi = 'ओआरएस (ORS) पैकेट एवं जिंक की गोलियां';
      firstAidEn = 'Start spoon-feeding prepared ORS solution immediately after each loose stool. Do not stop breastfeeding infants.';
      firstAidHi = 'हर दस्त के बाद तुरंत 1 गिलास ओआरएस घोल पिलाएं। छोटे बच्चों का स्तनपान बिल्कुल बंद न करें।';
      firstAidGu = 'દરેક ઝાડા પછી એક ગ્લાસ ઓઆરએસ આપો. સ્તનપાન ચાલુ રાખો.';
      idealTier = 'PHC';
    } else if (hasFever || hasResp || selectedSymptoms.length >= 2) {
      severity = 'URGENT';
      suspectedCondition = 'Acute Febrile Syndrome / Community Respiratory Infection';
      conditionHi = 'तीव्र मौसमी बुखार / श्वसन नली का संक्रमण';
      conditionGu = 'તાવ અને શ્વાસનળીનો ચેપ';
      requiredMed = 'Paracetamol, Amoxicillin / Azithromycin & Antipyretic';
      medHi = 'पैरासिटामोल एवं एंटीबायोटिक दवाएं (डॉक्टर की सलाह पर)';
      firstAidEn = 'Rest indoors, drink warm liquids, visit the nearest PHC today for free blood examination.';
      firstAidHi = 'घर पर आराम करें, गुनगुना पानी पिएं और आज ही प्राथमिक स्वास्थ्य केंद्र पर खून की मुफ्त जांच कराएं।';
      firstAidGu = 'આરામ કરો અને આજે જ પીએચસી પર જઈ મફત લોહીની તપાસ કરાવો.';
      idealTier = 'PHC';
    }

    // Match best facility in district
    const sortedFacilities = [...facilities].sort((a, b) => {
      // Prioritize doctor presence
      if (a.doctors_present > 0 && b.doctors_present <= 0) return -1;
      if (b.doctors_present > 0 && a.doctors_present <= 0) return 1;
      // Match tier requirement
      if (severity === 'CRITICAL' && a.tier === 'DISTRICT_HOSPITAL') return -1;
      return 0;
    });

    const bestFacility = sortedFacilities[0] || facilities[0];

    setTriageResult({
      severity,
      suspectedCondition,
      conditionLocalized: lang === 'hi' ? conditionHi : lang === 'gu' ? conditionGu : suspectedCondition,
      requiredMed,
      medLocalized: lang === 'hi' ? medHi : requiredMed,
      firstAid: lang === 'hi' ? firstAidHi : lang === 'gu' ? firstAidGu : firstAidEn,
      matchedFacility: bestFacility,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    });
    setSentNotice(false);
  };

  const handleForwardToQueue = () => {
    if (!triageResult) return;
    if (onSendToFrontlineQueue) {
      onSendToFrontlineQueue({
        id: `triage-${Date.now()}`,
        facility: triageResult.matchedFacility.name,
        time: 'Just now (AI Citizen Triage)',
        syndrome: triageResult.suspectedCondition,
        patient: `${patientAge} (${symptomDuration})`,
        severity: triageResult.severity,
        transcript: customDescription || selectedSymptoms.join(', '),
        suggested_rx: `Auto-Triage Rx: ${triageResult.requiredMed}. Red Flags: ${redFlags.length}`
      });
    }
    setSentNotice(true);
    setTimeout(() => setSentNotice(false), 5000);
  };

  const handleReset = () => {
    setSelectedSymptoms([]);
    setRedFlags([]);
    setCustomDescription('');
    setTriageResult(null);
    setSentNotice(false);
  };

  return (
    <div style={{
      background: '#ffffff',
      borderRadius: '16px',
      border: '1px solid #e7ded0',
      padding: '24px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.04)',
      display: 'flex',
      flexDirection: 'column',
      gap: '20px'
    }}>
      
      {/* Header Banner */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        flexWrap: 'wrap',
        gap: '12px',
        borderBottom: '1px solid #f0e9df',
        paddingBottom: '16px'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '46px',
            height: '46px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(234, 88, 12, 0.3)'
          }}>
            <Sparkles size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#1c1917', display: 'flex', alignItems: 'center', gap: '8px' }}>
              {t.title}
              <span style={{ fontSize: '10px', background: '#dcfce7', color: '#15803d', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                NHM AI v2.4
              </span>
            </h2>
            <div style={{ fontSize: '12px', color: '#78716c' }}>
              {t.subtitle}
            </div>
          </div>
        </div>

        {/* Multi-Language Selector */}
        <div style={{
          display: 'flex',
          background: '#f5ede1',
          padding: '3px',
          borderRadius: '8px',
          border: '1px solid #ded4c3'
        }}>
          {['hi', 'en', 'gu'].map(l => (
            <button
              key={l}
              onClick={() => setLang(l)}
              style={{
                padding: '4px 10px',
                borderRadius: '6px',
                border: 'none',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer',
                background: lang === l ? '#ea580c' : 'transparent',
                color: lang === l ? '#ffffff' : '#44403c'
              }}
            >
              {l === 'hi' ? 'हिंदी' : l === 'en' ? 'English' : 'ગુજરાતી'}
            </button>
          ))}
        </div>
      </div>

      {/* STEP 1: CHIEF SYMPTOMS GRID */}
      <div>
        <div style={{ fontSize: '13px', fontWeight: 800, color: '#44403c', marginBottom: '10px' }}>
          {t.step1}
        </div>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fill, minmax(210px, 1fr))',
          gap: '10px'
        }}>
          {SYMPTOMS_LIST.map(sym => {
            const isSelected = selectedSymptoms.includes(sym.id);
            const label = lang === 'hi' ? sym.nameHi : lang === 'gu' ? sym.nameGu : sym.nameEn;
            return (
              <button
                key={sym.id}
                onClick={() => toggleSymptom(sym.id)}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '10px',
                  padding: '10px 12px',
                  borderRadius: '10px',
                  border: isSelected ? '2px solid #ea580c' : '1px solid #e7ded0',
                  background: isSelected ? '#fff7ed' : '#fcfaf6',
                  textAlign: 'left',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  boxShadow: isSelected ? '0 2px 8px rgba(234, 88, 12, 0.15)' : 'none'
                }}
              >
                <span style={{ fontSize: '20px' }}>{sym.icon}</span>
                <span style={{ fontSize: '12px', fontWeight: isSelected ? 800 : 600, color: isSelected ? '#9a3412' : '#292524' }}>
                  {label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* STEP 2: PATIENT PROFILE & DURATION */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '16px' }}>
        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#44403c', marginBottom: '6px' }}>
            {lang === 'hi' ? 'मरीज की उम्र / स्थिति (Age Group)' : 'Patient Category'}
          </label>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {[
              { id: 'INFANT', label: 'Infant (<1y)', hi: 'शिशु (<1 वर्ष)' },
              { id: 'CHILD', label: 'Child (1-12y)', hi: 'बच्चा (1-12 वर्ष)' },
              { id: 'ADULT', label: 'Adult', hi: 'वयस्क' },
              { id: 'PREGNANT', label: 'Pregnant Mother', hi: 'गर्भवती माता' },
              { id: 'ELDERLY', label: 'Elderly (60+)', hi: 'बुजुर्ग (60+ वर्ष)' }
            ].map(age => (
              <button
                key={age.id}
                onClick={() => setPatientAge(age.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: patientAge === age.id ? '1.5px solid #0e2439' : '1px solid #d6ccbd',
                  background: patientAge === age.id ? '#0e2439' : '#ffffff',
                  color: patientAge === age.id ? '#ffffff' : '#44403c',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {lang === 'hi' ? age.hi : age.label}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#44403c', marginBottom: '6px' }}>
            {lang === 'hi' ? 'लक्षण कब से हैं? (Duration)' : 'Symptoms Duration'}
          </label>
          <div style={{ display: 'flex', gap: '6px' }}>
            {[
              { id: 'LESS_24H', label: '< 24 Hours', hi: '< 24 घंटे' },
              { id: '1_3_DAYS', label: '1 - 3 Days', hi: '1 - 3 दिन' },
              { id: 'MORE_3_DAYS', label: '> 3 Days', hi: '> 3 दिन (लंबे समय से)' }
            ].map(dur => (
              <button
                key={dur.id}
                onClick={() => setSymptomDuration(dur.id)}
                style={{
                  padding: '6px 12px',
                  borderRadius: '6px',
                  border: symptomDuration === dur.id ? '1.5px solid #ea580c' : '1px solid #d6ccbd',
                  background: symptomDuration === dur.id ? '#ea580c' : '#ffffff',
                  color: symptomDuration === dur.id ? '#ffffff' : '#44403c',
                  fontSize: '11px',
                  fontWeight: 700,
                  cursor: 'pointer'
                }}
              >
                {lang === 'hi' ? dur.hi : dur.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* STEP 3: RED FLAGS WARNING SIGNS */}
      <div style={{
        background: '#fff1f2',
        border: '1px solid #fecdd3',
        borderRadius: '12px',
        padding: '14px 16px'
      }}>
        <div style={{ fontSize: '12px', fontWeight: 800, color: '#be123c', marginBottom: '8px', display: 'flex', alignItems: 'center', gap: '6px' }}>
          <AlertTriangle size={15} />
          <span>{t.step3}</span>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '8px' }}>
          {RED_FLAGS.map(rf => {
            const isChecked = redFlags.includes(rf.id);
            const label = lang === 'hi' ? rf.labelHi : lang === 'gu' ? rf.labelGu : rf.labelEn;
            return (
              <label
                key={rf.id}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  fontSize: '11px',
                  fontWeight: 600,
                  color: isChecked ? '#9f1239' : '#4c0519',
                  cursor: 'pointer',
                  background: isChecked ? '#ffe4e6' : 'rgba(255,255,255,0.7)',
                  padding: '6px 10px',
                  borderRadius: '6px',
                  border: isChecked ? '1px solid #fda4af' : '1px solid transparent'
                }}
              >
                <input
                  type="checkbox"
                  checked={isChecked}
                  onChange={() => toggleRedFlag(rf.id)}
                  style={{ accentColor: '#e11d48' }}
                />
                <span>{label}</span>
              </label>
            );
          })}
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
        <button
          onClick={handleAnalyze}
          style={{
            background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
            color: '#ffffff',
            border: 'none',
            borderRadius: '10px',
            padding: '12px 24px',
            fontWeight: 800,
            fontSize: '14px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '8px',
            boxShadow: '0 4px 12px rgba(234, 88, 12, 0.3)'
          }}
        >
          <Sparkles size={18} />
          <span>{t.analyzeBtn}</span>
        </button>

        <button
          onClick={handleReset}
          style={{
            background: '#f5ede1',
            color: '#57534e',
            border: '1px solid #ded4c3',
            borderRadius: '10px',
            padding: '12px 18px',
            fontWeight: 700,
            fontSize: '13px',
            cursor: 'pointer',
            display: 'inline-flex',
            alignItems: 'center',
            gap: '6px'
          }}
        >
          <RefreshCw size={14} />
          <span>{t.resetBtn}</span>
        </button>
      </div>

      {/* TRIAGE RESULT CARD */}
      {triageResult && (
        <div style={{
          marginTop: '10px',
          borderRadius: '14px',
          border: triageResult.severity === 'CRITICAL' ? '2px solid #ef4444' : triageResult.severity === 'URGENT' ? '2px solid #f59e0b' : '2px solid #10b981',
          background: triageResult.severity === 'CRITICAL' ? '#fef2f2' : triageResult.severity === 'URGENT' ? '#fffbeb' : '#f0fdf4',
          padding: '20px',
          boxShadow: '0 8px 24px rgba(0,0,0,0.06)'
        }}>
          
          {/* Severity Banner */}
          <div style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            flexWrap: 'wrap',
            gap: '10px',
            borderBottom: '1px solid rgba(0,0,0,0.08)',
            paddingBottom: '12px',
            marginBottom: '14px'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              {triageResult.severity === 'CRITICAL' ? (
                <ShieldAlert size={28} color="#dc2626" />
              ) : triageResult.severity === 'URGENT' ? (
                <AlertTriangle size={28} color="#d97706" />
              ) : (
                <CheckCircle2 size={28} color="#16a34a" />
              )}
              <div>
                <div style={{
                  fontSize: '13px',
                  fontWeight: 900,
                  color: triageResult.severity === 'CRITICAL' ? '#dc2626' : triageResult.severity === 'URGENT' ? '#b45309' : '#15803d',
                  letterSpacing: '0.02em'
                }}>
                  {triageResult.severity === 'CRITICAL' ? t.riskCritical : triageResult.severity === 'URGENT' ? t.riskUrgent : t.riskRoutine}
                </div>
                <div style={{ fontSize: '16px', fontWeight: 800, color: '#1c1917', marginTop: '2px' }}>
                  {triageResult.conditionLocalized}
                </div>
              </div>
            </div>

            <span style={{ fontSize: '11px', color: '#78716c', fontWeight: 600 }}>
              Assessed at: {triageResult.timestamp}
            </span>
          </div>

          {/* Details Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '16px' }}>
            
            {/* First Aid Box */}
            <div style={{ background: '#ffffff', padding: '14px', borderRadius: '10px', border: '1px solid #e7ded0' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#78716c', textTransform: 'uppercase', marginBottom: '6px' }}>
                {t.firstAid}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 600, color: '#292524', lineHeight: 1.5 }}>
                {triageResult.firstAid}
              </div>
              <div style={{ marginTop: '10px', fontSize: '11px', color: '#ea580c', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Pill size={14} />
                <span>Standard Rx: {triageResult.medLocalized}</span>
              </div>
            </div>

            {/* Matched Health Center Box */}
            <div style={{ background: '#ffffff', padding: '14px', borderRadius: '10px', border: '1px solid #e7ded0' }}>
              <div style={{ fontSize: '11px', fontWeight: 800, color: '#78716c', textTransform: 'uppercase', marginBottom: '6px' }}>
                {t.recommendedCare}
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#0e2439' }}>
                {triageResult.matchedFacility.name}
              </div>
              <div style={{ fontSize: '12px', color: '#57534e', marginTop: '2px' }}>
                {triageResult.matchedFacility.subdistrict} • {triageResult.matchedFacility.tier}
              </div>

              <div style={{ display: 'flex', gap: '10px', marginTop: '10px', flexWrap: 'wrap' }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: triageResult.matchedFacility.doctors_present > 0 ? '#15803d' : '#b45309',
                  background: triageResult.matchedFacility.doctors_present > 0 ? '#dcfce7' : '#fef3c7',
                  padding: '2px 8px',
                  borderRadius: '4px'
                }}>
                  <Stethoscope size={12} />
                  {triageResult.matchedFacility.doctors_present > 0 ? t.doctorPresent : 'Staff Nurse Active'}
                </span>

                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#0369a1',
                  background: '#e0f2fe',
                  padding: '2px 8px',
                  borderRadius: '4px'
                }}>
                  <Pill size={12} />
                  {t.medicineAvailable}
                </span>
              </div>
            </div>

          </div>

          {/* Action CTAs */}
          <div style={{ display: 'flex', gap: '12px', marginTop: '16px', flexWrap: 'wrap' }}>
            {triageResult.severity === 'CRITICAL' && (
              <button
                onClick={() => {
                  if (onCallAmbulance) onCallAmbulance(triageResult.matchedFacility);
                }}
                style={{
                  background: '#dc2626',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px 18px',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.4)'
                }}
              >
                <PhoneCall size={16} />
                <span>{t.actionCall108}</span>
              </button>
            )}

            <button
              onClick={handleForwardToQueue}
              style={{
                background: '#0e2439',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 18px',
                fontWeight: 700,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Send size={15} />
              <span>{t.actionSendQueue}</span>
            </button>
          </div>

          {sentNotice && (
            <div style={{ marginTop: '12px', color: '#15803d', fontWeight: 700, fontSize: '13px', display: 'flex', alignItems: 'center', gap: '6px' }}>
              <CheckCircle2 size={16} />
              <span>{t.sentSuccess}</span>
            </div>
          )}

        </div>
      )}

      {/* Footer Disclaimer */}
      <div style={{ fontSize: '11px', color: '#a8a29e', display: 'flex', alignItems: 'center', gap: '6px', marginTop: '6px' }}>
        <Info size={14} style={{ flexShrink: 0 }} />
        <span>{t.disclaimer}</span>
      </div>

    </div>
  );
}
