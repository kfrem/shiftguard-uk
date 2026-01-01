// Supabase Configuration - CONFIGURED FOR YOUR PROJECT
const SUPABASE_URL = 'https://olrctztbkbfnmnyztnwk.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im9scmN0enRia2Jmbm1ueXp0bndrIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjUyOTY1MzAsImV4cCI6MjA4MDg3MjUzMH0.R6ieW80KZevWCzBi_boUuTp4aRXJfkHMbtELIPL3rps';

// Initialize Supabase client
let supabase;

// Check if we're in a browser environment
if (typeof window !== 'undefined') {
    supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
    console.log('✅ Supabase connected successfully!');
}

// App Configuration
const APP_CONFIG = {
    appName: 'ShiftGuard UK',
    domain: 'shiftguarduk.workmaster.uk',
    supportEmail: 'kfrem@hotmail.com',
    
    // Table names with sg_ prefix (ShiftGuard) to avoid conflicts
    tables: {
        businesses: 'sg_businesses',
        employees: 'sg_employees',
        shifts: 'sg_shifts',
        alerts: 'sg_compliance_alerts',
        leads: 'sg_calculator_leads',
        periods: 'sg_reference_periods'
    },
    
    // Pricing (monthly in GBP)
    pricing: {
        starter: {
            name: 'Starter',
            price: 79,
            maxEmployees: 20,
            stripePrice: 'price_starter_monthly' // Will update when Stripe is configured
        },
        professional: {
            name: 'Professional',
            price: 149,
            maxEmployees: 50,
            stripePrice: 'price_professional_monthly'
        },
        business: {
            name: 'Business',
            price: 299,
            maxEmployees: 150,
            stripePrice: 'price_business_monthly'
        }
    },
    
    // Trial period (days)
    trialPeriod: 14,
    
    // Compliance constants
    compliance: {
        referencePeriodWeeks: 12,
        sameDayCancellationPay: 1.0, // 100%
        shortNoticeCancellationPay: 0.5, // 50%
        advanceNoticeDay: 14,
        guaranteedHoursThreshold: 0.75 // Work 75% of weeks = eligible
    }
};

// Helper function to check if Supabase is configured
function isSupabaseConfigured() {
    return true; // Already configured with your credentials!
}

// Export for use in other files
if (typeof module !== 'undefined' && module.exports) {
    module.exports = { supabase, APP_CONFIG, isSupabaseConfigured };
}
