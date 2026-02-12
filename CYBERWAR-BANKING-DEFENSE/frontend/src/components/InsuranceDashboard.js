import React, { useState, useEffect } from 'react';
import { getPolicies, createPolicy } from '../services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const InsuranceDashboard = ({ gameSessionId }) => {
  const [policies, setPolicies] = useState([]);
  const [formData, setFormData] = useState({
    policy_type: 'CyberLiability',
    coverage_amount: 10000000,
    premium: 100000,
    deductible: 1000000
  });

  useEffect(() => {
    if (gameSessionId) {
      loadPolicies();
    }
  }, [gameSessionId]);

  const loadPolicies = async () => {
    try {
      const response = await getPolicies(gameSessionId);
      setPolicies(response.data);
    } catch (error) {
      console.error('Error loading policies:', error);
    }
  };

  const handleCreatePolicy = async (e) => {
    e.preventDefault();
    try {
      await createPolicy({
        game_session_id: gameSessionId,
        ...formData
      });
      await loadPolicies();
      alert('Policy created successfully!');
    } catch (error) {
      console.error('Error creating policy:', error);
      alert('Failed to create policy');
    }
  };

  const policyTypes = [
    'CyberLiability',
    'BusinessInterruption',
    'DataBreach',
    'Ransomware',
    'NetworkSecurity'
  ];

  const totalPremium = policies.reduce((sum, p) => sum + (p.premium || 0), 0);
  const totalCoverage = policies.reduce((sum, p) => sum + (p.coverage_amount || 0), 0);

  const pieData = policies.map(p => ({
    name: p.policy_type,
    value: p.premium
  }));

  const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#00f2fe'];

  return (
    <div>
      <div className="card">
        <h1>Insurance Provider Dashboard</h1>
        <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>
          Manage cyber insurance policies and process claims
        </p>
      </div>

      <div className="grid">
        <div className="stat-card">
          <h3>Total Premium</h3>
          <div className="value">${totalPremium.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <h3>Total Coverage</h3>
          <div className="value">${totalCoverage.toLocaleString()}</div>
        </div>
        <div className="stat-card">
          <h3>Active Policies</h3>
          <div className="value">{policies.filter(p => p.active).length}</div>
        </div>
      </div>

      <div className="card">
        <h2>Create New Policy</h2>
        <form onSubmit={handleCreatePolicy}>
          <div className="grid">
            <div className="input-group">
              <label>Policy Type</label>
              <select
                value={formData.policy_type}
                onChange={(e) => setFormData({ ...formData, policy_type: e.target.value })}
                required
              >
                {policyTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label>Coverage Amount (USD)</label>
              <input
                type="number"
                min="0"
                step="10000"
                value={formData.coverage_amount}
                onChange={(e) => setFormData({ ...formData, coverage_amount: parseFloat(e.target.value) })}
                required
              />
            </div>
            <div className="input-group">
              <label>Premium (USD)</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.premium}
                onChange={(e) => setFormData({ ...formData, premium: parseFloat(e.target.value) })}
                required
              />
            </div>
            <div className="input-group">
              <label>Deductible (USD)</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.deductible}
                onChange={(e) => setFormData({ ...formData, deductible: parseFloat(e.target.value) })}
                required
              />
            </div>
          </div>
          <button type="submit" className="button">Create Policy</button>
        </form>
      </div>

      <div className="card">
        <h2>Active Policies</h2>
        {policies.length === 0 ? (
          <p>No policies created yet</p>
        ) : (
          <div>
            {policies.map(policy => (
              <div
                key={policy.id}
                style={{
                  border: '2px solid #667eea',
                  borderRadius: '8px',
                  padding: '1rem',
                  marginBottom: '1rem',
                  background: 'rgba(30, 41, 59, 0.6)',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <strong style={{ color: '#f1f5f9' }}>{policy.policy_type}</strong>
                    <div style={{ marginTop: '0.5rem' }}>
                      <div>Coverage: ${policy.coverage_amount.toLocaleString()}</div>
                      <div>Premium: ${policy.premium.toLocaleString()}</div>
                      <div>Deductible: ${policy.deductible.toLocaleString()}</div>
                    </div>
                  </div>
                  <div>
                    <span style={{
                      background: policy.active ? '#28a745' : '#6c757d',
                      color: 'white',
                      padding: '0.5rem 1rem',
                      borderRadius: '15px',
                      fontSize: '0.9rem'
                    }}>
                      {policy.active ? 'Active' : 'Inactive'}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {pieData.length > 0 && (
        <div className="card">
          <h2>Premium Distribution</h2>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={pieData}
                cx="50%"
                cy="50%"
                labelLine={false}
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default InsuranceDashboard;
