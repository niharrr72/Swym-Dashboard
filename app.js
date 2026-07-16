// app.js

// 1. Mock Data Generation
const generateMerchants = () => {
    const industries = ['SaaS', 'E-commerce', 'Fintech', 'Retail', 'Healthcare'];
    const merchants = [];

    for (let i = 1; i <= 24; i++) {
        merchants.push({
            id: `m-${i}`,
            name: `Merchant ${String.fromCharCode(64 + (i % 26 === 0 ? 26 : i % 26))}${i}`,
            industry: industries[Math.floor(Math.random() * industries.length)],
            mrr: Math.floor(Math.random() * 50000) + 1000,
            lastLoginDaysAgo: Math.floor(Math.random() * 45), // 0 to 44 days
            supportTicketsOpen: Math.floor(Math.random() * 10),
            npsScore: Math.floor(Math.random() * 140) - 40, // -40 to 100
            activeUsersTrend: Math.random() > 0.5 ? 
                `Up ${Math.floor(Math.random() * 20)}%` : 
                `Down ${Math.floor(Math.random() * 30)}%`
        });
    }
    return merchants;
};

// 2. Risk Evaluation Logic
const evaluateRisk = (merchant) => {
    let score = 0;
    let primaryRiskFactor = '';
    let maxFactorScore = 0;

    // Evaluate Login Activity
    let loginRisk = 0;
    if (merchant.lastLoginDaysAgo > 30) loginRisk = 40;
    else if (merchant.lastLoginDaysAgo > 14) loginRisk = 20;
    else if (merchant.lastLoginDaysAgo > 7) loginRisk = 5;

    if (loginRisk > maxFactorScore) {
        maxFactorScore = loginRisk;
        primaryRiskFactor = 'login';
    }
    score += loginRisk;

    // Evaluate NPS
    let npsRisk = 0;
    if (merchant.npsScore < 0) npsRisk = 30;
    else if (merchant.npsScore < 30) npsRisk = 15;

    if (npsRisk > maxFactorScore) {
        maxFactorScore = npsRisk;
        primaryRiskFactor = 'nps';
    }
    score += npsRisk;

    // Evaluate Support Tickets
    let supportRisk = 0;
    if (merchant.supportTicketsOpen > 5) supportRisk = 30;
    else if (merchant.supportTicketsOpen > 2) supportRisk = 15;

    if (supportRisk > maxFactorScore) {
        maxFactorScore = supportRisk;
        primaryRiskFactor = 'support';
    }
    score += supportRisk;

    // Evaluate User Trend
    let trendRisk = 0;
    if (merchant.activeUsersTrend.includes('Down')) {
        const drop = parseInt(merchant.activeUsersTrend.replace(/\D/g, ''));
        if (drop > 15) trendRisk = 20;
        else if (drop > 5) trendRisk = 10;
    }
    
    if (trendRisk > maxFactorScore) {
        maxFactorScore = trendRisk;
        primaryRiskFactor = 'trend';
    }
    score += trendRisk;

    // Cap at 100
    score = Math.min(score, 100);

    // Determine Risk Level string
    let riskLevel = 'Low';
    let riskClass = 'risk-low';
    if (score >= 70) {
        riskLevel = 'Critical';
        riskClass = 'risk-critical';
    } else if (score >= 40) {
        riskLevel = 'High';
        riskClass = 'risk-high';
    } else if (score >= 20) {
        riskLevel = 'Medium';
        riskClass = 'risk-medium';
    }

    // Determine Next Step
    let nextStep = "Monitor account activity";
    let actionClass = "medium-action";

    if (score >= 40) {
        switch (primaryRiskFactor) {
            case 'login':
                nextStep = "Schedule Check-in Call / Send Re-engagement Campaign";
                actionClass = score >= 70 ? "critical-action" : "high-action";
                break;
            case 'nps':
                nextStep = "Offer 1-on-1 Strategy Session & Collect Feedback";
                actionClass = score >= 70 ? "critical-action" : "high-action";
                break;
            case 'support':
                nextStep = "Escalate Open Tickets to Tier 3 Support / Success Manager";
                actionClass = score >= 70 ? "critical-action" : "high-action";
                break;
            case 'trend':
                nextStep = "Conduct Product Value Review & Training";
                actionClass = "high-action";
                break;
        }
    }

    return {
        ...merchant,
        riskScore: score,
        riskLevel,
        riskClass,
        nextStep,
        actionClass
    };
};

// 3. UI Rendering
const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(amount);
};

const renderDashboard = () => {
    const rawMerchants = generateMerchants();
    const evaluatedMerchants = rawMerchants.map(evaluateRisk);
    
    // Sort by risk descending
    evaluatedMerchants.sort((a, b) => b.riskScore - a.riskScore);

    // Update Header Stats
    const totalMRR = evaluatedMerchants.reduce((sum, m) => sum + m.mrr, 0);
    const atRiskCount = evaluatedMerchants.filter(m => m.riskScore >= 40).length;

    document.getElementById('total-mrr').textContent = formatCurrency(totalMRR);
    document.getElementById('at-risk-count').textContent = atRiskCount;

    // Render Grid
    const grid = document.getElementById('merchant-grid');
    grid.innerHTML = ''; // Clear loading

    evaluatedMerchants.forEach(merchant => {
        const card = document.createElement('div');
        card.className = 'merchant-card';
        
        // Helper to colorize metrics
        const loginClass = merchant.lastLoginDaysAgo > 14 ? 'negative' : 'positive';
        const npsClass = merchant.npsScore < 0 ? 'negative' : (merchant.npsScore > 30 ? 'positive' : 'warning');
        const ticketsClass = merchant.supportTicketsOpen > 3 ? 'negative' : 'positive';
        const trendClass = merchant.activeUsersTrend.includes('Down') ? 'negative' : 'positive';

        card.innerHTML = `
            <div class="card-header">
                <div class="merchant-info">
                    <h3>${merchant.name}</h3>
                    <span class="industry">${merchant.industry}</span>
                </div>
                <div class="risk-badge ${merchant.riskClass}">
                    ${merchant.riskLevel} Risk
                </div>
            </div>
            
            <div class="metrics-grid">
                <div class="metric">
                    <span class="metric-label">MRR</span>
                    <span class="metric-value">${formatCurrency(merchant.mrr)}</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Last Login</span>
                    <span class="metric-value ${loginClass}">${merchant.lastLoginDaysAgo} days ago</span>
                </div>
                <div class="metric">
                    <span class="metric-label">NPS Score</span>
                    <span class="metric-value ${npsClass}">${merchant.npsScore}</span>
                </div>
                <div class="metric">
                    <span class="metric-label">Open Tickets</span>
                    <span class="metric-value ${ticketsClass}">${merchant.supportTicketsOpen}</span>
                </div>
                <div class="metric" style="grid-column: 1 / -1">
                    <span class="metric-label">Active Users Trend</span>
                    <span class="metric-value ${trendClass}">${merchant.activeUsersTrend}</span>
                </div>
            </div>
            
            <div class="next-step-section ${merchant.actionClass}">
                <div class="action-label">Recommended Action</div>
                <div class="action-text">${merchant.nextStep}</div>
                ${merchant.riskScore >= 40 ? `<button class="action-btn">Take Action</button>` : ''}
            </div>
        `;
        grid.appendChild(card);
    });
};

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    // Simulate loading for effect
    setTimeout(() => {
        renderDashboard();
    }, 800);

    // Event delegation for action buttons
    document.getElementById('merchant-grid').addEventListener('click', (e) => {
        if (e.target.classList.contains('action-btn')) {
            const btn = e.target;
            btn.innerHTML = 'Action Initiated ✓';
            btn.style.background = 'rgba(34, 197, 94, 0.15)'; // Green tint
            btn.style.borderColor = 'rgba(34, 197, 94, 0.3)';
            btn.style.color = '#4ade80';
            btn.style.pointerEvents = 'none';
        }
    });
});
