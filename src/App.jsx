import React, { useState, useMemo, useEffect } from 'react';
import { 
  Building2, Stethoscope, Activity, Radio, Shield, 
  Layers, RefreshCw, AlertOctagon, CheckCircle2, ChevronRight, Bell, HeartPulse, Users
} from 'lucide-react';
import { 
  INITIAL_FACILITIES, 
  MEDICINES, 
  INITIAL_INVENTORY, 
  RECENT_SYMPTOM_LOGS 
} from './data/districtData';
import { 
  computeStockVulnerabilities, 
  solveDistrictMutualAid 
} from './engine/redistributionSolver';
import DhoCommandDashboard from './components/DhoCommandDashboard';
import FrontlineWorkerPortal from './components/FrontlineWorkerPortal';
import CitizenPortal from './components/CitizenPortal';
import LanguageSelector from './components/LanguageSelector';
import { useOfflineSync } from './hooks/useOfflineSync';
import { INITIAL_GRIEVANCES } from './components/GrievanceManagement';

export default function App() {
  const [activeRole, setActiveRole] = useState(() => {
    if (typeof window !== 'undefined') {
      const path = window.location.pathname;
      const hash = window.location.hash;
      const search = window.location.search;
      if (search.includes('role=frontline')) return 'FRONTLINE_KIOSK';
      if (path === '/citizen' || hash === '#citizen' || path.endsWith('/citizen') || search.includes('role=citizen')) {
        return 'CITIZEN_PORTAL';
      }
    }
    return 'DHO_COMMAND';
  });

  const [facilities, setFacilities] = useState(INITIAL_FACILITIES);
  const [inventory, setInventory] = useState(INITIAL_INVENTORY);
  const [symptomLogs, setSymptomLogs] = useState(RECENT_SYMPTOM_LOGS);
  const [approvedDispatches, setApprovedDispatches] = useState({});
  const [grievances, setGrievances] = useState(INITIAL_GRIEVANCES);
  const [systemNotification, setSystemNotification] = useState("");

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const hash = window.location.hash;
      const search = window.location.search;
      if (search.includes('role=frontline')) {
        setActiveRole('FRONTLINE_KIOSK');
      } else if (path === '/citizen' || hash === '#citizen' || path.endsWith('/citizen') || search.includes('role=citizen')) {
        setActiveRole('CITIZEN_PORTAL');
      } else {
        setActiveRole('DHO_COMMAND');
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Offline-First Reconciliation Handler (Timestamp LWW)
  const handleReconcileMutations = (queuedMutations) => {
    let syncedCount = 0;
    queuedMutations.forEach((mut) => {
      syncedCount++;
      if (mut.mutationType === 'TELEMETRY_LOG') {
        setSymptomLogs((prev) => [
          {
            id: `sym-sync-${Date.now()}-${syncedCount}`,
            facility: mut.payload.facility_name,
            time: 'Just synced (Offline Reconciled)',
            syndrome: mut.payload.syndrome,
            patient: `Batch Intake (${mut.payload.footfall} patients)`,
            severity: mut.payload.stockout && mut.payload.stockout !== 'None (Adequate)' ? 'CRITICAL' : 'URGENT',
            transcript: mut.payload.raw_transcript,
            suggested_rx: `Auto-Reconciled LWW: Footfall=${mut.payload.footfall}, Beds=${mut.payload.vacant_beds} free, Stockout=${mut.payload.stockout}`
          },
          ...prev
        ]);
      } else if (mut.mutationType === 'DISPENSE_DRUG') {
        handleDispenseDrug(mut.payload.inventoryId);
      }
    });

    setSystemNotification(`✓ Background Sync: Reconciled ${syncedCount} offline mutations to centralized district backend!`);
    setTimeout(() => setSystemNotification(''), 5500);
  };

  const offlineSyncState = useOfflineSync(handleReconcileMutations);

  // 1. Calculate Live Stock Vulnerabilities with Seasonal & Surge Factors
  const stockList = useMemo(() => {
    return computeStockVulnerabilities(facilities, inventory, MEDICINES);
  }, [facilities, inventory]);

  // 2. Compute Automated Mutual-Aid Redistribution Proposals
  const rawDispatches = useMemo(() => {
    return solveDistrictMutualAid(facilities, stockList, MEDICINES);
  }, [facilities, stockList]);

  // Merge approved statuses
  const dispatches = useMemo(() => {
    return rawDispatches.map(d => ({
      ...d,
      status: approvedDispatches[d.dispatch_id] ? 'DHO_APPROVED' : d.status
    }));
  }, [rawDispatches, approvedDispatches]);

  // Action: Approve Mutual-Aid Transfer Order
  const handleApproveDispatch = (dispatchId) => {
    setApprovedDispatches(prev => ({ ...prev, [dispatchId]: true }));
    const disp = dispatches.find(d => d.dispatch_id === dispatchId);
    if (disp) {
      // Deduct from donor available pool, mark reservation
      setInventory(prev => prev.map(item => {
        if (item.facility_id === disp.source_facility_id && item.medicine_id === disp.medicine_id) {
          return {
            ...item,
            reserved_for_dispatch: (item.reserved_for_dispatch || 0) + disp.transfer_quantity
          };
        }
        return item;
      }));

      setSystemNotification(
        `🚨 DISPATCH AUTHORIZED: Transfer Order ${disp.dispatch_code} approved! Courier dispatched: ${disp.transfer_quantity} ${disp.unit} from ${disp.source_name} to ${disp.target_name} (${disp.distance_km} km).`
      );
      setTimeout(() => setSystemNotification(""), 6000);
    }
  };

  // Action: Authorize FEFO Medicine Wastage Prevention Transfer
  const handleAuthorizeFefoDispatch = (fefoDisp) => {
    setInventory(prev => prev.map(item => {
      if (item.facility_id === fefoDisp.source_facility_id && item.medicine_id === fefoDisp.medicine_id && item.batch_number === fefoDisp.batch_number) {
        return {
          ...item,
          reserved_for_dispatch: (item.reserved_for_dispatch || 0) + fefoDisp.transfer_quantity
        };
      }
      return item;
    }));

    setSystemNotification(
      `🚨 FEFO EXPIRY SALVAGE: Rebalance ${fefoDisp.dispatch_code} authorized! ${fefoDisp.transfer_quantity} ${fefoDisp.unit} rerouted from ${fefoDisp.source_name} to ${fefoDisp.target_name} (${fefoDisp.distance_km} km) to prevent expiry loss!`
    );
    setTimeout(() => setSystemNotification(""), 6000);
  };

  // Action: Execute Spatial Outbreak Protocol (Vector Fogging, IV Fluids, RDT Kits)
  const handleExecuteOutbreakProtocol = (protocolKey, alertData, details) => {
    if (protocolKey === 'emergency_iv_fluids') {
      // Allocate 500 units IV Fluids from Devgadh strategic reserve to Meghraj & Tintoi
      setInventory(prev => prev.map(item => {
        if (item.facility_id === 'fac-dh-01' && item.medicine_id === 'med-pcm-iv') {
          return {
            ...item,
            current_stock: Math.max(0, item.current_stock - 500)
          };
        }
        if (['fac-phc-01', 'fac-phc-02'].includes(item.facility_id) && item.medicine_id === 'med-pcm-iv') {
          return {
            ...item,
            current_stock: item.current_stock + 250
          };
        }
        return item;
      }));
    }

    setSystemNotification(
      `🚨 EPIDEMIC INTERVENTION EXECUTED: ${details?.title || protocolKey} deployed to ${alertData.subdistrict_block}!`
    );
    setTimeout(() => setSystemNotification(""), 6000);
  };

  // Action: Frontline 1-Tap Drug Dispense
  const handleDispenseDrug = (inventoryId) => {
    setInventory(prev => prev.map(item => {
      if (item.inventory_id === inventoryId && item.current_stock > 0) {
        return {
          ...item,
          current_stock: item.current_stock - 1,
          baseline_burn_rate: item.baseline_burn_rate + 0.1
        };
      }
      return item;
    }));
  };

  // Action: Add Live Frontline Symptom Triage
  const handleAddSymptomLog = (newLog) => {
    setSymptomLogs(prev => [newLog, ...prev]);
    // If severe fever, accentuate surge at that facility
    if (newLog.syndrome.toLowerCase().includes("malaria") || newLog.syndrome.toLowerCase().includes("febrile")) {
      setFacilities(prev => prev.map(f => {
        if (f.name.includes("Meghraj")) {
          return { ...f, active_surge: true, surge_multiplier: (f.surge_multiplier || 3.0) + 0.2 };
        }
        return f;
      }));
    }
  };

  // Action: Reset Simulation to Initial Benchmark
  const handleResetSimulation = () => {
    setFacilities(INITIAL_FACILITIES);
    setInventory(INITIAL_INVENTORY);
    setSymptomLogs(RECENT_SYMPTOM_LOGS);
    setApprovedDispatches({});
    setGrievances(INITIAL_GRIEVANCES);
    setSystemNotification("District data reset to default monsoon outbreak benchmark.");
    setTimeout(() => setSystemNotification(""), 3500);
  };

  // Action: Add Citizen Grievance
  const handleAddGrievance = (newGrv) => {
    setGrievances(prev => [newGrv, ...prev]);
    setSystemNotification(`🚨 PUBLIC HEALTH GRIEVANCE REGISTERED: Ticket #${newGrv.ticketId} (${newGrv.facilityName} - ${newGrv.category})`);
    setTimeout(() => setSystemNotification(""), 6000);
  };

  // Action: Resolve Citizen Grievance
  const handleResolveGrievance = (ticketId) => {
    setGrievances(prev => prev.map(g => g.ticketId === ticketId ? {
      ...g,
      status: 'RESOLVED',
      resolutionRemarks: 'Action taken by DHO. Stock replenished / Staff redeployed.'
    } : g));
    setSystemNotification(`✓ Grievance ${ticketId} resolved with official public audit remarks.`);
    setTimeout(() => setSystemNotification(""), 4500);
  };

  // Dedicated, 100% fail-safe navigation handler for DHO Command Center (Home Page)
  const handleSwitchToDho = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (typeof window !== 'undefined' && (window.location.pathname === '/citizen' || window.location.pathname.endsWith('/citizen') || window.location.pathname !== '/')) {
      window.location.href = '/';
      return;
    }
    setActiveRole('DHO_COMMAND');
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState(null, '', '/');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        window.location.href = '/';
      }
    }
    setSystemNotification("✓ District Health Officer (DHO) Command Grid Active • 8 Facilities Connected");
    setTimeout(() => setSystemNotification(""), 3500);
  };

  const handleSwitchToFrontline = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (typeof window !== 'undefined' && window.location.pathname !== '/') {
      window.location.href = '/?role=frontline';
      return;
    }
    setActiveRole('FRONTLINE_KIOSK');
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState(null, '', '/?role=frontline');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        // fallback
      }
    }
  };

  const handleSwitchToCitizen = (e) => {
    if (e && e.preventDefault) e.preventDefault();
    setActiveRole('CITIZEN_PORTAL');
    if (typeof window !== 'undefined') {
      try {
        window.history.pushState(null, '', '/citizen');
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } catch (err) {
        window.location.href = '/citizen';
      }
    }
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      
      {/* GLOBAL COMMAND NAVIGATION BAR - TRADITIONAL HEALTH SYSTEM */}
      <header style={{
        background: '#0e2439',
        borderBottom: '1px solid #233952',
        position: 'sticky',
        top: 0,
        zIndex: 100,
        boxShadow: '0 2px 12px rgba(14, 36, 57, 0.25)'
      }}>
        <div style={{ maxWidth: '1440px', margin: '0 auto', padding: '14px 28px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '16px' }}>
          
          {/* Logo & National Health Emblem - Clickable to Home Page */}
          <a
            href="/"
            onClick={handleSwitchToDho}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '14px', 
              textDecoration: 'none', 
              cursor: 'pointer' 
            }}
            title="Go to Home Page (District Health Officer Command Center)"
          >
            <div style={{
              width: '42px',
              height: '42px',
              borderRadius: '10px',
              background: 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              boxShadow: '0 2px 8px rgba(234, 88, 12, 0.35)'
            }}>
              <Activity size={24} color="#ffffff" />
            </div>

            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <h1 style={{ fontSize: '19px', fontWeight: 800, letterSpacing: '-0.02em', color: '#ffffff' }}>
                  SmartHealth District Pulse
                </h1>
                <span style={{
                  fontSize: '10px',
                  fontWeight: 700,
                  letterSpacing: '0.05em',
                  background: 'rgba(234, 88, 12, 0.2)',
                  color: '#fb923c',
                  padding: '2px 8px',
                  borderRadius: '4px',
                  border: '1px solid rgba(251, 146, 60, 0.4)'
                }}>
                  राष्ट्रीय स्वास्थ्य ग्रिड v2.4
                </span>
              </div>
              <div style={{ fontSize: '12px', color: '#cbd5e1' }}>
                District Public Health Operations & Community Mutual-Aid Network
              </div>
            </div>
          </a>

          {/* Role Switcher & Live Controls */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
            
            {/* View Switcher Toggle */}
            <div style={{
              display: 'flex',
              background: '#091827',
              padding: '4px',
              borderRadius: '10px',
              border: '1px solid rgba(255, 255, 255, 0.12)'
            }}>
              <a
                href="/"
                id="btn-dho-command"
                onClick={handleSwitchToDho}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 16px',
                  borderRadius: '7px',
                  border: activeRole === 'DHO_COMMAND' ? '1.5px solid #fed7aa' : '1px solid transparent',
                  fontSize: '13px',
                  fontWeight: 700,
                  cursor: 'pointer',
                  background: activeRole === 'DHO_COMMAND' ? 'linear-gradient(135deg, #ea580c 0%, #c2410c 100%)' : 'transparent',
                  color: '#ffffff',
                  textDecoration: 'none',
                  boxShadow: activeRole === 'DHO_COMMAND' ? '0 2px 10px rgba(234, 88, 12, 0.5)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <Shield size={15} /> District Health Officer (DHO)
              </a>

              <button
                onClick={handleSwitchToFrontline}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 16px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: activeRole === 'FRONTLINE_KIOSK' ? 'linear-gradient(135deg, #15803d 0%, #166534 100%)' : 'transparent',
                  color: '#ffffff',
                  boxShadow: activeRole === 'FRONTLINE_KIOSK' ? '0 2px 6px rgba(21, 128, 61, 0.4)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <Stethoscope size={15} /> Frontline Clinic Portal (PHC / CHC)
              </button>

              <a
                href="/citizen"
                onClick={handleSwitchToCitizen}
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px',
                  padding: '7px 16px',
                  borderRadius: '7px',
                  border: 'none',
                  fontSize: '13px',
                  fontWeight: 600,
                  cursor: 'pointer',
                  background: activeRole === 'CITIZEN_PORTAL' ? 'linear-gradient(135deg, #0284c7 0%, #0369a1 100%)' : 'transparent',
                  color: '#ffffff',
                  textDecoration: 'none',
                  boxShadow: activeRole === 'CITIZEN_PORTAL' ? '0 2px 6px rgba(2, 132, 199, 0.4)' : 'none',
                  transition: 'all 0.2s ease'
                }}
              >
                <HeartPulse size={15} /> Public Citizen Portal (/citizen)
              </a>
            </div>

            <button
              onClick={handleResetSimulation}
              className="btn-subtle"
              title="Reset all states to initial monsoon benchmark"
              style={{ background: '#1c344d', color: '#f8fafc', borderColor: '#2e4e6f' }}
            >
              <RefreshCw size={14} /> Reset
            </button>

            {/* Global Multi-Language Selector */}
            <LanguageSelector />
          </div>

        </div>

        {/* National Tricolor Accent Ribbon */}
        <div style={{
          height: '3px',
          width: '100%',
          background: 'linear-gradient(90deg, #ea580c 0%, #ea580c 35%, #ffffff 35%, #ffffff 65%, #15803d 65%, #15803d 100%)'
        }} />
      </header>

      {/* SYSTEM BROADCAST NOTIFICATION TOAST */}
      {systemNotification && (
        <div style={{
          background: 'linear-gradient(90deg, #dc2626 0%, #991b1b 100%)',
          color: 'white',
          padding: '12px 24px',
          fontSize: '13px',
          fontWeight: 600,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          boxShadow: '0 4px 15px rgba(220, 38, 38, 0.3)'
        }}>
          <Bell size={16} /> {systemNotification}
        </div>
      )}

      {/* MAIN CONTAINER */}
      <main style={{ maxWidth: activeRole === 'CITIZEN_PORTAL' ? '100%' : '1440px', width: '100%', margin: '0 auto', padding: activeRole === 'CITIZEN_PORTAL' ? '0' : '24px 28px', flex: 1 }}>
        {activeRole === 'CITIZEN_PORTAL' ? (
          <CitizenPortal 
            facilities={facilities} 
            onSwitchToDho={handleSwitchToDho} 
            onSendToFrontlineQueue={handleAddSymptomLog}
            onGrievanceCreated={handleAddGrievance}
            grievances={grievances}
          />
        ) : activeRole === 'DHO_COMMAND' ? (
          <DhoCommandDashboard 
            facilities={facilities}
            stockList={stockList}
            dispatches={dispatches}
            onApproveDispatch={handleApproveDispatch}
            onRefreshSimulation={() => setSystemNotification("Optimization solver updated with latest telemetry.")}
            symptomLogs={symptomLogs}
            inventory={inventory}
            onAuthorizeFefoDispatch={handleAuthorizeFefoDispatch}
            onExecuteOutbreakProtocol={handleExecuteOutbreakProtocol}
            grievances={grievances}
            onResolveGrievance={handleResolveGrievance}
          />
        ) : (
          <FrontlineWorkerPortal 
            stockList={stockList}
            onDispenseDrug={handleDispenseDrug}
            onAddSymptomLog={handleAddSymptomLog}
            facilities={facilities}
            offlineSyncState={offlineSyncState}
          />
        )}
      </main>

      {/* CASUAL TRADITIONAL FOOTER */}
      <footer style={{
        background: '#ffffff',
        borderTop: '1px solid #e7ded0',
        padding: '20px 28px',
        textAlign: 'center',
        fontSize: '13px',
        color: '#78716c'
      }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', marginBottom: '4px' }}>
          <span style={{ color: '#ea580c', fontWeight: 700 }}>SmartHealth District Pulse</span>
          <span>•</span>
          <span>Digital Public Health Operations & Mutual-Aid Grid</span>
        </div>
        <div style={{ fontSize: '11px', color: '#a8a29e' }}>
          Dedicated to Primary Health Centres (PHCs) and Community Health Centres (CHCs) across rural and tribal districts.
        </div>
      </footer>

    </div>
  );
}
