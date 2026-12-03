import React, { useState } from 'react';
import { 
  FileText, AlertTriangle, ShieldCheck, CheckCircle2, 
  Clock, Search, UserCheck, MessageSquare, Send, 
  MapPin, Phone, Building2, Filter, ChevronRight, Eye, Sparkles
} from 'lucide-react';

export const INITIAL_GRIEVANCES = [
  {
    ticketId: "DEV-GRV-2026-0819",
    category: "DOCTOR_ABSENTEEISM",
    facilityId: "fac-phc-03",
    facilityName: "PHC Khedbrahma",
    subdistrict: "Khedbrahma Block",
    complainantName: "Mohanbhai Patel",
    complainantPhone: "+91 98251 12345",
    isAnonymous: false,
    description: "Visited PHC Khedbrahma at 10:30 AM for severe fever; no Medical Officer was present in OPD. Only pharmacist was giving general tablets.",
    reportedAt: "Today, 09:45 AM",
    status: "INVESTIGATION_ONGOING", // 'SUBMITTED' | 'ASSIGNED' | 'INVESTIGATION_ONGOING' | 'RESOLVED'
    assignedOfficer: "Dr. Sunita Rao (Block Health Officer)",
    resolutionRemarks: "Tele-triage verified doctor on approved leave. Reliever MO from CHC Kadana instructed to report by 1:00 PM."
  },
  {
    ticketId: "DEV-GRV-2026-0814",
    category: "MEDICINE_STOCKOUT",
    facilityId: "fac-phc-02",
    facilityName: "PHC Tintoi",
    subdistrict: "Kadana Block",
    complainantName: "Anonymous Citizen",
    complainantPhone: "Protected",
    isAnonymous: true,
    description: "Told that injectable Artesunate for malaria is completely out of stock. Prescribed to buy from private medical shop outside.",
    reportedAt: "Yesterday, 04:15 PM",
    status: "RESOLVED",
    assignedOfficer: "Chief Pharmacist Devgadh District",
    resolutionRemarks: "DHO authorized emergency deadhead redistribution dispatch #DISP-KAD-TIN-04. 100 vials Artesunate delivered free to PHC Tintoi."
  },
  {
    ticketId: "DEV-GRV-2026-0808",
    category: "AMBULANCE_DELAY",
    facilityId: "fac-phc-01",
    facilityName: "PHC Meghraj",
    subdistrict: "Kadana Block",
    complainantName: "Ramesh Baria",
    complainantPhone: "+91 98254 98765",
    isAnonymous: false,
    description: "108 ambulance took 48 minutes to arrive at village for acute dehydration case due to mud road during heavy rain.",
    reportedAt: "2 days ago, 11:20 AM",
    status: "RESOLVED",
    assignedOfficer: "108 District Operations Coordinator",
    resolutionRemarks: "Route re-assigned via state highway bypass. Second standby unit deployed at CHC Kadana during peak monsoon."
  }
];

export default function GrievanceManagement({ 
  facilities = [],
  onGrievanceCreated,
  onResolveGrievance,
  isOfficerMode = false,
  currentLang = 'hi'
}) {
  const [grievances, setGrievances] = useState(INITIAL_GRIEVANCES);
  const [activeTab, setActiveTab] = useState(isOfficerMode ? 'REVIEW' : 'FILE'); // 'FILE' | 'TRACK' | 'REVIEW'
  const [searchTicket, setSearchTicket] = useState('');
  const [trackedGrievance, setTrackedGrievance] = useState(null);
  const [filterCategory, setFilterCategory] = useState('ALL');

  // Form states
  const [category, setCategory] = useState('DOCTOR_ABSENTEEISM');
  const [facilityId, setFacilityId] = useState(facilities[0]?.facility_id || 'fac-phc-01');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [description, setDescription] = useState('');
  const [submittedTicket, setSubmittedTicket] = useState(null);

  // Categories list
  const CATEGORIES = [
    { id: 'DOCTOR_ABSENTEEISM', labelEn: 'Doctor / Medical Officer Absent During OPD Hours', labelHi: 'ओपीडी समय में डॉक्टर/स्टाफ अनुपस्थित' },
    { id: 'MEDICINE_STOCKOUT', labelEn: 'Free Medicine Not Given / Charged for Free NHM Drug', labelHi: 'मुफ्त दवा नहीं मिली / बाहर से खरीदने को कहा गया' },
    { id: 'AMBULANCE_DELAY', labelEn: '108 / 102 Emergency Ambulance Delayed or Denied', labelHi: '108/102 एम्बुलेंस में अत्यधिक देरी या मनाही' },
    { id: 'FACILITY_LOCKED', labelEn: 'Subcentre / PHC Found Locked or Closed', labelHi: 'स्वास्थ्य उपकेंद्र / पीएचसी बंद या ताला लगा पाया गया' },
    { id: 'WATER_CONTAMINATION', labelEn: 'Contaminated Water / Sudden Village Fever Outbreak', labelHi: 'पीने का पानी दूषित / गांव में बुखार का प्रकोप' }
  ];

  const handleFileGrievance = (e) => {
    e.preventDefault();
    if (!description.trim()) return;

    const selectedFacility = facilities.find(f => f.facility_id === facilityId) || facilities[0];
    const ticketId = `DEV-GRV-2026-${Math.floor(1000 + Math.random() * 9000)}`;

    const newGrievance = {
      ticketId,
      category,
      facilityId: selectedFacility.facility_id,
      facilityName: selectedFacility.name,
      subdistrict: selectedFacility.subdistrict,
      complainantName: isAnonymous ? 'Anonymous Citizen' : name.trim() || 'Citizen',
      complainantPhone: isAnonymous ? 'Protected' : phone.trim() || 'Not Provided',
      isAnonymous,
      description: description.trim(),
      reportedAt: 'Just now (Online Registration)',
      status: 'SUBMITTED',
      assignedOfficer: 'District Grievance Redressal Cell (DHO)',
      resolutionRemarks: 'Logged on National Health Portal. Field inspection scheduled within 24 hours.'
    };

    setGrievances(prev => [newGrievance, ...prev]);
    setSubmittedTicket(newGrievance);
    setDescription('');
    setName('');
    setPhone('');

    if (onGrievanceCreated) {
      onGrievanceCreated(newGrievance);
    }
  };

  const handleSearchTrack = () => {
    const q = searchTicket.trim().toUpperCase();
    if (!q) return;
    const found = grievances.find(g => g.ticketId.toUpperCase() === q || g.ticketId.includes(q));
    setTrackedGrievance(found || 'NOT_FOUND');
  };

  const handleResolve = (ticketId) => {
    setGrievances(prev => prev.map(g => {
      if (g.ticketId === ticketId) {
        return {
          ...g,
          status: 'RESOLVED',
          resolutionRemarks: 'Remedial action taken by DHO. Stock replenished / Staff reprimanded.'
        };
      }
      return g;
    }));

    if (onResolveGrievance) {
      onResolveGrievance(ticketId);
    }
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
            background: 'linear-gradient(135deg, #1e3a8a 0%, #172554 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(30, 58, 138, 0.3)'
          }}>
            <FileText size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#1c1917', display: 'flex', alignItems: 'center', gap: '8px' }}>
              Public Health Grievance & Citizen Quality Cell
              <span style={{ fontSize: '10px', background: '#dbeafe', color: '#1d4ed8', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                NHM 24x7 Redressal
              </span>
            </h2>
            <div style={{ fontSize: '12px', color: '#78716c' }}>
              File complaints about doctor absence, medicine shortages, or ambulance delays with guaranteed time-bound redressal.
            </div>
          </div>
        </div>

        {/* Tab Controls */}
        <div style={{
          display: 'flex',
          background: '#f5ede1',
          padding: '4px',
          borderRadius: '10px',
          border: '1px solid #ded4c3'
        }}>
          <button
            onClick={() => setActiveTab('FILE')}
            style={{
              padding: '6px 14px',
              borderRadius: '7px',
              border: 'none',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeTab === 'FILE' ? '#ea580c' : 'transparent',
              color: activeTab === 'FILE' ? '#ffffff' : '#44403c'
            }}
          >
            ✍️ File Grievance
          </button>

          <button
            onClick={() => setActiveTab('TRACK')}
            style={{
              padding: '6px 14px',
              borderRadius: '7px',
              border: 'none',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeTab === 'TRACK' ? '#ea580c' : 'transparent',
              color: activeTab === 'TRACK' ? '#ffffff' : '#44403c'
            }}
          >
            🔍 Track Status
          </button>

          <button
            onClick={() => setActiveTab('REVIEW')}
            style={{
              padding: '6px 14px',
              borderRadius: '7px',
              border: 'none',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer',
              background: activeTab === 'REVIEW' ? '#0e2439' : 'transparent',
              color: activeTab === 'REVIEW' ? '#ffffff' : '#44403c'
            }}
          >
            📋 District Log ({grievances.length})
          </button>
        </div>
      </div>

      {/* TAB 1: FILE GRIEVANCE FORM */}
      {activeTab === 'FILE' && (
        <div>
          {submittedTicket ? (
            <div style={{
              background: '#f0fdf4',
              borderRadius: '14px',
              border: '2px solid #22c55e',
              padding: '24px',
              textAlign: 'center',
              boxShadow: '0 4px 14px rgba(34, 197, 94, 0.15)'
            }}>
              <CheckCircle2 size={44} color="#15803d" style={{ margin: '0 auto 12px' }} />
              <h3 style={{ fontSize: '18px', fontWeight: 800, color: '#166534', marginBottom: '4px' }}>
                Grievance Registered Successfully!
              </h3>
              <p style={{ fontSize: '13px', color: '#14532d', marginBottom: '16px' }}>
                Your formal complaint has been forwarded to the District Health Officer (DHO) and Block Medical Officer for prompt action.
              </p>

              <div style={{
                background: '#ffffff',
                border: '1px dashed #86efac',
                padding: '16px',
                borderRadius: '10px',
                maxWidth: '440px',
                margin: '0 auto 18px',
                textAlign: 'left'
              }}>
                <div style={{ fontSize: '11px', color: '#78716c', fontWeight: 700 }}>GRIEVANCE TICKET NUMBER</div>
                <div className="mono" style={{ fontSize: '20px', fontWeight: 900, color: '#0e2439', marginTop: '2px' }}>
                  {submittedTicket.ticketId}
                </div>
                <div style={{ fontSize: '12px', color: '#44403c', marginTop: '8px' }}>
                  <strong>Facility:</strong> {submittedTicket.facilityName}
                </div>
                <div style={{ fontSize: '12px', color: '#44403c', marginTop: '2px' }}>
                  <strong>Category:</strong> {submittedTicket.category}
                </div>
                <div style={{ fontSize: '12px', color: '#15803d', marginTop: '6px', fontWeight: 700 }}>
                  ✓ SMS confirmation sent to registered mobile number.
                </div>
              </div>

              <div style={{ display: 'flex', gap: '10px', justifyContent: 'center' }}>
                <button
                  onClick={() => {
                    setSubmittedTicket(null);
                    setSearchTicket(submittedTicket.ticketId);
                    setActiveTab('TRACK');
                    setTrackedGrievance(submittedTicket);
                  }}
                  style={{
                    background: '#0e2439',
                    color: '#ffffff',
                    border: 'none',
                    padding: '10px 18px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Track Grievance Status Now
                </button>

                <button
                  onClick={() => setSubmittedTicket(null)}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #d6ccbd',
                    color: '#44403c',
                    padding: '10px 16px',
                    borderRadius: '8px',
                    fontWeight: 700,
                    fontSize: '13px',
                    cursor: 'pointer'
                  }}
                >
                  Submit Another Grievance
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleFileGrievance} style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* Category Selector */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#44403c', marginBottom: '6px' }}>
                  Select Grievance Category / शिकायत का प्रकार
                </label>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '8px' }}>
                  {CATEGORIES.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategory(cat.id)}
                      style={{
                        padding: '10px 12px',
                        borderRadius: '8px',
                        border: category === cat.id ? '2px solid #ea580c' : '1px solid #e7ded0',
                        background: category === cat.id ? '#fff7ed' : '#fcfaf6',
                        textAlign: 'left',
                        cursor: 'pointer',
                        fontSize: '12px',
                        fontWeight: category === cat.id ? 800 : 600,
                        color: category === cat.id ? '#9a3412' : '#292524'
                      }}
                    >
                      {cat.labelHi}
                      <div style={{ fontSize: '10px', color: '#78716c', marginTop: '2px' }}>
                        {cat.labelEn}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Facility Selector */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '14px' }}>
                <div>
                  <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#44403c', marginBottom: '6px' }}>
                    Affected Government Health Centre / संबंधित अस्पताल
                  </label>
                  <select
                    value={facilityId}
                    onChange={(e) => setFacilityId(e.target.value)}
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
                    {facilities.map(f => (
                      <option key={f.facility_id} value={f.facility_id}>
                        {f.name} ({f.subdistrict})
                      </option>
                    ))}
                  </select>
                </div>

                {/* Complainant Info */}
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                    <label style={{ fontSize: '12px', fontWeight: 800, color: '#44403c' }}>
                      Your Contact Info (Optional)
                    </label>
                    <label style={{ fontSize: '11px', color: '#ea580c', fontWeight: 700, cursor: 'pointer', display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <input
                        type="checkbox"
                        checked={isAnonymous}
                        onChange={(e) => setIsAnonymous(e.target.checked)}
                        style={{ accentColor: '#ea580c' }}
                      />
                      <span>File Anonymously</span>
                    </label>
                  </div>

                  {!isAnonymous && (
                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '8px' }}>
                      <input
                        type="text"
                        placeholder="Your Full Name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: '1px solid #d6ccbd',
                          fontSize: '12px'
                        }}
                      />
                      <input
                        type="tel"
                        placeholder="Mobile for SMS Updates"
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        style={{
                          padding: '10px 12px',
                          borderRadius: '8px',
                          border: '1px solid #d6ccbd',
                          fontSize: '12px'
                        }}
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Detailed Description */}
              <div>
                <label style={{ display: 'block', fontSize: '12px', fontWeight: 800, color: '#44403c', marginBottom: '6px' }}>
                  Incident Description & Details / शिकायत का पूरा विवरण
                </label>
                <textarea
                  rows={4}
                  placeholder="Please state what happened, time of visit, staff involved, or any urgent patient hardship..."
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  required
                  style={{
                    width: '100%',
                    padding: '12px',
                    borderRadius: '8px',
                    border: '1px solid #d6ccbd',
                    fontSize: '13px',
                    fontFamily: 'inherit',
                    lineHeight: 1.5,
                    resize: 'vertical'
                  }}
                />
              </div>

              {/* Submit CTA */}
              <button
                type="submit"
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
                  justifyContent: 'center',
                  gap: '8px',
                  boxShadow: '0 4px 12px rgba(234, 88, 12, 0.3)'
                }}
              >
                <Send size={16} />
                <span>Submit Grievance to District Health Directorate</span>
              </button>
            </form>
          )}
        </div>
      )}

      {/* TAB 2: TRACK STATUS */}
      {activeTab === 'TRACK' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
          {/* Search Box */}
          <div style={{ display: 'flex', gap: '10px', maxWidth: '540px' }}>
            <input
              type="text"
              placeholder="Enter Grievance Ticket ID (e.g. DEV-GRV-2026-0819)"
              value={searchTicket}
              onChange={(e) => setSearchTicket(e.target.value)}
              style={{
                flex: 1,
                padding: '12px 14px',
                borderRadius: '8px',
                border: '1.5px solid #d6ccbd',
                fontSize: '13px',
                fontWeight: 700
              }}
            />
            <button
              onClick={handleSearchTrack}
              style={{
                background: '#0e2439',
                color: '#ffffff',
                border: 'none',
                padding: '12px 20px',
                borderRadius: '8px',
                fontWeight: 800,
                fontSize: '13px',
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Search size={16} />
              <span>Track</span>
            </button>
          </div>

          {/* Preset Demo Chips */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
            <span style={{ fontSize: '11px', color: '#78716c', fontWeight: 700 }}>Quick Test Tickets:</span>
            {grievances.slice(0, 3).map(g => (
              <button
                key={g.ticketId}
                onClick={() => {
                  setSearchTicket(g.ticketId);
                  setTrackedGrievance(g);
                }}
                className="mono"
                style={{
                  background: '#fcfaf6',
                  border: '1px solid #ded4c3',
                  borderRadius: '6px',
                  padding: '3px 8px',
                  fontSize: '11px',
                  fontWeight: 700,
                  color: '#ea580c',
                  cursor: 'pointer'
                }}
              >
                {g.ticketId}
              </button>
            ))}
          </div>

          {/* Tracked Result View */}
          {trackedGrievance === 'NOT_FOUND' ? (
            <div style={{ padding: '24px', textAlign: 'center', background: '#fef2f2', borderRadius: '10px', border: '1px solid #fecdd3', color: '#991b1b' }}>
              <AlertTriangle size={24} style={{ margin: '0 auto 6px' }} />
              <div style={{ fontWeight: 800 }}>No grievance found matching '{searchTicket}'</div>
              <div style={{ fontSize: '12px' }}>Please double check the ticket number issued during registration.</div>
            </div>
          ) : trackedGrievance ? (
            <div style={{
              background: '#fcfaf6',
              borderRadius: '12px',
              border: '1px solid #e7ded0',
              padding: '20px'
            }}>
              {/* Top details */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '16px' }}>
                <div>
                  <div className="mono" style={{ fontSize: '18px', fontWeight: 900, color: '#0e2439' }}>
                    {trackedGrievance.ticketId}
                  </div>
                  <div style={{ fontSize: '13px', fontWeight: 700, color: '#44403c', marginTop: '2px' }}>
                    {trackedGrievance.facilityName} ({trackedGrievance.subdistrict})
                  </div>
                </div>

                <span style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '4px 10px',
                  borderRadius: '6px',
                  background: trackedGrievance.status === 'RESOLVED' ? '#dcfce7' : '#fef3c7',
                  color: trackedGrievance.status === 'RESOLVED' ? '#15803d' : '#b45309',
                  border: trackedGrievance.status === 'RESOLVED' ? '1px solid #86efac' : '1px solid #fde68a'
                }}>
                  {trackedGrievance.status.replace(/_/g, ' ')}
                </span>
              </div>

              {/* 4-Stage Redressal Progress Timeline */}
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', margin: '20px 0' }}>
                {[
                  { step: '1', title: 'Grievance Lodged', sub: 'Timestamped', done: true },
                  { step: '2', title: 'Officer Assigned', sub: trackedGrievance.assignedOfficer, done: ['ASSIGNED', 'INVESTIGATION_ONGOING', 'RESOLVED'].includes(trackedGrievance.status) },
                  { step: '3', title: 'Field Audit', sub: 'Facility inspected', done: ['INVESTIGATION_ONGOING', 'RESOLVED'].includes(trackedGrievance.status) },
                  { step: '4', title: 'Remedial Action', sub: 'Stock/Duty resolved', done: trackedGrievance.status === 'RESOLVED' }
                ].map((item, idx) => (
                  <div
                    key={idx}
                    style={{
                      background: item.done ? '#ffffff' : '#f5f0e8',
                      border: item.done ? '1.5px solid #22c55e' : '1px solid #e7ded0',
                      padding: '12px',
                      borderRadius: '8px',
                      position: 'relative'
                    }}
                  >
                    <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '4px' }}>
                      <div style={{
                        width: '20px',
                        height: '20px',
                        borderRadius: '50%',
                        background: item.done ? '#15803d' : '#a8a29e',
                        color: 'white',
                        fontSize: '10px',
                        fontWeight: 800,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center'
                      }}>
                        {item.done ? '✓' : item.step}
                      </div>
                      <div style={{ fontSize: '11px', fontWeight: 800, color: item.done ? '#15803d' : '#78716c' }}>
                        {item.title}
                      </div>
                    </div>
                    <div style={{ fontSize: '10px', color: '#57534e', paddingLeft: '26px' }}>
                      {item.sub}
                    </div>
                  </div>
                ))}
              </div>

              {/* Complainant Description & Resolution Note */}
              <div style={{ background: '#ffffff', padding: '14px', borderRadius: '8px', border: '1px solid #e7ded0', marginBottom: '12px' }}>
                <div style={{ fontSize: '11px', fontWeight: 800, color: '#78716c', textTransform: 'uppercase', marginBottom: '4px' }}>
                  Complainant Statement
                </div>
                <div style={{ fontSize: '13px', color: '#292524', lineHeight: 1.5 }}>
                  "{trackedGrievance.description}"
                </div>
              </div>

              {trackedGrievance.resolutionRemarks && (
                <div style={{ background: '#eff6ff', padding: '14px', borderRadius: '8px', border: '1px solid #bfdbfe' }}>
                  <div style={{ fontSize: '11px', fontWeight: 800, color: '#1e40af', textTransform: 'uppercase', marginBottom: '4px' }}>
                    Official DHO Action Taken / निवारण रिपोर्ट
                  </div>
                  <div style={{ fontSize: '13px', color: '#1e3a8a', lineHeight: 1.5, fontWeight: 600 }}>
                    {trackedGrievance.resolutionRemarks}
                  </div>
                </div>
              )}
            </div>
          ) : null}
        </div>
      )}

      {/* TAB 3: DISTRICT GRIEVANCE LOG (FOR OFFICERS & PUBLIC TRANSPARENCY) */}
      {activeTab === 'REVIEW' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '8px' }}>
            <div style={{ fontSize: '13px', fontWeight: 800, color: '#44403c' }}>
              Active District Complaints Feed (Public Auditing)
            </div>

            {/* Category Filter */}
            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              style={{
                padding: '6px 12px',
                borderRadius: '6px',
                border: '1px solid #d6ccbd',
                background: '#fcfaf6',
                fontSize: '11px',
                fontWeight: 700
              }}
            >
              <option value="ALL">All Categories</option>
              <option value="DOCTOR_ABSENTEEISM">Doctor Absenteeism</option>
              <option value="MEDICINE_STOCKOUT">Medicine Stockout</option>
              <option value="AMBULANCE_DELAY">Ambulance Delay</option>
            </select>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {grievances
              .filter(g => filterCategory === 'ALL' || g.category === filterCategory)
              .map(g => (
                <div
                  key={g.ticketId}
                  style={{
                    background: '#fcfaf6',
                    border: '1px solid #e7ded0',
                    borderRadius: '10px',
                    padding: '14px 16px',
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    flexWrap: 'wrap',
                    gap: '12px'
                  }}
                >
                  <div style={{ maxWidth: '650px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                      <span className="mono" style={{ fontSize: '12px', fontWeight: 800, color: '#0e2439' }}>
                        {g.ticketId}
                      </span>
                      <span style={{ fontSize: '11px', fontWeight: 800, color: '#ea580c' }}>
                        • {g.facilityName}
                      </span>
                      <span style={{
                        fontSize: '9px',
                        fontWeight: 800,
                        padding: '2px 6px',
                        borderRadius: '4px',
                        background: g.status === 'RESOLVED' ? '#dcfce7' : '#fef3c7',
                        color: g.status === 'RESOLVED' ? '#15803d' : '#b45309'
                      }}>
                        {g.status}
                      </span>
                    </div>

                    <div style={{ fontSize: '12px', color: '#292524', lineHeight: 1.4 }}>
                      "{g.description}"
                    </div>

                    <div style={{ fontSize: '10px', color: '#78716c', marginTop: '4px' }}>
                      Reported by: <strong>{g.complainantName}</strong> • {g.reportedAt}
                    </div>
                  </div>

                  {/* Officer Resolve Button */}
                  {g.status !== 'RESOLVED' ? (
                    <button
                      onClick={() => handleResolve(g.ticketId)}
                      style={{
                        background: '#15803d',
                        color: '#ffffff',
                        border: 'none',
                        borderRadius: '6px',
                        padding: '7px 14px',
                        fontSize: '11px',
                        fontWeight: 700,
                        cursor: 'pointer',
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: '4px'
                      }}
                    >
                      <CheckCircle2 size={13} />
                      <span>Resolve & Deploy Redressal</span>
                    </button>
                  ) : (
                    <span style={{ fontSize: '11px', color: '#15803d', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle2 size={14} /> Resolved
                    </span>
                  )}
                </div>
              ))}
          </div>
        </div>
      )}

    </div>
  );
}
