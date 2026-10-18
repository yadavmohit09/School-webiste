/* SmartHealth District Pulse - Automated WhatsApp & SMS Escalation Dispatch Service */

/**
 * Simulates HMAC-SHA256 signature generation for zero-login, 1-click mobile authorization
 */
export function generateSignedAuthToken(facilityId, actionCode, timestamp = Date.now()) {
  const secretKey = 'SMARTHEALTH_DISTRICT_PULSE_HMAC_SECRET';
  const rawString = `${facilityId}:${actionCode}:${timestamp}:${secretKey}`;
  
  // Lightweight hash generator for browser demonstration
  let hash = 0;
  for (let i = 0; i < rawString.length; i++) {
    const char = rawString.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash |= 0;
  }
  const hexHash = Math.abs(hash).toString(16).padStart(8, '0');
  return `sec_${hexHash}_${timestamp.toString(36)}`;
}

/**
 * Creates standardized, actionable emergency escalation dispatches
 * for Chief Medical Officer (CMO/DHO) mobile dispatch.
 */
export function createEscalationDispatch({
  alertType, // 'CRITICAL_STOCKOUT' | 'DOCTOR_ABSENTEEISM' | 'BED_SATURATION'
  facilityName,
  facilityCode,
  details,
  recipientPhone = '+91 98250 12345', // District CMO Emergency Line
  dispatchCode = `DISP-${Math.floor(100000 + Math.random() * 900000)}`
}) {
  const token = generateSignedAuthToken(facilityCode, dispatchCode);
  const authUrl = `https://districtpulse.gov.in/quick-auth?dispatch=${dispatchCode}&token=${token}&cmo=verified`;

  let whatsappMessage = '';
  let smsMessage = '';

  if (alertType === 'CRITICAL_STOCKOUT') {
    whatsappMessage = 
`*🚨 SMARTHEALTH DISTRICT EMERGENCY ESCALATION*
*FACILITY:* ${facilityName} (${facilityCode})
*SEVERITY:* CRITICAL MEDICINE STOCKOUT (< 2.0 Days of Supply)
*DEFICIT:* ${details.drugName || 'Inj. Artesunate 60mg'} (Only ${details.availableQty || 24} units remaining)
*RECOMMENDED ACTION:* Dispatch ${details.transferQty || 120} units from ${details.donorName || 'CHC Kadana'} (${details.distanceKm || 14.2} km)

👉 *1-CLICK CMO AUTHORIZATION LINK:*
${authUrl}

_Authorized couriers and 108 drivers will be notified automatically upon tap._`;

    smsMessage = 
`[SMARTHEALTH ALERT] Critical stockout at ${facilityName}. Transfer ${details.transferQty || 120} units ${details.drugName || 'Artesunate'} from ${details.donorName || 'CHC Kadana'}. 1-Click Auth: ${authUrl} or reply 'APPROVE ${dispatchCode}'`;

  } else if (alertType === 'DOCTOR_ABSENTEEISM') {
    whatsappMessage = 
`*⚠️ CLINICAL STAFFING CRISIS ALERT*
*FACILITY:* ${facilityName} (${facilityCode})
*CRISIS:* Solo Medical Officer unannounced absence on morning shift.
*QUEUE STATUS:* ${details.footfall || 35} patients waiting (Wait time > 75 mins).
*MITIGATION:* District Tele-triage routed to Dr. Verma (DH Devgadh).

👉 *1-CLICK DISPATCH MOBILE MEDICAL UNIT:*
${authUrl}`;

    smsMessage = 
`[STAFFING CRISIS] Solo MO absent at ${facilityName}. ${details.footfall || 35} patients waiting. Tele-consult routed. Deploy Mobile Unit: ${authUrl}`;
  }

  return {
    dispatchCode,
    recipientPhone,
    recipientRole: 'Chief Medical Officer / DHO Emergency Desk',
    sentAt: new Date().toLocaleTimeString(),
    authToken: token,
    authUrl,
    whatsappMessage,
    smsMessage,
    webhookPayload: {
      provider: 'Gupshup / WhatsApp Business API v17.0',
      to: recipientPhone,
      template_id: 'district_emergency_escalation_v2',
      dynamic_variables: {
        facility_name: facilityName,
        action_url: authUrl,
        dispatch_code: dispatchCode
      }
    }
  };
}
