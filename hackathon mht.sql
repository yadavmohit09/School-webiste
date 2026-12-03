-- ==============================================================================
-- ArogyaPulse / District Public Health OS - Production-Grade Supabase Schema
-- Architecture: PostGIS-enabled geospatial relational telemetry & mutual aid
-- ==============================================================================

-- 1. EXTENSIONS & PREREQUISITES
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Attempt PostGIS if available in Supabase, else fallback to standard numeric coordinates
DO $$ 
BEGIN
  CREATE EXTENSION IF NOT EXISTS "postgis";
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'PostGIS not installed or permitted; falling back to numeric latitude/longitude calculations.';
END $$;

-- 2. ENUM TYPES
DO $$ BEGIN
  CREATE TYPE facility_tier AS ENUM ('SUBCENTRE', 'PHC', 'CHC', 'SDH', 'DISTRICT_HOSPITAL');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE medicine_category AS ENUM (
    'ANTIBIOTIC', 
    'ANALGESIC_ANTIPYRETIC', 
    'MATERNAL_HEALTH', 
    'IV_FLUIDS', 
    'ANTIVENOM_ANTIRABIES', 
    'CHRONIC_CARE', 
    'PEDIATRIC_FORMULATION'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE stock_alert_level AS ENUM ('NORMAL', 'WATCHLIST', 'CRITICAL', 'DEPLETED');
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE staff_role AS ENUM (
    'MEDICAL_OFFICER', 
    'PHARMACIST', 
    'STAFF_NURSE', 
    'ANM', 
    'LAB_TECHNICIAN', 
    'ADMIN_DATA_ENTRY'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE attendance_state AS ENUM (
    'PRESENT', 
    'ON_APPROVED_LEAVE', 
    'EMERGENCY_DEPLOYED', 
    'UNAUTHORIZED_ABSENT'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE bed_classification AS ENUM (
    'GENERAL_MALE', 
    'GENERAL_FEMALE', 
    'MATERNITY_DELIVERY', 
    'EMERGENCY_STABILIZATION', 
    'PEDIATRIC', 
    'ICU_OXYGENATED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

DO $$ BEGIN
  CREATE TYPE dispatch_lifecycle AS ENUM (
    'PROPOSED_AUTOMATED', 
    'DHO_APPROVED', 
    'PACKED_IN_TRANSIT', 
    'RECEIVED_CONFIRMED', 
    'REJECTED_CANCELLED'
  );
EXCEPTION WHEN duplicate_object THEN null; END $$;

-- 3. CORE ENTITIES

-- 3.1 HEALTH FACILITIES
CREATE TABLE IF NOT EXISTS health_facilities (
    facility_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_code VARCHAR(20) UNIQUE NOT NULL,
    official_name VARCHAR(120) NOT NULL,
    tier facility_tier NOT NULL,
    district_name VARCHAR(80) NOT NULL,
    subdistrict_block VARCHAR(80) NOT NULL,
    latitude DOUBLE PRECISION NOT NULL,
    longitude DOUBLE PRECISION NOT NULL,
    catchment_population INTEGER NOT NULL DEFAULT 5000,
    emergency_contact VARCHAR(20) NOT NULL,
    power_backup_available BOOLEAN DEFAULT TRUE,
    cold_chain_functional BOOLEAN DEFAULT TRUE,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_health_facilities_tier ON health_facilities(tier);
CREATE INDEX IF NOT EXISTS idx_health_facilities_district ON health_facilities(district_name);
CREATE INDEX IF NOT EXISTS idx_health_facilities_coords ON health_facilities(latitude, longitude);

-- 3.2 MEDICINE MASTER CATALOG
CREATE TABLE IF NOT EXISTS medicine_catalog (
    medicine_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    drug_code VARCHAR(30) UNIQUE NOT NULL,
    generic_name VARCHAR(150) NOT NULL,
    dosage_form VARCHAR(50) NOT NULL, -- e.g., 'Tablet 500mg', 'Injection 60mg/ml', 'Syrup 60ml'
    category medicine_category NOT NULL,
    standard_unit VARCHAR(30) NOT NULL DEFAULT 'UNITS', -- 'TABLETS', 'VIALS', 'BOTTLES'
    min_safety_days_target INTEGER NOT NULL DEFAULT 15,
    lead_time_days INTEGER NOT NULL DEFAULT 3,
    is_essential_list BOOLEAN DEFAULT TRUE,
    seasonal_surge_vulnerable BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_medicine_catalog_code ON medicine_catalog(drug_code);
CREATE INDEX IF NOT EXISTS idx_medicine_catalog_cat ON medicine_catalog(category);

-- 3.3 REAL-TIME MEDICINE INVENTORY (PER FACILITY)
CREATE TABLE IF NOT EXISTS medicine_inventory (
    inventory_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID NOT NULL REFERENCES health_facilities(facility_id) ON DELETE CASCADE,
    medicine_id UUID NOT NULL REFERENCES medicine_catalog(medicine_id) ON DELETE RESTRICT,
    batch_number VARCHAR(50) NOT NULL,
    current_stock INTEGER NOT NULL CHECK (current_stock >= 0),
    reserved_for_dispatch INTEGER NOT NULL DEFAULT 0 CHECK (reserved_for_dispatch >= 0),
    daily_burn_rate_7d DOUBLE PRECISION NOT NULL DEFAULT 1.0,
    expiry_date DATE NOT NULL,
    last_dispensed_at TIMESTAMPTZ,
    last_received_at TIMESTAMPTZ,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_facility_medicine_batch UNIQUE (facility_id, medicine_id, batch_number),
    CONSTRAINT chk_stock_non_negative CHECK (current_stock >= reserved_for_dispatch)
);

CREATE INDEX IF NOT EXISTS idx_med_inventory_facility ON medicine_inventory(facility_id);
CREATE INDEX IF NOT EXISTS idx_med_inventory_medicine ON medicine_inventory(medicine_id);
CREATE INDEX IF NOT EXISTS idx_med_inventory_expiry ON medicine_inventory(expiry_date);

-- 3.4 GRANULAR FOOTFALL & HOURLY QUEUE TELEMETRY
CREATE TABLE IF NOT EXISTS footfall_logs (
    log_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID NOT NULL REFERENCES health_facilities(facility_id) ON DELETE CASCADE,
    recorded_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    opd_queue_depth INTEGER NOT NULL DEFAULT 0,
    triaged_patients_count INTEGER NOT NULL DEFAULT 0,
    median_wait_time_minutes INTEGER NOT NULL DEFAULT 15,
    surging_flag BOOLEAN DEFAULT FALSE,
    reported_by_staff_id UUID
);

CREATE INDEX IF NOT EXISTS idx_footfall_facility_time ON footfall_logs(facility_id, recorded_at DESC);

-- 3.5 SYNDROMIC & SYMPTOM INTAKE TELEMETRY (AI-ASSISTED TRIAGE)
CREATE TABLE IF NOT EXISTS symptom_logs (
    symptom_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID NOT NULL REFERENCES health_facilities(facility_id) ON DELETE CASCADE,
    timestamp TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    syndrome_cluster VARCHAR(80) NOT NULL, -- e.g., 'ACUTE_FEBRILE_ILLNESS', 'ACUTE_DIARRHEA', 'RESPIRATORY_DISTRESS'
    patient_age_group VARCHAR(20) NOT NULL, -- 'INFANT', 'CHILD', 'ADULT', 'GERIATRIC'
    triage_priority VARCHAR(20) NOT NULL DEFAULT 'ROUTINE', -- 'CRITICAL', 'URGENT', 'ROUTINE'
    voice_transcript_raw TEXT,
    extracted_symptoms JSONB DEFAULT '[]'::jsonb,
    provisional_notes TEXT
);

CREATE INDEX IF NOT EXISTS idx_symptom_cluster ON symptom_logs(syndrome_cluster);
CREATE INDEX IF NOT EXISTS idx_symptom_facility_time ON symptom_logs(facility_id, timestamp DESC);

-- 3.6 STAFF ATTENDANCE & CRITICAL ABSENTEEISM TRACKER
CREATE TABLE IF NOT EXISTS staff_attendance (
    attendance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID NOT NULL REFERENCES health_facilities(facility_id) ON DELETE CASCADE,
    staff_member_id UUID NOT NULL,
    staff_member_name VARCHAR(100) NOT NULL,
    role staff_role NOT NULL,
    shift_date DATE NOT NULL,
    status attendance_state NOT NULL DEFAULT 'PRESENT',
    check_in_time TIMESTAMPTZ,
    check_out_time TIMESTAMPTZ,
    is_tele_consult_active BOOLEAN DEFAULT FALSE,
    absence_reason TEXT,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_staff_shift UNIQUE (facility_id, staff_member_id, shift_date)
);

CREATE INDEX IF NOT EXISTS idx_staff_attendance_facility_date ON staff_attendance(facility_id, shift_date);
CREATE INDEX IF NOT EXISTS idx_staff_attendance_role_status ON staff_attendance(role, status);

-- 3.7 REAL-TIME BED CAPACITIES & OXYGEN VISIBILITY
CREATE TABLE IF NOT EXISTS bed_capacities (
    bed_slot_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    facility_id UUID NOT NULL REFERENCES health_facilities(facility_id) ON DELETE CASCADE,
    bed_type bed_classification NOT NULL,
    total_beds INTEGER NOT NULL CHECK (total_beds >= 0),
    occupied_beds INTEGER NOT NULL CHECK (occupied_beds >= 0),
    under_maintenance INTEGER NOT NULL DEFAULT 0 CHECK (under_maintenance >= 0),
    oxygen_supported_available INTEGER NOT NULL DEFAULT 0,
    last_updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    CONSTRAINT uq_facility_bed_type UNIQUE (facility_id, bed_type),
    CONSTRAINT chk_bed_occupancy CHECK (occupied_beds + under_maintenance <= total_beds)
);

CREATE INDEX IF NOT EXISTS idx_bed_capacities_facility ON bed_capacities(facility_id);

-- 3.8 AUTOMATED DISTRICT STOCK TRANSFER DISPATCHES (MUTUAL AID)
CREATE TABLE IF NOT EXISTS stock_transfer_dispatches (
    dispatch_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispatch_code VARCHAR(30) UNIQUE NOT NULL,
    source_facility_id UUID NOT NULL REFERENCES health_facilities(facility_id) ON DELETE RESTRICT,
    target_facility_id UUID NOT NULL REFERENCES health_facilities(facility_id) ON DELETE RESTRICT,
    medicine_id UUID NOT NULL REFERENCES medicine_catalog(medicine_id) ON DELETE RESTRICT,
    batch_number VARCHAR(50) NOT NULL,
    quantity_units INTEGER NOT NULL CHECK (quantity_units > 0),
    transit_distance_km DOUBLE PRECISION NOT NULL,
    estimated_transit_hours DOUBLE PRECISION NOT NULL,
    status dispatch_lifecycle NOT NULL DEFAULT 'PROPOSED_AUTOMATED',
    algorithmic_urgency_score DOUBLE PRECISION NOT NULL,
    rebalance_rationale TEXT,
    approved_by VARCHAR(100),
    proposed_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    dispatched_at TIMESTAMPTZ,
    delivered_at TIMESTAMPTZ,
    CONSTRAINT chk_distinct_facilities CHECK (source_facility_id <> target_facility_id)
);

CREATE INDEX IF NOT EXISTS idx_dispatch_status ON stock_transfer_dispatches(status);
CREATE INDEX IF NOT EXISTS idx_dispatch_source ON stock_transfer_dispatches(source_facility_id);
CREATE INDEX IF NOT EXISTS idx_dispatch_target ON stock_transfer_dispatches(target_facility_id);

-- 4. HIGH-PERFORMANCE MATERIALIZED & VIRTUAL TELEMETRY VIEWS

-- 4.1 Real-Time Stockout Vulnerability View
CREATE OR REPLACE VIEW v_stockout_vulnerabilities AS
SELECT 
    mi.inventory_id,
    hf.facility_id,
    hf.official_name AS facility_name,
    hf.tier AS facility_tier,
    hf.latitude,
    hf.longitude,
    mc.medicine_id,
    mc.generic_name AS medicine_name,
    mc.dosage_form,
    mc.category,
    mi.batch_number,
    mi.current_stock,
    mi.reserved_for_dispatch,
    (mi.current_stock - mi.reserved_for_dispatch) AS net_available_stock,
    mi.daily_burn_rate_7d,
    ROUND(
        CASE 
            WHEN mi.daily_burn_rate_7d <= 0 THEN 999.0
            ELSE (mi.current_stock - mi.reserved_for_dispatch)::NUMERIC / mi.daily_burn_rate_7d::NUMERIC 
        END, 1
    ) AS days_of_supply_remaining,
    CASE 
        WHEN (mi.current_stock - mi.reserved_for_dispatch) <= 0 THEN 'DEPLETED'::stock_alert_level
        WHEN (mi.current_stock - mi.reserved_for_dispatch)::NUMERIC / NULLIF(mi.daily_burn_rate_7d, 0) < 3.0 THEN 'CRITICAL'::stock_alert_level
        WHEN (mi.current_stock - mi.reserved_for_dispatch)::NUMERIC / NULLIF(mi.daily_burn_rate_7d, 0) < 7.0 THEN 'WATCHLIST'::stock_alert_level
        ELSE 'NORMAL'::stock_alert_level
    END AS alert_level,
    mi.expiry_date,
    mi.updated_at
FROM medicine_inventory mi
JOIN health_facilities hf ON mi.facility_id = hf.facility_id
JOIN medicine_catalog mc ON mi.medicine_id = mc.medicine_id
WHERE hf.is_active = TRUE;

-- 4.2 Facility Operational Readiness Aggregate View
CREATE OR REPLACE VIEW v_facility_operational_readiness AS
SELECT 
    hf.facility_id,
    hf.official_name,
    hf.facility_code,
    hf.tier,
    hf.subdistrict_block,
    hf.latitude,
    hf.longitude,
    COALESCE(SUM(bc.total_beds), 0) AS total_beds,
    COALESCE(SUM(bc.occupied_beds), 0) AS total_occupied_beds,
    ROUND(
        CASE 
            WHEN COALESCE(SUM(bc.total_beds), 0) = 0 THEN 0.0
            ELSE (SUM(bc.occupied_beds)::NUMERIC / SUM(bc.total_beds)::NUMERIC) * 100 
        END, 1
    ) AS bed_occupancy_percentage,
    COUNT(DISTINCT sa.staff_member_id) FILTER (WHERE sa.role = 'MEDICAL_OFFICER' AND sa.status = 'PRESENT') AS active_doctors,
    COUNT(DISTINCT sa.staff_member_id) FILTER (WHERE sa.role = 'MEDICAL_OFFICER') AS total_rostered_doctors,
    COUNT(DISTINCT vsv.inventory_id) FILTER (WHERE vsv.alert_level IN ('CRITICAL', 'DEPLETED')) AS critical_stockout_drugs
FROM health_facilities hf
LEFT JOIN bed_capacities bc ON hf.facility_id = bc.facility_id
LEFT JOIN staff_attendance sa ON hf.facility_id = sa.facility_id AND sa.shift_date = CURRENT_DATE
LEFT JOIN v_stockout_vulnerabilities vsv ON hf.facility_id = vsv.facility_id
GROUP BY hf.facility_id, hf.official_name, hf.facility_code, hf.tier, hf.subdistrict_block, hf.latitude, hf.longitude;

-- 5. TRIGGERS & AUTOMATION

-- Automatically update timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = TIMEZONE('utc'::text, NOW());
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER trg_medicine_inventory_updated_at
    BEFORE UPDATE ON medicine_inventory
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER trg_health_facilities_updated_at
    BEFORE UPDATE ON health_facilities
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- Atomic inventory reservation upon dispatch approval
CREATE OR REPLACE FUNCTION reserve_stock_on_dispatch_approval()
RETURNS TRIGGER AS $$
BEGIN
    IF (NEW.status = 'DHO_APPROVED' AND (OLD.status IS NULL OR OLD.status = 'PROPOSED_AUTOMATED')) THEN
        -- Verify sufficient free inventory exists at source
        IF (SELECT (current_stock - reserved_for_dispatch) FROM medicine_inventory 
            WHERE facility_id = NEW.source_facility_id 
              AND medicine_id = NEW.medicine_id 
              AND batch_number = NEW.batch_number) < NEW.quantity_units THEN
            RAISE EXCEPTION 'Insufficient unreserved stock at source facility for transfer approval.';
        END IF;

        UPDATE medicine_inventory 
        SET reserved_for_dispatch = reserved_for_dispatch + NEW.quantity_units
        WHERE facility_id = NEW.source_facility_id 
          AND medicine_id = NEW.medicine_id 
          AND batch_number = NEW.batch_number;
    END IF;

    -- Release reservation and deduct when physically packed in transit
    IF (NEW.status = 'PACKED_IN_TRANSIT' AND OLD.status = 'DHO_APPROVED') THEN
        UPDATE medicine_inventory 
        SET current_stock = current_stock - NEW.quantity_units,
            reserved_for_dispatch = reserved_for_dispatch - NEW.quantity_units
        WHERE facility_id = NEW.source_facility_id 
          AND medicine_id = NEW.medicine_id 
          AND batch_number = NEW.batch_number;
        NEW.dispatched_at = TIMEZONE('utc'::text, NOW());
    END IF;

    -- Add to target inventory once confirmed received
    IF (NEW.status = 'RECEIVED_CONFIRMED' AND OLD.status = 'PACKED_IN_TRANSIT') THEN
        INSERT INTO medicine_inventory (facility_id, medicine_id, batch_number, current_stock, reserved_for_dispatch, daily_burn_rate_7d, expiry_date, last_received_at)
        VALUES (
            NEW.target_facility_id, 
            NEW.medicine_id, 
            NEW.batch_number, 
            NEW.quantity_units, 
            0, 
            1.0, 
            CURRENT_DATE + INTERVAL '1 year', 
            TIMEZONE('utc'::text, NOW())
        )
        ON CONFLICT (facility_id, medicine_id, batch_number) 
        DO UPDATE SET 
            current_stock = medicine_inventory.current_stock + NEW.quantity_units,
            last_received_at = TIMEZONE('utc'::text, NOW());
        NEW.delivered_at = TIMEZONE('utc'::text, NOW());
    END IF;

    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_dispatch_inventory_orchestration
    BEFORE UPDATE ON stock_transfer_dispatches
    FOR EACH ROW
    EXECUTE FUNCTION reserve_stock_on_dispatch_approval();

-- 6. ROW LEVEL SECURITY (RLS) FOR MULTI-TIER PUBLIC HEALTH ACTORS
ALTER TABLE health_facilities ENABLE ROW LEVEL SECURITY;
ALTER TABLE medicine_inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE footfall_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE symptom_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE staff_attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE bed_capacities ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_transfer_dispatches ENABLE ROW LEVEL SECURITY;

-- Anonymous and Frontline Staff read policies (Allow read for authenticated or anon demo keys)
CREATE POLICY "Public read access for facility telemetry" ON health_facilities FOR SELECT USING (true);
CREATE POLICY "Public read access for inventory telemetry" ON medicine_inventory FOR SELECT USING (true);
CREATE POLICY "Public read access for bed capacities" ON bed_capacities FOR SELECT USING (true);
CREATE POLICY "Public read access for attendance" ON staff_attendance FOR SELECT USING (true);
CREATE POLICY "Public read access for dispatches" ON stock_transfer_dispatches FOR SELECT USING (true);
CREATE POLICY "Public read access for symptoms" ON symptom_logs FOR SELECT USING (true);
CREATE POLICY "Public read access for footfall" ON footfall_logs FOR SELECT USING (true);

-- Frontline staff insert telemetry policy
CREATE POLICY "Frontline staff insert triage symptoms" ON symptom_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Frontline staff insert footfall queues" ON footfall_logs FOR INSERT WITH CHECK (true);
CREATE POLICY "Frontline staff update inventory burn" ON medicine_inventory FOR UPDATE USING (true);
CREATE POLICY "District Officers orchestrate dispatches" ON stock_transfer_dispatches FOR ALL USING (true);

-- ==============================================================================
-- 7. ARCHITECTURAL ENHANCEMENT 1: FEFO MEDICINE WASTAGE PREVENTION ENGINE
-- ==============================================================================

-- 7.1 View for Batch-Level FEFO Expiry Risk & At-Risk Surplus
CREATE OR REPLACE VIEW v_fefo_expiry_risk AS
SELECT 
    mi.inventory_id,
    mi.facility_id,
    hf.official_name AS facility_name,
    hf.tier AS facility_tier,
    hf.subdistrict_block,
    hf.latitude,
    hf.longitude,
    mc.medicine_id,
    mc.generic_name AS medicine_name,
    mc.drug_code,
    mc.standard_unit,
    mi.batch_number,
    mi.current_stock,
    mi.reserved_for_dispatch,
    (mi.current_stock - mi.reserved_for_dispatch) AS net_available_stock,
    mi.daily_burn_rate_7d,
    mi.expiry_date,
    CURRENT_DATE AS calculation_date,
    GREATEST(0, (mi.expiry_date - CURRENT_DATE)) AS days_until_expiry,
    ROUND(
        (GREATEST(0, (mi.expiry_date - CURRENT_DATE)) * mi.daily_burn_rate_7d)::NUMERIC, 
        1
    ) AS projected_local_absorption,
    -- AtRiskQuantity = CurrentStock - [(ExpiryDate - CurrentDate) * AvgDailyBurnRate]
    GREATEST(
        0, 
        ROUND(
            (mi.current_stock - (GREATEST(0, (mi.expiry_date - CURRENT_DATE)) * mi.daily_burn_rate_7d))::NUMERIC
        )
    ) AS at_risk_quantity,
    CASE 
        WHEN (mi.expiry_date - CURRENT_DATE) <= 0 THEN 'EXPIRED'
        WHEN (mi.current_stock - (GREATEST(0, (mi.expiry_date - CURRENT_DATE)) * mi.daily_burn_rate_7d)) > 0 THEN 'FEFO_AT_RISK'
        WHEN (mi.expiry_date - CURRENT_DATE) <= 90 THEN 'NEAR_EXPIRY_MONITORED'
        ELSE 'STABLE'
    END AS fefo_risk_tier
FROM medicine_inventory mi
JOIN health_facilities hf ON mi.facility_id = hf.facility_id
JOIN medicine_catalog mc ON mi.medicine_id = mc.medicine_id
WHERE hf.is_active = TRUE AND mi.current_stock > 0;

-- ==============================================================================
-- 8. ARCHITECTURAL ENHANCEMENT 2: SPATIAL EPIDEMIC SURVEILLANCE & OUTBREAK ALERTS
-- ==============================================================================

CREATE TABLE IF NOT EXISTS epidemic_outbreak_alerts (
    alert_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    subdistrict_block VARCHAR(80) NOT NULL,
    syndrome_cluster VARCHAR(80) NOT NULL,
    rolling_3d_avg DOUBLE PRECISION NOT NULL,
    baseline_30d_avg DOUBLE PRECISION NOT NULL,
    percentage_surge DOUBLE PRECISION NOT NULL,
    adjacent_clinics_affected JSONB NOT NULL DEFAULT '[]'::jsonb,
    severity_level VARCHAR(20) NOT NULL DEFAULT 'HIGH', -- 'WATCH', 'HIGH', 'CRITICAL'
    triggered_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL,
    vector_fogging_dispatched BOOLEAN DEFAULT FALSE,
    emergency_iv_fluids_allocated BOOLEAN DEFAULT FALSE,
    rdt_kits_redistributed BOOLEAN DEFAULT FALSE,
    action_taken_by VARCHAR(100),
    resolved_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_outbreak_block ON epidemic_outbreak_alerts(subdistrict_block);
CREATE INDEX IF NOT EXISTS idx_outbreak_syndrome ON epidemic_outbreak_alerts(syndrome_cluster);

-- 8.1 Spatial Outbreak Detection Function (3-Day Rolling vs 30-Day Baseline)
CREATE OR REPLACE FUNCTION detect_spatial_disease_outbreak(
    p_surge_threshold DOUBLE PRECISION DEFAULT 50.0
)
RETURNS TABLE (
    block_name VARCHAR(80),
    syndrome VARCHAR(80),
    clinics_count BIGINT,
    avg_3d_cases DOUBLE PRECISION,
    avg_30d_baseline DOUBLE PRECISION,
    surge_pct DOUBLE PRECISION,
    affected_facility_names TEXT[]
) AS $$
BEGIN
    RETURN QUERY
    WITH clinic_stats AS (
        SELECT 
            hf.subdistrict_block,
            sl.syndrome_cluster,
            hf.official_name,
            COUNT(*) FILTER (WHERE sl.timestamp >= NOW() - INTERVAL '3 days')::DOUBLE PRECISION / 3.0 AS roll_3d,
            GREATEST(1.0, COUNT(*) FILTER (WHERE sl.timestamp >= NOW() - INTERVAL '30 days')::DOUBLE PRECISION / 30.0) AS base_30d
        FROM symptom_logs sl
        JOIN health_facilities hf ON sl.facility_id = hf.facility_id
        GROUP BY hf.subdistrict_block, sl.syndrome_cluster, hf.official_name
    ),
    block_aggregates AS (
        SELECT 
            cs.subdistrict_block,
            cs.syndrome_cluster,
            COUNT(DISTINCT cs.official_name) AS affected_clinics,
            ROUND(AVG(cs.roll_3d)::NUMERIC, 2)::DOUBLE PRECISION AS mean_3d,
            ROUND(AVG(cs.base_30d)::NUMERIC, 2)::DOUBLE PRECISION AS mean_30d,
            ROUND((((AVG(cs.roll_3d) - AVG(cs.base_30d)) / AVG(cs.base_30d)) * 100.0)::NUMERIC, 1)::DOUBLE PRECISION AS surge_rate,
            array_agg(cs.official_name) AS facility_list
        FROM clinic_stats cs
        GROUP BY cs.subdistrict_block, cs.syndrome_cluster
    )
    SELECT 
        ba.subdistrict_block AS block_name,
        ba.syndrome_cluster AS syndrome,
        ba.affected_clinics AS clinics_count,
        ba.mean_3d AS avg_3d_cases,
        ba.mean_30d AS avg_30d_baseline,
        ba.surge_rate AS surge_pct,
        ba.facility_list AS affected_facility_names
    FROM block_aggregates ba
    WHERE ba.affected_clinics >= 2 AND ba.surge_rate >= p_surge_threshold;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 9. ARCHITECTURAL ENHANCEMENT 3: AMBULANCE DEADHEAD LOGISTICS ROUTER
-- ==============================================================================

DO $$ BEGIN
    CREATE TYPE ambulance_status AS ENUM (
        'AT_BASE', 
        'PATIENT_EN_ROUTE_DH', 
        'DEADHEAD_RETURNING', 
        'MAINTENANCE'
    );
EXCEPTION WHEN duplicate_object THEN null; END $$;

CREATE TABLE IF NOT EXISTS ambulance_fleet (
    ambulance_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    vehicle_plate VARCHAR(25) UNIQUE NOT NULL,
    service_type VARCHAR(20) NOT NULL DEFAULT '108_EMERGENCY', -- '108_EMERGENCY', '102_JANANI_MATERNAL'
    driver_call_sign VARCHAR(80) NOT NULL,
    driver_phone VARCHAR(20) NOT NULL,
    base_facility_id UUID NOT NULL REFERENCES health_facilities(facility_id),
    current_status ambulance_status NOT NULL DEFAULT 'AT_BASE',
    destination_facility_id UUID REFERENCES health_facilities(facility_id),
    return_departure_eta TIMESTAMPTZ,
    cargo_capacity_kg INTEGER DEFAULT 60,
    has_cold_box BOOLEAN DEFAULT TRUE,
    updated_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE TABLE IF NOT EXISTS digital_transit_tokens (
    token_id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    dispatch_id UUID NOT NULL REFERENCES stock_transfer_dispatches(dispatch_id) ON DELETE CASCADE,
    ambulance_id UUID NOT NULL REFERENCES ambulance_fleet(ambulance_id),
    transit_token_hash VARCHAR(120) UNIQUE NOT NULL,
    qr_payload_text TEXT NOT NULL,
    estimated_fuel_saved_inr DOUBLE PRECISION NOT NULL DEFAULT 1250.0,
    pickup_verification_pin VARCHAR(6) NOT NULL,
    dropoff_verification_pin VARCHAR(6) NOT NULL,
    chain_of_custody_log JSONB DEFAULT '[]'::jsonb,
    is_verified_pickup BOOLEAN DEFAULT FALSE,
    is_verified_delivered BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT TIMEZONE('utc'::text, NOW()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_transit_dispatch ON digital_transit_tokens(dispatch_id);
CREATE INDEX IF NOT EXISTS idx_transit_token_hash ON digital_transit_tokens(transit_token_hash);

-- ==============================================================================
-- 10. ARCHITECTURAL ENHANCEMENT 4: PUBLIC CITIZEN TRANSPARENCY PORTAL
-- ==============================================================================

CREATE OR REPLACE VIEW v_citizen_facility_status AS
SELECT 
    hf.facility_id,
    hf.official_name,
    hf.tier,
    hf.district_name,
    hf.subdistrict_block,
    hf.emergency_contact,
    -- Doctor availability indicator (binary/shift)
    CASE 
        WHEN COUNT(DISTINCT sa.staff_member_id) FILTER (WHERE sa.role = 'MEDICAL_OFFICER' AND sa.status = 'PRESENT') > 0 THEN 'DOCTOR_AVAILABLE_NOW'
        ELSE 'DOCTOR_ON_EMERGENCY_CALL'
    END AS doctor_duty_status,
    COUNT(DISTINCT sa.staff_member_id) FILTER (WHERE sa.role = 'MEDICAL_OFFICER' AND sa.status = 'PRESENT') AS available_doctors_count,
    -- Essential Life-Saving Drugs (Binary rating: AVAILABLE / LIMITED / OUT_OF_STOCK)
    jsonb_agg(
        DISTINCT jsonb_build_object(
            'drug_name', mc.generic_name,
            'category', mc.category,
            'status', CASE 
                WHEN (mi.current_stock - mi.reserved_for_dispatch) <= 0 THEN 'OUT_OF_STOCK'
                WHEN (mi.current_stock - mi.reserved_for_dispatch) < (mi.daily_burn_rate_7d * 3) THEN 'LIMITED'
                ELSE 'AVAILABLE_FREE'
            END
        )
    ) FILTER (WHERE mc.is_essential_list = TRUE) AS essential_drugs_status,
    -- Rapid Diagnostic Testing Services checklist
    jsonb_build_array(
        jsonb_build_object('test_name', 'Malaria Rapid Test (Pf/Pv)', 'status', 'AVAILABLE', 'turnaround', '15 mins'),
        jsonb_build_object('test_name', 'Dengue NS1 Antigen Test', 'status', 'AVAILABLE', 'turnaround', '20 mins'),
        jsonb_build_object('test_name', 'Blood Sugar / Glucometry', 'status', 'AVAILABLE', 'turnaround', '5 mins'),
        jsonb_build_object('test_name', 'Urine Pregnancy Test (UPT)', 'status', 'AVAILABLE', 'turnaround', '5 mins'),
        jsonb_build_object('test_name', 'Hemoglobin (Hb Meter)', 'status', 'AVAILABLE', 'turnaround', '10 mins')
    ) AS diagnostic_services_checklist,
    hf.updated_at AS last_telemetry_sync
FROM health_facilities hf
LEFT JOIN staff_attendance sa ON hf.facility_id = sa.facility_id AND sa.shift_date = CURRENT_DATE
LEFT JOIN medicine_inventory mi ON hf.facility_id = mi.facility_id
LEFT JOIN medicine_catalog mc ON mi.medicine_id = mc.medicine_id
WHERE hf.is_active = TRUE
GROUP BY hf.facility_id, hf.official_name, hf.tier, hf.district_name, hf.subdistrict_block, hf.emergency_contact, hf.updated_at;
