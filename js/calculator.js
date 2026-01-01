// Risk Calculator Logic
document.addEventListener('DOMContentLoaded', function() {
    const calculatorForm = document.getElementById('riskCalculator');
    
    if (calculatorForm) {
        calculatorForm.addEventListener('submit', function(e) {
            e.preventDefault();
            calculateRisk();
        });
    }
});

function calculateRisk() {
    const zeroHoursCount = parseInt(document.getElementById('zeroHoursCount').value);
    const shiftsPerWeek = parseFloat(document.getElementById('shiftsPerWeek').value);
    const cancellationsPerMonth = parseInt(document.getElementById('cancellationsPerMonth').value);
    const trackingRefPeriod = document.getElementById('trackingRefPeriod').value;
    const email = document.getElementById('calculatorEmail').value;
    
    const guaranteedHoursRisk = calculateGuaranteedHoursRisk(zeroHoursCount, shiftsPerWeek);
    const cancellationRisk = calculateCancellationRisk(cancellationsPerMonth);
    const complianceMultiplier = getComplianceMultiplier(trackingRefPeriod);
    
    const totalRisk = (guaranteedHoursRisk + cancellationRisk) * complianceMultiplier;
    const riskLevel = getRiskLevel(totalRisk);
    
    displayResults({
        totalRisk: totalRisk,
        guaranteedHoursRisk: guaranteedHoursRisk,
        cancellationRisk: cancellationRisk,
        riskLevel: riskLevel,
        zeroHoursCount: zeroHoursCount,
        email: email
    });
    
    saveLead({
        email: email,
        zero_hours_count: zeroHoursCount,
        shifts_per_week: shiftsPerWeek,
        cancellations_per_month: cancellationsPerMonth,
        tracking_ref_period: trackingRefPeriod,
        calculated_risk: totalRisk,
        risk_level: riskLevel.level
    });
}

function calculateGuaranteedHoursRisk(workers, shiftsPerWeek) {
    if (shiftsPerWeek >= 3) {
        const qualifyingWorkers = Math.ceil(workers * 0.8);
        return qualifyingWorkers * 15000;
    } else if (shiftsPerWeek >= 2) {
        const qualifyingWorkers = Math.ceil(workers * 0.5);
        return qualifyingWorkers * 15000;
    } else {
        const qualifyingWorkers = Math.ceil(workers * 0.2);
        return qualifyingWorkers * 15000;
    }
}

function calculateCancellationRisk(cancellationsPerMonth) {
    const sameDayCancellations = Math.ceil(cancellationsPerMonth * 0.6);
    const shortNoticeCancellations = Math.floor(cancellationsPerMonth * 0.4);
    const avgShiftValue = 80;
    const monthlyRisk = (sameDayCancellations * avgShiftValue) + (shortNoticeCancellations * avgShiftValue * 0.5);
    const annualRisk = monthlyRisk * 12;
    const potentialFine = cancellationsPerMonth > 10 ? 10000 : 0;
    return annualRisk + potentialFine;
}

function getComplianceMultiplier(tracking) {
    switch(tracking) {
        case 'yes': return 0.5;
        case 'partial': return 1.0;
        case 'no': return 1.5;
        default: return 1.0;
    }
}

function getRiskLevel(totalRisk) {
    if (totalRisk >= 50000) {
        return { level: 'CRITICAL', color: 'red', description: 'Immediate action required' };
    } else if (totalRisk >= 25000) {
        return { level: 'HIGH', color: 'orange', description: 'Significant compliance gaps' };
    } else if (totalRisk >= 10000) {
        return { level: 'MEDIUM', color: 'yellow', description: 'Some compliance risks' };
    } else {
        return { level: 'LOW', color: 'green', description: 'Minimal risk detected' };
    }
}

function displayResults(data) {
    const resultsDiv = document.getElementById('calculatorResults');
    
    const html = `
        <div class="text-center mb-6">
            <div class="inline-block bg-${data.riskLevel.color}-500 text-white px-6 py-3 rounded-lg text-xl font-bold mb-2">
                ${data.riskLevel.level} RISK
            </div>
            <p class="text-gray-700 text-lg">${data.riskLevel.description}</p>
        </div>
        
        <div class="grid md:grid-cols-2 gap-6 mb-6">
            <div class="bg-white p-6 rounded-lg shadow">
                <h4 class="font-bold text-gray-700 mb-2">Annual Fine Exposure</h4>
                <p class="text-4xl font-bold text-${data.riskLevel.color}-600">£${data.totalRisk.toLocaleString()}</p>
            </div>
            <div class="bg-white p-6 rounded-lg shadow">
                <h4 class="font-bold text-gray-700 mb-2">Workers at Risk</h4>
                <p class="text-4xl font-bold text-${data.riskLevel.color}-600">${data.zeroHoursCount}</p>
            </div>
        </div>
        
        <div class="bg-indigo-600 text-white p-6 rounded-lg text-center">
            <h4 class="font-bold text-xl mb-2">Want to eliminate this risk?</h4>
            <p class="mb-4">ShiftGuard UK automates 100% of compliance tracking for £79-299/month</p>
            <p class="text-2xl font-bold mb-4">ROI: Save £${data.totalRisk.toLocaleString()} vs. Pay £${(79*12).toLocaleString()}/year</p>
            <a href="signup.html" class="inline-block bg-white text-indigo-600 px-8 py-3 rounded-lg font-bold hover:bg-indigo-50 transition">Start Free Trial Now</a>
        </div>
        
        <div class="mt-6 text-center"><p class="text-sm text-gray-600">✓ Detailed report sent to ${data.email}</p></div>
    `;
    
    resultsDiv.innerHTML = html;
    resultsDiv.classList.remove('hidden');
    resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

async function saveLead(data) {
    try {
        const { error } = await supabase
            .from(APP_CONFIG.tables.leads) // Uses 'sg_calculator_leads'
            .insert([data]);
        
        if (error) throw error;
        console.log('Lead saved successfully');
    } catch (error) {
        console.error('Error saving lead:', error);
    }
}
