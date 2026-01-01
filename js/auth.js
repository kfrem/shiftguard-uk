// Authentication Functions - Updated for sg_ prefixed tables

// Sign up new user
async function signUp(formData) {
    try {
        // Create auth user
        const { data: authData, error: authError } = await supabase.auth.signUp({
            email: formData.email,
            password: formData.password,
            options: {
                data: {
                    first_name: formData.firstName,
                    last_name: formData.lastName,
                    business_name: formData.businessName,
                    industry: formData.industry,
                    employee_count: formData.employeeCount,
                    phone: formData.phone,
                    marketing_consent: formData.marketing
                }
            }
        });
        
        if (authError) {
            return {
                success: false,
                error: authError.message
            };
        }
        
        // Create business profile in sg_businesses table
        if (authData.user) {
            const { error: profileError } = await supabase
                .from(APP_CONFIG.tables.businesses) // Uses 'sg_businesses'
                .insert([{
                    user_id: authData.user.id,
                    business_name: formData.businessName,
                    industry: formData.industry,
                    employee_count: formData.employeeCount,
                    contact_email: formData.email,
                    contact_phone: formData.phone,
                    trial_ends_at: new Date(Date.now() + (APP_CONFIG.trialPeriod * 24 * 60 * 60 * 1000)),
                    subscription_status: 'trial'
                }]);
            
            if (profileError) {
                console.error('Error creating business profile:', profileError);
                // Don't fail signup if profile creation fails
            }
        }
        
        return {
            success: true,
            user: authData.user
        };
        
    } catch (error) {
        console.error('Signup error:', error);
        return {
            success: false,
            error: 'An unexpected error occurred during signup'
        };
    }
}

// Sign in existing user
async function signIn(email, password) {
    try {
        const { data, error } = await supabase.auth.signInWithPassword({
            email: email,
            password: password
        });
        
        if (error) {
            return {
                success: false,
                error: error.message
            };
        }
        
        return {
            success: true,
            user: data.user,
            session: data.session
        };
        
    } catch (error) {
        console.error('Sign in error:', error);
        return {
            success: false,
            error: 'An unexpected error occurred during sign in'
        };
    }
}

// Sign out
async function signOut() {
    try {
        const { error } = await supabase.auth.signOut();
        
        if (error) {
            console.error('Sign out error:', error);
            return false;
        }
        
        // Redirect to home page
        window.location.href = 'index.html';
        return true;
        
    } catch (error) {
        console.error('Sign out error:', error);
        return false;
    }
}

// Get current user
async function getCurrentUser() {
    try {
        const { data: { user }, error } = await supabase.auth.getUser();
        
        if (error) {
            console.error('Get user error:', error);
            return null;
        }
        
        return user;
        
    } catch (error) {
        console.error('Get user error:', error);
        return null;
    }
}

// Get current session
async function getCurrentSession() {
    try {
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (error) {
            console.error('Get session error:', error);
            return null;
        }
        
        return session;
        
    } catch (error) {
        console.error('Get session error:', error);
        return null;
    }
}

// Check if user is authenticated
async function isAuthenticated() {
    const session = await getCurrentSession();
    return session !== null;
}

// Require authentication (redirect to login if not authenticated)
async function requireAuth() {
    const authenticated = await isAuthenticated();
    
    if (!authenticated) {
        // Save current page to redirect back after login
        sessionStorage.setItem('redirectAfterLogin', window.location.href);
        window.location.href = 'login.html';
        return false;
    }
    
    return true;
}

// Get business profile for current user
async function getBusinessProfile() {
    try {
        const user = await getCurrentUser();
        
        if (!user) {
            return null;
        }
        
        const { data, error } = await supabase
            .from(APP_CONFIG.tables.businesses) // Uses 'sg_businesses'
            .select('*')
            .eq('user_id', user.id)
            .single();
        
        if (error) {
            console.error('Error fetching business profile:', error);
            return null;
        }
        
        return data;
        
    } catch (error) {
        console.error('Error fetching business profile:', error);
        return null;
    }
}

// Update business profile
async function updateBusinessProfile(updates) {
    try {
        const user = await getCurrentUser();
        
        if (!user) {
            return {
                success: false,
                error: 'Not authenticated'
            };
        }
        
        const { data, error } = await supabase
            .from(APP_CONFIG.tables.businesses) // Uses 'sg_businesses'
            .update(updates)
            .eq('user_id', user.id)
            .select()
            .single();
        
        if (error) {
            return {
                success: false,
                error: error.message
            };
        }
        
        return {
            success: true,
            data: data
        };
        
    } catch (error) {
        console.error('Error updating business profile:', error);
        return {
            success: false,
            error: 'An unexpected error occurred'
        };
    }
}

// Auth state change listener
function onAuthStateChange(callback) {
    return supabase.auth.onAuthStateChange((event, session) => {
        callback(event, session);
    });
}

// Password reset request
async function requestPasswordReset(email) {
    try {
        const { data, error } = await supabase.auth.resetPasswordForEmail(email, {
            redirectTo: `https://${APP_CONFIG.domain}/reset-password.html`
        });
        
        if (error) {
            return {
                success: false,
                error: error.message
            };
        }
        
        return {
            success: true
        };
        
    } catch (error) {
        console.error('Password reset error:', error);
        return {
            success: false,
            error: 'An unexpected error occurred'
        };
    }
}

// Update password
async function updatePassword(newPassword) {
    try {
        const { data, error } = await supabase.auth.updateUser({
            password: newPassword
        });
        
        if (error) {
            return {
                success: false,
                error: error.message
            };
        }
        
        return {
            success: true
        };
        
    } catch (error) {
        console.error('Password update error:', error);
        return {
            success: false,
            error: 'An unexpected error occurred'
        };
    }
}
