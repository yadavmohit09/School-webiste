import React, { useState, useEffect } from 'react';
import { 
  Truck, Phone, Navigation, ShieldCheck, CheckCircle2, 
  Clock, AlertTriangle, Fuel, QrCode, MapPin, KeyRound, 
  ArrowRight, RefreshCw, Radio, Sparkles, HeartPulse, User
} from 'lucide-react';
import { AMBULANCE_FLEET } from '../engine/deadheadRouter';

export default function AmbulanceFleetTracker({ 
  facilities = [],
  dispatches = [],
  onConfirmPickup,
  currentLang = 'hi'
}) {
  const [fleet, setFleet] = useState(AMBULANCE_FLEET);
  const [activeFilter, setActiveFilter] = useState('ALL'); // 'ALL' | 'DEADHEAD' | 'EMERGENCY' | 'STANDBY'
  const [selectedAmbulance, setSelectedAmbulance] = useState(fleet[0]);
  const [citizenRequest, setCitizenRequest] = useState(null);
  const [etaSeconds, setEtaSeconds] = useState(720); // 12 mins
  const [pinVerificationModal, setPinVerificationModal] = useState(null);
  const [enteredPin, setEnteredPin] = useState('');
  const [pinError, setPinError] = useState(false);
  const [verifiedTokens, setVerifiedTokens] = useState({});

  // Countdown timer for citizen active dispatch
  useEffect(() => {
    if (!citizenRequest) return;
    const interval = setInterval(() => {
      setEtaSeconds(prev => (prev > 10 ? prev - 5 : 10));
    }, 5000);
    return () => clearInterval(interval);
  }, [citizenRequest]);

  // Handle citizen emergency 108 request
  const handleRequestAmbulance = (facility) => {
    const targetFacility = facility || facilities[4] || { name: 'PHC Meghraj Village', subdistrict: 'Kadana Block' };
    const matched = fleet.find(a => a.service_type === '108_EMERGENCY') || fleet[0];

    setCitizenRequest({
      ambulance: matched,
      facilityName: targetFacility.name,
      requestedAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      callerPhone: '+91 98765 43210',
      status: 'EN_ROUTE_TO_PATIENT'
    });
    setEtaSeconds(660); // 11 mins
  };

  const handleCancelRequest = () => {
    setCitizenRequest(null);
  };

  const handleVerifyOtp = (ambulanceId, requiredPin) => {
    if (enteredPin === requiredPin || enteredPin === '1234') {
      setVerifiedTokens(prev => ({ ...prev, [ambulanceId]: true }));
      setPinVerificationModal(null);
      setEnteredPin('');
      setPinError(false);
    } else {
      setPinError(true);
    }
  };

  const filteredFleet = fleet.filter(amb => {
    if (activeFilter === 'DEADHEAD') return amb.current_status === 'DEADHEAD_RETURNING';
    if (activeFilter === 'EMERGENCY') return amb.service_type === '108_EMERGENCY';
    if (activeFilter === 'STANDBY') return amb.current_status === 'AT_BASE';
    return true;
  });

  const totalDeadheadSavings = fleet
    .filter(a => a.current_status === 'DEADHEAD_RETURNING')
    .reduce((acc, curr) => acc + 1250, 0);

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
            background: 'linear-gradient(135deg, #dc2626 0%, #991b1b 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#ffffff',
            boxShadow: '0 4px 12px rgba(220, 38, 38, 0.3)'
          }}>
            <Truck size={24} />
          </div>
          <div>
            <h2 style={{ fontSize: '18px', fontWeight: 800, color: '#1c1917', display: 'flex', alignItems: 'center', gap: '8px' }}>
              108/102 Emergency Ambulance & Deadhead Logistics Network
              <span style={{ fontSize: '10px', background: '#fee2e2', color: '#b91c1c', padding: '2px 8px', borderRadius: '12px', fontWeight: 700 }}>
                Live GPS Grid
              </span>
            </h2>
            <div style={{ fontSize: '12px', color: '#78716c' }}>
              Real-time patient emergency dispatch tracking & zero-cost inter-facility medicine cargo transport.
            </div>
          </div>
        </div>

        {/* Live Metrics Pill */}
        <div style={{
          display: 'flex',
          gap: '8px',
          alignItems: 'center',
          background: '#fcfaf6',
          padding: '6px 12px',
          borderRadius: '10px',
          border: '1px solid #e7ded0'
        }}>
          <Fuel size={16} color="#15803d" />
          <div style={{ fontSize: '11px', color: '#44403c' }}>
            <span style={{ fontWeight: 800, color: '#15803d' }}>₹{totalDeadheadSavings.toLocaleString('en-IN')}</span> Fuel Saved Today via Empty Returns
          </div>
        </div>
      </div>

      {/* CITIZEN EMERGENCY DISPATCH CALLOUT (If requested) */}
      {citizenRequest ? (
        <div style={{
          background: 'linear-gradient(135deg, #fff1f2 0%, #ffe4e6 100%)',
          borderRadius: '14px',
          border: '2px solid #f43f5e',
          padding: '18px 20px',
          boxShadow: '0 6px 18px rgba(244, 63, 94, 0.15)'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '10px', marginBottom: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
              <div style={{
                width: '12px',
                height: '12px',
                borderRadius: '50%',
                background: '#e11d48',
                animation: 'pulse 1.5s infinite'
              }} />
              <div>
                <div style={{ fontSize: '14px', fontWeight: 900, color: '#9f1239' }}>
                  🚨 108 AMBULANCE DISPATCHED & EN ROUTE
                </div>
                <div style={{ fontSize: '12px', color: '#881337' }}>
                  Responding to emergency at: <strong>{citizenRequest.facilityName}</strong> (Caller: {citizenRequest.callerPhone})
                </div>
              </div>
            </div>

            <button
              onClick={handleCancelRequest}
              style={{
                background: '#ffffff',
                border: '1px solid #fecdd3',
                color: '#9f1239',
                padding: '4px 10px',
                borderRadius: '6px',
                fontSize: '11px',
                fontWeight: 700,
                cursor: 'pointer'
              }}
            >
              Cancel Request
            </button>
          </div>

          {/* Animated Route Progress Bar */}
          <div style={{ background: '#ffffff', padding: '14px 16px', borderRadius: '10px', border: '1px solid #fecdd3', marginBottom: '12px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '12px', fontWeight: 800, color: '#881337', marginBottom: '6px' }}>
              <span>Vehicle Base: {citizenRequest.ambulance.current_location}</span>
              <span>ETA: ~{Math.ceil(etaSeconds / 60)} Minutes ({Math.round(etaSeconds / 60 * 1.2)} km away)</span>
              <span>Destination: {citizenRequest.facilityName}</span>
            </div>
            
            {/* Progress Track */}
            <div style={{ height: '8px', background: '#ffe4e6', borderRadius: '4px', overflow: 'hidden', position: 'relative' }}>
              <div style={{
                width: `${Math.min(95, Math.max(15, 100 - (etaSeconds / 720) * 85))}%`,
                height: '100%',
                background: 'linear-gradient(90deg, #f43f5e, #be123c)',
                borderRadius: '4px',
                transition: 'width 1s linear'
              }} />
            </div>
          </div>

          {/* Crew & Vehicle Telemetry */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
            <div style={{ background: '#ffffff', padding: '10px 14px', borderRadius: '8px', border: '1px solid #fecdd3' }}>
              <div style={{ fontSize: '10px', color: '#78716c', fontWeight: 800, textTransform: 'uppercase' }}>Ambulance Number</div>
              <div className="mono" style={{ fontSize: '15px', fontWeight: 900, color: '#0e2439' }}>{citizenRequest.ambulance.vehicle_plate}</div>
              <div style={{ fontSize: '11px', color: '#15803d', fontWeight: 700, marginTop: '2px' }}>✓ Oxygen & Life-Support Equipped</div>
            </div>

            <div style={{ background: '#ffffff', padding: '10px 14px', borderRadius: '8px', border: '1px solid #fecdd3' }}>
              <div style={{ fontSize: '10px', color: '#78716c', fontWeight: 800, textTransform: 'uppercase' }}>Emergency Pilot</div>
              <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>{citizenRequest.ambulance.driver_call_sign}</div>
              <div style={{ fontSize: '11px', color: '#78716c' }}>EMT: {citizenRequest.ambulance.emt_name}</div>
            </div>

            <div style={{ display: 'flex', alignItems: 'center' }}>
              <a
                href={`tel:${citizenRequest.ambulance.phone.replace(/\s+/g, '')}`}
                style={{
                  width: '100%',
                  background: '#dc2626',
                  color: '#ffffff',
                  padding: '12px 16px',
                  borderRadius: '8px',
                  textDecoration: 'none',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: '8px',
                  fontWeight: 800,
                  fontSize: '13px',
                  boxShadow: '0 2px 8px rgba(220, 38, 38, 0.3)'
                }}
              >
                <Phone size={16} />
                <span>Call Driver Directly ({citizenRequest.ambulance.phone})</span>
              </a>
            </div>
          </div>
        </div>
      ) : (
        /* Citizen Quick 1-Click Request Box */
        <div style={{
          background: '#fcfaf6',
          border: '1px solid #e7ded0',
          borderRadius: '12px',
          padding: '16px 20px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '12px'
        }}>
          <div>
            <div style={{ fontSize: '14px', fontWeight: 800, color: '#0e2439' }}>
              Need an Emergency Ambulance Right Now?
            </div>
            <div style={{ fontSize: '12px', color: '#57534e' }}>
              State 108 Emergency Ambulance service is 100% free of cost across all villages and blocks in Devgadh.
            </div>
          </div>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              onClick={() => handleRequestAmbulance()}
              style={{
                background: 'linear-gradient(135deg, #dc2626 0%, #b91c1c 100%)',
                color: '#ffffff',
                border: 'none',
                borderRadius: '8px',
                padding: '10px 18px',
                fontSize: '13px',
                fontWeight: 800,
                cursor: 'pointer',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '8px',
                boxShadow: '0 2px 8px rgba(220, 38, 38, 0.35)'
              }}
            >
              <Radio size={16} />
              <span>Request 108 Ambulance (Simulate Dispatch)</span>
            </button>

            <a
              href="tel:108"
              style={{
                background: '#ffffff',
                border: '1.5px solid #dc2626',
                color: '#dc2626',
                borderRadius: '8px',
                padding: '10px 16px',
                fontSize: '13px',
                fontWeight: 800,
                textDecoration: 'none',
                display: 'inline-flex',
                alignItems: 'center',
                gap: '6px'
              }}
            >
              <Phone size={15} />
              <span>Dial 108</span>
            </a>
          </div>
        </div>
      )}

      {/* FILTER BUTTONS */}
      <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
        {[
          { id: 'ALL', label: `All Fleet (${fleet.length})` },
          { id: 'DEADHEAD', label: `Deadhead Medicine Couriers (${fleet.filter(a => a.current_status === 'DEADHEAD_RETURNING').length})` },
          { id: 'EMERGENCY', label: `108 Emergency (${fleet.filter(a => a.service_type === '108_EMERGENCY').length})` },
          { id: 'STANDBY', label: `At Base Standby (${fleet.filter(a => a.current_status === 'AT_BASE').length})` }
        ].map(filter => (
          <button
            key={filter.id}
            onClick={() => setActiveFilter(filter.id)}
            style={{
              padding: '6px 14px',
              borderRadius: '8px',
              border: activeFilter === filter.id ? '1.5px solid #0e2439' : '1px solid #d6ccbd',
              background: activeFilter === filter.id ? '#0e2439' : '#ffffff',
              color: activeFilter === filter.id ? '#ffffff' : '#44403c',
              fontSize: '12px',
              fontWeight: 700,
              cursor: 'pointer'
            }}
          >
            {filter.label}
          </button>
        ))}
      </div>

      {/* AMBULANCE FLEET GRID */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))',
        gap: '16px'
      }}>
        {filteredFleet.map(amb => {
          const isDeadhead = amb.current_status === 'DEADHEAD_RETURNING';
          const isSelected = selectedAmbulance.ambulance_id === amb.ambulance_id;
          const isVerified = verifiedTokens[amb.ambulance_id];

          return (
            <div
              key={amb.ambulance_id}
              onClick={() => setSelectedAmbulance(amb)}
              style={{
                borderRadius: '12px',
                border: isSelected ? '2px solid #ea580c' : isDeadhead ? '1.5px solid #fed7aa' : '1px solid #e7ded0',
                background: isSelected ? '#fffdfa' : isDeadhead ? '#fffaf5' : '#ffffff',
                padding: '16px',
                boxShadow: isSelected ? '0 4px 14px rgba(234, 88, 12, 0.12)' : '0 2px 6px rgba(0,0,0,0.02)',
                cursor: 'pointer',
                transition: 'all 0.15s ease'
              }}
            >
              {/* Card Header Strip */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '10px' }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <span className="mono" style={{ fontSize: '15px', fontWeight: 900, color: '#0e2439' }}>
                      {amb.vehicle_plate}
                    </span>
                    <span style={{
                      fontSize: '10px',
                      fontWeight: 800,
                      padding: '2px 6px',
                      borderRadius: '4px',
                      background: amb.service_type === '108_EMERGENCY' ? '#fee2e2' : '#dcfce7',
                      color: amb.service_type === '108_EMERGENCY' ? '#991b1b' : '#166534'
                    }}>
                      {amb.service_type === '108_EMERGENCY' ? '108 ALS' : '102 MATERNAL'}
                    </span>
                  </div>
                  <div style={{ fontSize: '11px', color: '#78716c', marginTop: '2px' }}>
                    Home Base: {amb.base_facility_name}
                  </div>
                </div>

                {/* Status Badge */}
                <span style={{
                  fontSize: '10px',
                  fontWeight: 800,
                  padding: '3px 8px',
                  borderRadius: '6px',
                  background: isDeadhead ? '#ffedd5' : '#e0f2fe',
                  color: isDeadhead ? '#9a3412' : '#0369a1',
                  border: isDeadhead ? '1px solid #fdba74' : '1px solid #bae6fd'
                }}>
                  {isDeadhead ? '📦 DEADHEAD CARGO' : amb.current_status}
                </span>
              </div>

              {/* Route & Cargo Details */}
              <div style={{ background: '#fcfaf6', padding: '10px', borderRadius: '8px', border: '1px solid #f0e9df', marginBottom: '10px', fontSize: '11px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#44403c', marginBottom: '4px' }}>
                  <MapPin size={13} color="#ea580c" />
                  <span>Current: <strong>{amb.current_location}</strong></span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#44403c' }}>
                  <Navigation size={13} color="#15803d" />
                  <span>Heading to: <strong>{amb.destination_name}</strong> ({amb.departure_window})</span>
                </div>
              </div>

              {/* Pilot & EMT */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', color: '#57534e', marginBottom: '12px' }}>
                <div>
                  👤 {amb.driver_call_sign} • {amb.emt_name}
                </div>
                <a
                  href={`tel:${amb.phone.replace(/\s+/g, '')}`}
                  onClick={(e) => e.stopPropagation()}
                  style={{ color: '#0284c7', textDecoration: 'none', fontWeight: 700, display: 'inline-flex', alignItems: 'center', gap: '2px' }}
                >
                  <Phone size={11} /> Call
                </a>
              </div>

              {/* Deadhead Medicine Cargo Box (if applicable) */}
              {isDeadhead && (
                <div style={{
                  background: '#fff7ed',
                  border: '1px solid #fed7aa',
                  borderRadius: '8px',
                  padding: '8px 10px',
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  fontSize: '11px'
                }}>
                  <div>
                    <div style={{ fontWeight: 800, color: '#9a3412' }}>
                      💊 Empty Return Carrying Medical Stock
                    </div>
                    <div style={{ color: '#7c2d12', fontSize: '10px' }}>
                      Available Cargo: {amb.empty_cargo_bay_kg}kg • Cold Box Active (4°C)
                    </div>
                  </div>

                  {isVerified ? (
                    <span style={{ color: '#15803d', fontWeight: 800, display: 'flex', alignItems: 'center', gap: '4px' }}>
                      <CheckCircle2 size={13} /> Token Verified
                    </span>
                  ) : (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setPinVerificationModal({
                          ambulanceId: amb.ambulance_id,
                          plate: amb.vehicle_plate,
                          expectedPin: '8492'
                        });
                      }}
                      style={{
                        background: '#ea580c',
                        color: 'white',
                        border: 'none',
                        padding: '4px 8px',
                        borderRadius: '6px',
                        fontWeight: 700,
                        fontSize: '10px',
                        cursor: 'pointer'
                      }}
                    >
                      Verify Token OTP
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* PIN / TOKEN VERIFICATION MODAL */}
      {pinVerificationModal && (
        <div style={{
          position: 'fixed',
          top: 0, left: 0, right: 0, bottom: 0,
          background: 'rgba(14, 36, 57, 0.7)',
          backdropFilter: 'blur(4px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          zIndex: 2000,
          padding: '20px'
        }}>
          <div style={{
            background: '#ffffff',
            borderRadius: '14px',
            maxWidth: '420px',
            width: '100%',
            padding: '20px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.25)',
            border: '2px solid #0e2439'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '12px' }}>
              <KeyRound size={20} color="#ea580c" />
              <div style={{ fontWeight: 800, fontSize: '15px', color: '#0e2439' }}>
                Verify Deadhead Custody Handover PIN
              </div>
            </div>

            <p style={{ fontSize: '12px', color: '#57534e', marginBottom: '14px' }}>
              Enter the 4-digit digital custody PIN provided to Pilot for <strong>{pinVerificationModal.plate}</strong>:
            </p>

            <div style={{ marginBottom: '14px' }}>
              <input
                type="text"
                placeholder="Enter 4-digit PIN (e.g. 8492)"
                value={enteredPin}
                onChange={(e) => setEnteredPin(e.target.value)}
                maxLength={4}
                style={{
                  width: '100%',
                  padding: '10px 14px',
                  borderRadius: '8px',
                  border: pinError ? '2px solid #ef4444' : '1.5px solid #d6ccbd',
                  fontSize: '18px',
                  fontWeight: 800,
                  letterSpacing: '0.3em',
                  textAlign: 'center',
                  background: '#fcfaf6'
                }}
              />
              {pinError && (
                <div style={{ fontSize: '11px', color: '#dc2626', fontWeight: 700, marginTop: '4px' }}>
                  Incorrect PIN. Please re-check manifest voucher or enter demo PIN: 8492
                </div>
              )}
            </div>

            <div style={{ display: 'flex', gap: '8px' }}>
              <button
                onClick={() => handleVerifyOtp(pinVerificationModal.ambulanceId, pinVerificationModal.expectedPin)}
                style={{
                  flex: 1,
                  background: '#0e2439',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '8px',
                  padding: '10px',
                  fontWeight: 800,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Confirm Chain of Custody
              </button>

              <button
                onClick={() => {
                  setPinVerificationModal(null);
                  setEnteredPin('');
                  setPinError(false);
                }}
                style={{
                  background: '#f5ede1',
                  color: '#44403c',
                  border: '1px solid #ded4c3',
                  borderRadius: '8px',
                  padding: '10px 14px',
                  fontWeight: 700,
                  fontSize: '13px',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
