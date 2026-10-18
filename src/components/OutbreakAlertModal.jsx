import React, { useState } from 'react';
import { 
  AlertTriangle, ShieldAlert, Bug, Droplets, PackageCheck, 
  CheckCircle2, X, ChevronRight, Activity, MapPin, Users, Send
} from 'lucide-react';

export default function OutbreakAlertModal({ alert, onClose, onExecuteProtocol }) {
  if (!alert) return null;

  const [executedProtocols, setExecutedProtocols] = useState({
    vector_fogging: false,
    emergency_iv_fluids: false,
    diagnostic_kits: false
  });

  const [actionToast, setActionToast] = useState('');

  const handleTrigger = (protocolKey, title, details) => {
    setExecutedProtocols(prev => ({ ...prev, [protocolKey]: true }));
    setActionToast(`✓ Executed: ${title}! Dispatched directive to field coordinators.`);
    if (onExecuteProtocol) {
      onExecuteProtocol(protocolKey, alert, details);
    }
    setTimeout(() => setActionToast(''), 4500);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(14, 36, 57, 0.7)',
      backdropFilter: 'blur(5px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        background: '#ffffff',
        borderRadius: '16px',
        maxWidth: '820px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto',
        boxShadow: '0 25px 50px -12px rgba(185, 28, 28, 0.25)',
        border: '2px solid #ef4444',
        position: 'relative'
      }}>
        
        {/* Urgent Header Banner */}
        <div style={{
          background: 'linear-gradient(135deg, #b91c1c 0%, #991b1b 100%)',
          color: '#ffffff',
          padding: '20px 24px',
          borderTopLeftRadius: '14px',
          borderTopRightRadius: '14px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'flex-start'
        }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: '14px' }}>
            <div style={{
              width: '44px',
              height: '44px',
              borderRadius: '10px',
              background: 'rgba(255, 255, 255, 0.15)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              flexShrink: 0
            }}>
              <ShieldAlert size={26} color="#ffffff" />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
                <span style={{
                  background: '#fef2f2',
                  color: '#991b1b',
                  fontSize: '11px',
                  fontWeight: 800,
                  padding: '2px 8px',
                  borderRadius: '6px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.05em'
                }}>
                  🚨 SPATIAL EPIDEMIC ANOMALY DETECTED
                </span>
                <span style={{ fontSize: '12px', opacity: 0.9 }}>
                  Alert ID: {alert.alert_id}
                </span>
              </div>

              <h2 style={{ fontSize: '20px', fontWeight: 800, marginTop: '4px', letterSpacing: '-0.02em' }}>
                {alert.subdistrict_block} Outbreak: {alert.syndrome_cluster}
              </h2>
              <p style={{ fontSize: '13px', opacity: 0.9, marginTop: '2px' }}>
                Multi-clinic syndromic surge detected across adjacent facilities exceeding the +50% threshold.
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            style={{
              background: 'rgba(255, 255, 255, 0.2)',
              border: 'none',
              borderRadius: '8px',
              width: '32px',
              height: '32px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              cursor: 'pointer',
              color: '#ffffff'
            }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Action feedback banner */}
        {actionToast && (
          <div style={{
            background: '#15803d',
            color: 'white',
            padding: '10px 24px',
            fontSize: '13px',
            fontWeight: 600,
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}>
            <CheckCircle2 size={16} /> {actionToast}
          </div>
        )}

        {/* Body content */}
        <div style={{ padding: '24px', display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          {/* Spatial Epidemiology KPIs */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))',
            gap: '12px',
            background: '#fff5f5',
            padding: '16px',
            borderRadius: '12px',
            border: '1px solid #fecaca'
          }}>
            <div>
              <div style={{ fontSize: '11px', color: '#7f1d1d', fontWeight: 700 }}>EPIDEMIC SURGE RATE</div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#b91c1c' }}>
                +{alert.surge_percentage}%
              </div>
              <div style={{ fontSize: '11px', color: '#991b1b' }}>above 30-day baseline</div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: '#7f1d1d', fontWeight: 700 }}>3-DAY ROLLING AVERAGE</div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#1c1917' }}>
                {alert.aggregate_3d_rolling_avg} <span style={{ fontSize: '12px', fontWeight: 500 }}>cases/day</span>
              </div>
              <div style={{ fontSize: '11px', color: '#78716c' }}>30d baseline: {alert.aggregate_30d_baseline_avg}/day</div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: '#7f1d1d', fontWeight: 700 }}>AFFECTED CLINICS</div>
              <div style={{ fontSize: '24px', fontWeight: 800, color: '#1c1917' }}>
                {alert.affected_clinics_count} <span style={{ fontSize: '12px', fontWeight: 500 }}>Adjacent Facilities</span>
              </div>
              <div style={{ fontSize: '11px', color: '#78716c' }}>Cluster in {alert.subdistrict_block}</div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: '#7f1d1d', fontWeight: 700 }}>TRIAGE SEVERITY</div>
              <div style={{
                display: 'inline-block',
                marginTop: '4px',
                padding: '4px 10px',
                background: '#dc2626',
                color: 'white',
                borderRadius: '6px',
                fontSize: '12px',
                fontWeight: 800
              }}>
                LEVEL 3 EPIDEMIC
              </div>
              <div style={{ fontSize: '11px', color: '#991b1b', marginTop: '2px' }}>Immediate DHO action mandated</div>
            </div>
          </div>

          {/* Affected Clinics Breakdown Table */}
          <div>
            <h4 style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917', marginBottom: '8px' }}>
              Epicenter Facilities Telemetry
            </h4>
            <div style={{ border: '1px solid #e7ded0', borderRadius: '10px', overflow: 'hidden' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '12px', textAlign: 'left' }}>
                <thead style={{ background: '#f5ede1', color: '#57534e', fontWeight: 700 }}>
                  <tr>
                    <th style={{ padding: '8px 12px' }}>Facility</th>
                    <th style={{ padding: '8px 12px' }}>3-Day Cases</th>
                    <th style={{ padding: '8px 12px' }}>3-Day Rolling Avg</th>
                    <th style={{ padding: '8px 12px' }}>30-Day Baseline Avg</th>
                    <th style={{ padding: '8px 12px' }}>Surge %</th>
                    <th style={{ padding: '8px 12px' }}>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {(alert.affected_clinics || []).map((c, i) => (
                    <tr key={c.facility_id || i} style={{ borderTop: '1px solid #e7ded0' }}>
                      <td style={{ padding: '8px 12px', fontWeight: 700, color: '#1c1917' }}>{c.facility_name}</td>
                      <td style={{ padding: '8px 12px' }}>{c.cases_last_3_days}</td>
                      <td style={{ padding: '8px 12px', fontWeight: 700 }}>{c.rolling3d} / day</td>
                      <td style={{ padding: '8px 12px', color: '#78716c' }}>{c.baseline30d} / day</td>
                      <td style={{ padding: '8px 12px', fontWeight: 800, color: '#b91c1c' }}>+{c.clinicSurge}%</td>
                      <td style={{ padding: '8px 12px' }}>
                        <span style={{ background: '#fee2e2', color: '#991b1b', padding: '2px 6px', borderRadius: '4px', fontSize: '10px', fontWeight: 800 }}>
                          OUTBREAK EPICENTER
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* 3 ONE-CLICK ACTIONABLE INTERVENTION PROTOCOLS */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
              <Activity size={18} color="#b91c1c" />
              <h3 style={{ fontSize: '16px', fontWeight: 800, color: '#1c1917' }}>
                One-Click Protocolized Administrative Interventions
              </h3>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
              
              {/* Protocol 1: Municipal Vector-Control Fogging */}
              <div style={{
                border: executedProtocols.vector_fogging ? '1px solid #86efac' : '1px solid #e7ded0',
                background: executedProtocols.vector_fogging ? '#f0fdf4' : '#ffffff',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', maxWidth: '520px' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    background: '#fef3c7',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Bug size={20} color="#b45309" />
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>
                      1. Municipal Vector-Control Fogging Dispatch
                    </div>
                    <div style={{ fontSize: '12px', color: '#57534e', marginTop: '2px' }}>
                      {alert.protocols.vector_fogging.description}
                    </div>
                    <div style={{ fontSize: '11px', color: '#78716c', marginTop: '4px' }}>
                      Target: <strong>{alert.protocols.vector_fogging.target_area}</strong> • Chemical: <strong>{alert.protocols.vector_fogging.recommended_qty}</strong>
                    </div>
                  </div>
                </div>

                <button
                  disabled={executedProtocols.vector_fogging}
                  onClick={() => handleTrigger('vector_fogging', 'Municipal Vector-Control Fogging', alert.protocols.vector_fogging)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: executedProtocols.vector_fogging ? '#15803d' : '#b45309',
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: executedProtocols.vector_fogging ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {executedProtocols.vector_fogging ? (
                    <>
                      <CheckCircle2 size={15} /> Fogging Teams Dispatched
                    </>
                  ) : (
                    <>
                      <Send size={14} /> 1-Click Authorize Fogging
                    </>
                  )}
                </button>
              </div>

              {/* Protocol 2: Emergency IV-Fluid Allocation */}
              <div style={{
                border: executedProtocols.emergency_iv_fluids ? '1px solid #86efac' : '1px solid #e7ded0',
                background: executedProtocols.emergency_iv_fluids ? '#f0fdf4' : '#ffffff',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', maxWidth: '520px' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    background: '#e0f2fe',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <Droplets size={20} color="#0369a1" />
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>
                      2. Emergency IV-Fluid Stock Allocation
                    </div>
                    <div style={{ fontSize: '12px', color: '#57534e', marginTop: '2px' }}>
                      {alert.protocols.emergency_iv_fluids.description}
                    </div>
                    <div style={{ fontSize: '11px', color: '#78716c', marginTop: '4px' }}>
                      Donor: <strong>{alert.protocols.emergency_iv_fluids.donor}</strong> • Volume: <strong>500 Bottles (RL / NS)</strong>
                    </div>
                  </div>
                </div>

                <button
                  disabled={executedProtocols.emergency_iv_fluids}
                  onClick={() => handleTrigger('emergency_iv_fluids', 'Emergency IV-Fluid Allocation', alert.protocols.emergency_iv_fluids)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: executedProtocols.emergency_iv_fluids ? '#15803d' : '#0284c7',
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: executedProtocols.emergency_iv_fluids ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {executedProtocols.emergency_iv_fluids ? (
                    <>
                      <CheckCircle2 size={15} /> 500 IV Fluids Allocated
                    </>
                  ) : (
                    <>
                      <Send size={14} /> 1-Click Release 500 IV Fluids
                    </>
                  )}
                </button>
              </div>

              {/* Protocol 3: Rapid Diagnostic Kit Redistribution */}
              <div style={{
                border: executedProtocols.diagnostic_kits ? '1px solid #86efac' : '1px solid #e7ded0',
                background: executedProtocols.diagnostic_kits ? '#f0fdf4' : '#ffffff',
                borderRadius: '12px',
                padding: '16px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '12px',
                boxShadow: '0 2px 6px rgba(0,0,0,0.03)'
              }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: '12px', maxWidth: '520px' }}>
                  <div style={{
                    width: '38px',
                    height: '38px',
                    borderRadius: '8px',
                    background: '#f3e8ff',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    flexShrink: 0
                  }}>
                    <PackageCheck size={20} color="#7e22ce" />
                  </div>
                  <div>
                    <div style={{ fontSize: '14px', fontWeight: 800, color: '#1c1917' }}>
                      3. Rapid Diagnostic Test (RDT) Redistribution
                    </div>
                    <div style={{ fontSize: '12px', color: '#57534e', marginTop: '2px' }}>
                      {alert.protocols.diagnostic_kits.description}
                    </div>
                    <div style={{ fontSize: '11px', color: '#78716c', marginTop: '4px' }}>
                      Recipients: <strong>{alert.protocols.diagnostic_kits.recipients}</strong> • Quantity: <strong>350 Combo Test Kits</strong>
                    </div>
                  </div>
                </div>

                <button
                  disabled={executedProtocols.diagnostic_kits}
                  onClick={() => handleTrigger('diagnostic_kits', 'Rapid Diagnostic Kits Push', alert.protocols.diagnostic_kits)}
                  style={{
                    padding: '9px 18px',
                    borderRadius: '8px',
                    border: 'none',
                    background: executedProtocols.diagnostic_kits ? '#15803d' : '#7e22ce',
                    color: 'white',
                    fontSize: '12px',
                    fontWeight: 800,
                    cursor: executedProtocols.diagnostic_kits ? 'default' : 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px'
                  }}
                >
                  {executedProtocols.diagnostic_kits ? (
                    <>
                      <CheckCircle2 size={15} /> 350 RDT Kits Dispatched
                    </>
                  ) : (
                    <>
                      <Send size={14} /> 1-Click Push 350 RDT Kits
                    </>
                  )}
                </button>
              </div>

            </div>
          </div>

        </div>

        {/* Footer */}
        <div style={{
          background: '#fcfaf6',
          borderTop: '1px solid #e7ded0',
          padding: '14px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderBottomLeftRadius: '14px',
          borderBottomRightRadius: '14px'
        }}>
          <div style={{ fontSize: '11px', color: '#78716c' }}>
            Integrated with District IDSP (Integrated Disease Surveillance Programme) & National Vector Borne Disease Control.
          </div>
          <button
            onClick={onClose}
            className="btn-subtle"
            style={{ padding: '8px 18px', fontSize: '13px', fontWeight: 700 }}
          >
            Close Outbreak Briefing
          </button>
        </div>

      </div>
    </div>
  );
}
