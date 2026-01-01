-- ============================================
-- SHIFTGUARD UK DATABASE SETUP
-- Safe for existing Supabase projects
-- All tables prefixed with sg_ (ShiftGuard)
-- ============================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================
-- TABLE 1: sg_businesses
-- Stores business/customer information
-- ============================================
CREATE TABLE IF NOT EXISTS sg_businesses (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    business_name VARCHAR(255) NOT NULL,
    industry VARCHAR(100),
    employee_count VARCHAR(50),
    contact_email VARCHAR(255),
    contact_phone VARCHAR(50),
    subscription_status VARCHAR(50) DEFAULT 'trial',
    subscription_plan VARCHAR(50),
    stripe_customer_id VARCHAR(255),
    stripe_subscription_id VARCHAR(255),
    trial_ends_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id)
);

-- ============================================
-- TABLE 2: sg_employees
-- Stores employee records
-- ============================================
CREATE TABLE IF NOT EXISTS sg_employees (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES sg_businesses(id) ON DELETE CASCADE,
    first_name VARCHAR(100) NOT NULL,
    last_name VARCHAR(100) NOT NULL,
    email VARCHAR(255),
    phone VARCHAR(50),
    contract_type VARCHAR(50) NOT NULL CHECK (contract_type IN ('zero-hours', 'part-time', 'full-time')),
    start_date DATE NOT NULL,
    average_hours_per_week DECIMAL(5,2),
    guaranteed_hours DECIMAL(5,2),
    guaranteed_hours_offered_at TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'terminated')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABLE 3: sg_shifts
-- Stores shift records
-- ============================================
CREATE TABLE IF NOT EXISTS sg_shifts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES sg_businesses(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES sg_employees(id) ON DELETE CASCADE,
    shift_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    hours DECIMAL(5,2) NOT NULL,
    status VARCHAR(50) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'completed', 'cancelled', 'no-show')),
    cancelled_at TIMESTAMP WITH TIME ZONE,
    cancellation_notice_hours INTEGER,
    cancellation_pay_due DECIMAL(10,2),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABLE 4: sg_compliance_alerts
-- Stores compliance alerts and warnings
-- ============================================
CREATE TABLE IF NOT EXISTS sg_compliance_alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    business_id UUID REFERENCES sg_businesses(id) ON DELETE CASCADE,
    employee_id UUID REFERENCES sg_employees(id) ON DELETE CASCADE,
    alert_type VARCHAR(100) NOT NULL,
    severity VARCHAR(50) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    potential_fine DECIMAL(10,2),
    status VARCHAR(50) DEFAULT 'open' CHECK (status IN ('open', 'acknowledged', 'resolved')),
    resolved_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABLE 5: sg_calculator_leads
-- Stores leads from landing page calculator
-- ============================================
CREATE TABLE IF NOT EXISTS sg_calculator_leads (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) NOT NULL,
    zero_hours_count INTEGER,
    shifts_per_week DECIMAL(5,2),
    cancellations_per_month INTEGER,
    tracking_ref_period VARCHAR(50),
    calculated_risk DECIMAL(10,2),
    risk_level VARCHAR(50),
    converted_to_customer BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- TABLE 6: sg_reference_periods
-- Tracks 12-week reference periods
-- ============================================
CREATE TABLE IF NOT EXISTS sg_reference_periods (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    employee_id UUID REFERENCES sg_employees(id) ON DELETE CASCADE,
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    weeks_worked INTEGER,
    total_hours DECIMAL(10,2),
    average_hours_per_week DECIMAL(5,2),
    qualifies_for_guaranteed_hours BOOLEAN,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================
-- CREATE INDEXES FOR PERFORMANCE
-- ============================================
CREATE INDEX IF NOT EXISTS idx_sg_businesses_user_id ON sg_businesses(user_id);
CREATE INDEX IF NOT EXISTS idx_sg_employees_business_id ON sg_employees(business_id);
CREATE INDEX IF NOT EXISTS idx_sg_employees_contract_type ON sg_employees(contract_type);
CREATE INDEX IF NOT EXISTS idx_sg_shifts_business_id ON sg_shifts(business_id);
CREATE INDEX IF NOT EXISTS idx_sg_shifts_employee_id ON sg_shifts(employee_id);
CREATE INDEX IF NOT EXISTS idx_sg_shifts_date ON sg_shifts(shift_date);
CREATE INDEX IF NOT EXISTS idx_sg_shifts_status ON sg_shifts(status);
CREATE INDEX IF NOT EXISTS idx_sg_compliance_alerts_business_id ON sg_compliance_alerts(business_id);
CREATE INDEX IF NOT EXISTS idx_sg_compliance_alerts_status ON sg_compliance_alerts(status);
CREATE INDEX IF NOT EXISTS idx_sg_reference_periods_employee_id ON sg_reference_periods(employee_id);
CREATE INDEX IF NOT EXISTS idx_sg_calculator_leads_email ON sg_calculator_leads(email);

-- ============================================
-- ENABLE ROW LEVEL SECURITY (RLS)
-- ============================================
ALTER TABLE sg_businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_employees ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_shifts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_compliance_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE sg_reference_periods ENABLE ROW LEVEL SECURITY;
-- sg_calculator_leads is public (no RLS needed)

-- ============================================
-- RLS POLICIES FOR sg_businesses
-- ============================================
DROP POLICY IF EXISTS "Users can view own business" ON sg_businesses;
CREATE POLICY "Users can view own business"
    ON sg_businesses FOR SELECT
    USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert own business" ON sg_businesses;
CREATE POLICY "Users can insert own business"
    ON sg_businesses FOR INSERT
    WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update own business" ON sg_businesses;
CREATE POLICY "Users can update own business"
    ON sg_businesses FOR UPDATE
    USING (auth.uid() = user_id);

-- ============================================
-- RLS POLICIES FOR sg_employees
-- ============================================
DROP POLICY IF EXISTS "Users can view own employees" ON sg_employees;
CREATE POLICY "Users can view own employees"
    ON sg_employees FOR SELECT
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert own employees" ON sg_employees;
CREATE POLICY "Users can insert own employees"
    ON sg_employees FOR INSERT
    WITH CHECK (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update own employees" ON sg_employees;
CREATE POLICY "Users can update own employees"
    ON sg_employees FOR UPDATE
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete own employees" ON sg_employees;
CREATE POLICY "Users can delete own employees"
    ON sg_employees FOR DELETE
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

-- ============================================
-- RLS POLICIES FOR sg_shifts
-- ============================================
DROP POLICY IF EXISTS "Users can view own shifts" ON sg_shifts;
CREATE POLICY "Users can view own shifts"
    ON sg_shifts FOR SELECT
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can insert own shifts" ON sg_shifts;
CREATE POLICY "Users can insert own shifts"
    ON sg_shifts FOR INSERT
    WITH CHECK (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update own shifts" ON sg_shifts;
CREATE POLICY "Users can update own shifts"
    ON sg_shifts FOR UPDATE
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can delete own shifts" ON sg_shifts;
CREATE POLICY "Users can delete own shifts"
    ON sg_shifts FOR DELETE
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

-- ============================================
-- RLS POLICIES FOR sg_compliance_alerts
-- ============================================
DROP POLICY IF EXISTS "Users can view own alerts" ON sg_compliance_alerts;
CREATE POLICY "Users can view own alerts"
    ON sg_compliance_alerts FOR SELECT
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

DROP POLICY IF EXISTS "Users can update own alerts" ON sg_compliance_alerts;
CREATE POLICY "Users can update own alerts"
    ON sg_compliance_alerts FOR UPDATE
    USING (
        business_id IN (
            SELECT id FROM sg_businesses WHERE user_id = auth.uid()
        )
    );

-- ============================================
-- RLS POLICIES FOR sg_reference_periods
-- ============================================
DROP POLICY IF EXISTS "Users can view own reference periods" ON sg_reference_periods;
CREATE POLICY "Users can view own reference periods"
    ON sg_reference_periods FOR SELECT
    USING (
        employee_id IN (
            SELECT id FROM sg_employees WHERE business_id IN (
                SELECT id FROM sg_businesses WHERE user_id = auth.uid()
            )
        )
    );

-- ============================================
-- AUTOMATIC TIMESTAMP UPDATE FUNCTION
-- ============================================
CREATE OR REPLACE FUNCTION sg_update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- ============================================
-- ADD TRIGGERS FOR TIMESTAMP UPDATES
-- ============================================
DROP TRIGGER IF EXISTS sg_update_businesses_updated_at ON sg_businesses;
CREATE TRIGGER sg_update_businesses_updated_at 
    BEFORE UPDATE ON sg_businesses
    FOR EACH ROW 
    EXECUTE FUNCTION sg_update_updated_at_column();

DROP TRIGGER IF EXISTS sg_update_employees_updated_at ON sg_employees;
CREATE TRIGGER sg_update_employees_updated_at 
    BEFORE UPDATE ON sg_employees
    FOR EACH ROW 
    EXECUTE FUNCTION sg_update_updated_at_column();

DROP TRIGGER IF EXISTS sg_update_shifts_updated_at ON sg_shifts;
CREATE TRIGGER sg_update_shifts_updated_at 
    BEFORE UPDATE ON sg_shifts
    FOR EACH ROW 
    EXECUTE FUNCTION sg_update_updated_at_column();

-- ============================================
-- VERIFICATION
-- ============================================
-- Run this to verify all tables were created:
-- SELECT table_name FROM information_schema.tables 
-- WHERE table_schema = 'public' AND table_name LIKE 'sg_%';

-- ============================================
-- SUCCESS!
-- All ShiftGuard UK tables created with sg_ prefix
-- Safe to use in your existing Supabase project
-- ============================================
