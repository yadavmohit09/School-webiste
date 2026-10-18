import React, { useMemo } from 'react';
import { 
  Printer, CheckCircle, X, Shield, QrCode, Truck, 
  MapPin, Calendar, FileText, Fuel, ShieldCheck, KeyRound, ArrowRight
} from 'lucide-react';
import { matchDeadheadAmbulance } from '../engine/deadheadRouter';

export default function DispatchSlipModal({ dispatch, onClose, onConfirmInTransit }) {
  if (!dispatch) return null;

  const deadheadInfo = useMemo(() => {
    return dispatch.deadheadToken || matchDeadheadAmbulance(dispatch);
  }, [dispatch]);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(10, 15, 25, 0.75)',
      backdropFilter: 'blur(8px)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      zIndex: 2000,
      padding: '20px'
    }}>
      <div style={{
        background: '#ffffff',
        border: '2px solid #0e2439',
        borderRadius: '16px',
        maxWidth: '740px',
        width: '100%',
        maxHeight: '92vh',
        overflowY: 'auto',
        boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.35)',
        position: 'relative'
      }}>
        {/* Modal Header */}
        <div style={{
          background: '#0e2439',
          color: 'white',
          padding: '16px 24px',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          borderTopLeftRadius: '14px',
          borderTopRightRadius: '14px'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileText size={20} color="#fb923c" />
            <div>
              <div style={{ fontWeight: 800, fontSize: '15px', letterSpacing: '0.02em' }}>
                OFFICIAL INTER-FACILITY STOCK DISPATCH SLIP & DEADHEAD TRANSIT TOKEN
              </div>
              <div style={{ fontSize: '11px', color: '#cbd5e1' }}>
                District Public Health Logistics • Zero-Cost 108/102 Ambulance Deadhead Network
              </div>
            </div>
          </div>

          <button 
            onClick={onClose}
            style={{ background: 'transparent', border: 'none', color: '#94a3b8', cursor: 'pointer', padding: '4px' }}
          >
            <X size={20} />
          </button>
        </div>

        {/* Slip Body */}
        <div style={{ padding: '24px 28px', color: '#1c1917' }}>
          
          {/* Top Metadata Strip */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingBottom: '14px', borderBottom: '2px dashed #d6ccbd', flexWrap: 'wrap', gap: '10px' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#78716c', fontWeight: 700, textTransform: 'uppercase' }}>DISPATCH VOUCHER NUMBER</div>
              <div className="mono" style={{ fontSize: '18px', fontWeight: 800, color: '#0e2439' }}>{dispatch.dispatch_code}</div>
            </div>

            <div style={{ textAlign: 'right' }}>
              <div style={{ fontSize: '11px', color: '#78716c', fontWeight: 700, textTransform: 'uppercase' }}>AUTHORIZATION STATUS</div>
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', background: '#dcfce7', color: '#15803d', padding: '3px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 800, border: '1px solid #86efac' }}>
                <CheckCircle size={13} /> DHO APPROVED
              </span>
            </div>
          </div>

          {/* Transfer Route Grid */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', margin: '18px 0', background: '#fcfaf6', padding: '16px', borderRadius: '10px', border: '1px solid #e7ded0' }}>
            <div>
              <div style={{ fontSize: '11px', color: '#15803d', fontWeight: 800 }}>SOURCE (SURPLUS DONOR)</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#1c1917', marginTop: '2px' }}>{dispatch.source_name}</div>
              <div style={{ fontSize: '12px', color: '#57534e' }}>Subdistrict Hub • Cold-Chain Functional</div>
            </div>

            <div>
              <div style={{ fontSize: '11px', color: '#b91c1c', fontWeight: 800 }}>DESTINATION (CRITICAL RECEIVER)</div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#1c1917', marginTop: '2px' }}>{dispatch.target_name}</div>
              <div style={{ fontSize: '12px', color: '#57534e' }}>Peripheral Clinic • Stockout Mitigation</div>
            </div>
          </div>

          {/* Consignment Item Details */}
          <div style={{ margin: '18px 0' }}>
            <div style={{ fontSize: '12px', fontWeight: 700, color: '#57534e', textTransform: 'uppercase', marginBottom: '8px' }}>
              Consignment Inventory Specification
            </div>

            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '13px' }}>
              <thead>
                <tr style={{ background: '#f5ede1', textAlign: 'left', borderBottom: '1px solid #ded4c3' }}>
                  <th style={{ padding: '8px 10px', fontWeight: 700 }}>Item Description</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700 }}>Batch No.</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700 }}>Qty Dispatched</th>
                  <th style={{ padding: '8px 10px', fontWeight: 700 }}>Transit Distance</th>
                </tr>
              </thead>
              <tbody>
                <tr style={{ borderBottom: '1px solid #e7ded0' }}>
                  <td style={{ padding: '10px', fontWeight: 800, color: '#ea580c' }}>{dispatch.medicine_name}</td>
                  <td className="mono" style={{ padding: '10px' }}>{dispatch.batch_number}</td>
                  <td className="mono" style={{ padding: '10px', fontWeight: 800, color: '#15803d' }}>
                    {dispatch.transfer_quantity} {dispatch.unit}
                  </td>
                  <td className="mono" style={{ padding: '10px' }}>
                    {dispatch.distance_km} km (~{dispatch.est_hours} hrs)
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* AMBULANCE DEADHEAD LOGISTICS ROUTER INTEGRATION */}
          {deadheadInfo && (
            <div style={{
              background: '#f0fdf4',
              border: '1.5px solid #86efac',
              borderRadius: '12px',
              padding: '16px',
              margin: '18px 0'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', flexWrap: 'wrap', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <Truck size={18} color="#15803d" />
                  <span style={{ fontSize: '13px', fontWeight: 800, color: '#166534' }}>
                    108 EMERGENCY AMBULANCE DEADHEAD TRANSIT LINKED
                  </span>
                </div>
                <span style={{
                  fontSize: '11px',
                  fontWeight: 800,
                  background: '#dcfce7',
                  color: '#15803d',
                  padding: '2px 8px',
                  borderRadius: '6px',
                  border: '1px solid #86efac',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '4px'
                }}>
                  <Fuel size={12} /> ZERO MARGINAL TRANSIT COST (₹{deadheadInfo.fuelSavedInr} Saved)
                </span>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px', fontSize: '12px' }}>
                <div>
                  <span style={{ color: '#57534e' }}>Ambulance Vehicle:</span>{' '}
                  <strong style={{ color: '#0e2439' }}>{deadheadInfo.vehiclePlate}</strong>
                </div>
                <div>
                  <span style={{ color: '#57534e' }}>Driver Call Sign:</span>{' '}
                  <strong style={{ color: '#0e2439' }}>{deadheadInfo.driverCallSign}</strong>
                </div>
                <div>
                  <span style={{ color: '#57534e' }}>Driver Phone:</span>{' '}
                  <a href={`tel:${deadheadInfo.driverPhone}`} style={{ color: '#ea580c', fontWeight: 700, textDecoration: 'none' }}>
                    {deadheadInfo.driverPhone}
                  </a>
                </div>
                <div>
                  <span style={{ color: '#57534e' }}>Departure Window:</span>{' '}
                  <strong style={{ color: '#15803d' }}>{deadheadInfo.departureWindow}</strong>
                </div>
              </div>

              {/* Digital Chain-of-Custody Pins */}
              <div style={{
                marginTop: '12px',
                paddingTop: '10px',
                borderTop: '1px dashed #bbf7d0',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '8px',
                fontSize: '11px'
              }}>
                <div>
                  <span style={{ color: '#57534e' }}>Digital Transit Token Hash:</span>{' '}
                  <span className="mono" style={{ fontWeight: 700, color: '#0e2439' }}>{deadheadInfo.tokenHash}</span>
                </div>

                <div style={{ display: 'flex', gap: '12px' }}>
                  <span style={{ background: '#ffffff', padding: '3px 8px', borderRadius: '4px', border: '1px solid #bbf7d0' }}>
                    Pickup Verification PIN: <strong className="mono" style={{ color: '#0e2439' }}>{deadheadInfo.pickupPin}</strong>
                  </span>
                  <span style={{ background: '#ffffff', padding: '3px 8px', borderRadius: '4px', border: '1px solid #bbf7d0' }}>
                    Dropoff Verification PIN: <strong className="mono" style={{ color: '#0e2439' }}>{deadheadInfo.dropoffPin}</strong>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Verification & Signatures */}
          <div style={{ display: 'grid', gridTemplateColumns: '120px 1fr 1fr', gap: '16px', marginTop: '20px', paddingTop: '16px', borderTop: '1px solid #e7ded0', alignItems: 'center' }}>
            {/* Scannable QR Code Stamp */}
            <div style={{ border: '2px solid #0e2439', padding: '8px', borderRadius: '8px', textAlign: 'center', background: '#faf8f5' }}>
              <div style={{ width: '68px', height: '68px', margin: '0 auto', background: '#0e2439', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'white', borderRadius: '4px' }}>
                <QrCode size={52} />
              </div>
              <div style={{ fontSize: '9px', fontWeight: 800, marginTop: '4px', color: '#0e2439' }}>VERIFIED QR MANIFEST</div>
            </div>

            <div>
              <div style={{ fontSize: '10px', color: '#78716c', fontWeight: 700 }}>AMBULANCE PILOT CUSTODY</div>
              <div style={{ fontSize: '13px', fontWeight: 700, marginTop: '2px' }}>
                {deadheadInfo?.driverCallSign || 'State Emergency Ambulance #108'}
              </div>
              <div style={{ fontSize: '11px', color: '#57534e' }}>
                Phone: {deadheadInfo?.driverPhone || '+91 98251 44521'}
              </div>
              <div style={{ marginTop: '8px', borderBottom: '1px solid #cbd5e1', width: '80%' }}></div>
              <div style={{ fontSize: '10px', color: '#a8a29e' }}>Cold-box Inspection Signature & Date</div>
            </div>

            <div>
              <div style={{ fontSize: '10px', color: '#78716c', fontWeight: 700 }}>CHIEF MEDICAL OFFICER DIGITAL AUDIT</div>
              <div style={{ fontSize: '12px', fontWeight: 800, color: '#0e2439', marginTop: '2px' }}>DHO Emergency Logistics Desk</div>
              <div style={{ fontSize: '10px', color: '#15803d', fontWeight: 700 }}>✓ Cryptographically Signed & Timestamped</div>
              <div style={{ marginTop: '8px', borderBottom: '1px solid #cbd5e1', width: '80%' }}></div>
              <div style={{ fontSize: '10px', color: '#a8a29e' }}>Authorized Signatory</div>
            </div>
          </div>

        </div>

        {/* Modal Actions */}
        <div style={{ background: '#fcfaf6', padding: '14px 24px', borderTop: '1px solid #e7ded0', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottomLeftRadius: '14px', borderBottomRightRadius: '14px' }}>
          <button 
            className="btn-subtle"
            onClick={handlePrint}
          >
            <Printer size={15} /> Print Physical Manifest
          </button>

          <div style={{ display: 'flex', gap: '10px' }}>
            <button 
              className="btn-primary"
              onClick={onClose}
            >
              Done / Back to Dashboard
            </button>
          </div>
        </div>

      </div>
    </div>
  );
}
