import React, { useState, useEffect } from 'react';
import { getRiskAnalysis, getAssets } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const RiskAnalysis = () => {
  const [riskData, setRiskData] = useState(null);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [riskRes, assetsRes] = await Promise.all([
        getRiskAnalysis(),
        getAssets()
      ]);
      setRiskData(riskRes.data);
      setAssets(assetsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading risk analysis:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="card">Loading risk analysis...</div>;
  }

  if (!riskData) {
    return <div className="card">Error loading risk analysis data</div>;
  }

  const costBreakdown = riskData.incidents.map(incident => {
    const asset = assets.find(a => a.id === (incident.asset_id || incident.targeted_asset_id));
    return {
      name: asset?.name || `Asset ${incident.asset_id || incident.targeted_asset_id}`,
      business: incident.business_interruption_cost || 0,
      recovery: incident.recovery_cost || 0,
      regulatory: incident.regulatory_fine || 0,
      reputation: incident.reputation_damage || 0,
      total: incident.impact_cost || incident.total_cost || 0
    };
  });

  const attackStats = [
    { name: 'Successful', value: riskData.successful_attacks, color: '#dc3545' },
    { name: 'Failed', value: riskData.failed_attacks, color: '#28a745' }
  ];

  const roiColor = riskData.roi > 0 ? '#28a745' : '#dc3545';

  return (
    <div>
      <div className="card">
        <h1>Risk & Cost Analysis</h1>
        <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>
          Comprehensive analysis of cybersecurity risks, costs, and ROI
        </p>
      </div>

      <div className="grid">
        <div className="stat-card">
          <h3>Total Incidents</h3>
          <div className="value">{riskData.total_incidents}</div>
        </div>
        <div className="stat-card">
          <h3>Total Attacks</h3>
          <div className="value">{riskData.total_attacks}</div>
        </div>
        <div className="stat-card">
          <h3>Total Incident Cost</h3>
          <div className="value">
            ${riskData.total_incident_cost.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
        <div className="stat-card">
          <h3>Security Investment</h3>
          <div className="value">
            ${riskData.total_security_investment.toLocaleString(undefined, { maximumFractionDigits: 0 })}
          </div>
        </div>
      </div>

      <div className="card">
        <h2>ROI Analysis</h2>
        <div style={{ marginTop: '1rem', padding: '1.5rem', background: 'rgba(30, 41, 59, 0.4)', borderRadius: '16px', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
          <div style={{ fontSize: '1.2rem', marginBottom: '0.5rem', color: '#e2e8f0' }}>
            <strong>Return on Investment (ROI):</strong>
          </div>
          <div style={{ fontSize: '2.5rem', fontWeight: 'bold', color: roiColor, marginBottom: '1rem' }}>
            {riskData.roi.toFixed(2)}%
          </div>
          <div style={{ marginBottom: '1rem', color: '#cbd5e1' }}>
            <div><strong>Losses Avoided:</strong> ${(riskData.total_losses_avoided || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
            <div><strong>Security Investment:</strong> ${riskData.total_security_investment.toLocaleString(undefined, { maximumFractionDigits: 0 })}</div>
          </div>
          <p style={{ color: '#94a3b8' }}>
            {riskData.roi > 0 
              ? 'Positive ROI indicates that security investments are paying off by preventing losses.'
              : 'Negative ROI suggests need for better security investment strategy or more effective defenses.'}
          </p>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Attack Success Rate</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={attackStats}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, value }) => `${name}: ${value}`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {attackStats.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h2>Attack Statistics</h2>
          <div style={{ marginTop: '1rem' }}>
            <div style={{ padding: '1rem', background: 'rgba(30, 41, 59, 0.4)', borderRadius: '12px', marginBottom: '1rem', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              <div style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#e2e8f0' }}>
                <strong>Successful Attacks:</strong> {riskData.successful_attacks}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
                {riskData.total_attacks > 0 
                  ? `${((riskData.successful_attacks / riskData.total_attacks) * 100).toFixed(1)}% success rate`
                  : 'No attacks recorded'}
              </div>
            </div>
            <div style={{ padding: '1rem', background: 'rgba(30, 41, 59, 0.4)', borderRadius: '12px', border: '1px solid rgba(148, 163, 184, 0.2)' }}>
              <div style={{ fontSize: '1.1rem', marginBottom: '0.5rem', color: '#e2e8f0' }}>
                <strong>Failed Attacks:</strong> {riskData.failed_attacks}
              </div>
              <div style={{ fontSize: '0.9rem', color: '#94a3b8' }}>
                {riskData.total_attacks > 0 
                  ? `${((riskData.failed_attacks / riskData.total_attacks) * 100).toFixed(1)}% failure rate`
                  : 'No attacks recorded'}
              </div>
            </div>
          </div>
        </div>
      </div>

      {costBreakdown.length > 0 && (
        <div className="card">
          <h2>Incident Cost Breakdown by Asset</h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={costBreakdown}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
              <Legend />
              <Bar dataKey="business" stackId="a" fill="#667eea" name="Business Interruption" />
              <Bar dataKey="recovery" stackId="a" fill="#764ba2" name="Recovery Cost" />
              <Bar dataKey="regulatory" stackId="a" fill="#f093fb" name="Regulatory Fine" />
              <Bar dataKey="reputation" stackId="a" fill="#4facfe" name="Reputation Damage" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {costBreakdown.length > 0 && (
        <div className="card">
          <h2>Total Cost by Asset</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={costBreakdown}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
              <Bar dataKey="total" fill="#dc3545" name="Total Cost" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}

      {riskData.incidents.length === 0 && (
        <div className="card">
          <p>No incidents recorded yet. Launch attacks and respond to incidents to generate cost data.</p>
        </div>
      )}
    </div>
  );
};

export default RiskAnalysis;
