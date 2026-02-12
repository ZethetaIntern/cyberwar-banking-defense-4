import React, { useState, useEffect } from 'react';
import { getViolations, createViolation } from '../services/api';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const RegulatorDashboard = ({ gameSessionId }) => {
  const [violations, setViolations] = useState([]);
  const [formData, setFormData] = useState({
    violation_type: 'DataProtection',
    severity: 'Medium',
    fine_amount: 10000
  });

  useEffect(() => {
    if (gameSessionId) {
      loadViolations();
    }
  }, [gameSessionId]);

  const loadViolations = async () => {
    try {
      const response = await getViolations(gameSessionId);
      setViolations(response.data);
    } catch (error) {
      console.error('Error loading violations:', error);
    }
  };

  const handleCreateViolation = async (e) => {
    e.preventDefault();
    try {
      await createViolation({
        game_session_id: gameSessionId,
        ...formData
      });
      await loadViolations();
      alert('Violation issued successfully!');
    } catch (error) {
      console.error('Error creating violation:', error);
      alert('Failed to issue violation');
    }
  };

  const violationTypes = [
    'DataProtection',
    'ComplianceFailure',
    'InsufficientSecurity',
    'LateReporting',
    'SystemicRisk'
  ];

  const severityColors = {
    Low: '#28a745',
    Medium: '#ffc107',
    High: '#fd7e14',
    Critical: '#dc3545'
  };

  const violationData = violations.map(v => ({
    name: v.violation_type,
    fine: v.fine_amount,
    severity: v.severity
  }));

  return (
    <div>
      <div className="card">
        <h1>Regulator Dashboard</h1>
        <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>
          Monitor compliance and issue regulatory violations
        </p>
      </div>

      <div className="card">
        <h2>Issue Compliance Violation</h2>
        <form onSubmit={handleCreateViolation}>
          <div className="grid">
            <div className="input-group">
              <label>Violation Type</label>
              <select
                value={formData.violation_type}
                onChange={(e) => setFormData({ ...formData, violation_type: e.target.value })}
                required
              >
                {violationTypes.map(type => (
                  <option key={type} value={type}>{type}</option>
                ))}
              </select>
            </div>
            <div className="input-group">
              <label>Severity</label>
              <select
                value={formData.severity}
                onChange={(e) => setFormData({ ...formData, severity: e.target.value })}
                required
              >
                <option value="Low">Low</option>
                <option value="Medium">Medium</option>
                <option value="High">High</option>
                <option value="Critical">Critical</option>
              </select>
            </div>
            <div className="input-group">
              <label>Fine Amount (USD)</label>
              <input
                type="number"
                min="0"
                step="1000"
                value={formData.fine_amount}
                onChange={(e) => setFormData({ ...formData, fine_amount: parseFloat(e.target.value) })}
                required
              />
            </div>
          </div>
          <button type="submit" className="button">Issue Violation</button>
        </form>
      </div>

      <div className="card">
        <h2>Active Violations ({violations.length})</h2>
        {violations.length === 0 ? (
          <p>No active violations</p>
        ) : (
          <div>
            {violations.map(violation => (
              <div
                key={violation.id}
                style={{
                  border: `2px solid ${severityColors[violation.severity] || '#6c757d'}`,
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
                    <strong style={{ color: '#f1f5f9' }}>{violation.violation_type}</strong>
                    <div style={{ marginTop: '0.5rem' }}>
                      Severity: <span style={{ color: severityColors[violation.severity] }}>
                        {violation.severity}
                      </span>
                    </div>
                    <div>Fine: ${violation.fine_amount.toLocaleString()}</div>
                  </div>
                  <div>
                    <span style={{
                      background: severityColors[violation.severity],
                      color: 'white',
                      padding: '0.5rem 1rem',
                      borderRadius: '15px',
                      fontSize: '0.9rem'
                    }}>
                      {violation.severity.toUpperCase()}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {violationData.length > 0 && (
        <div className="card">
          <h2>Violations Overview</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={violationData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" angle={-45} textAnchor="end" height={100} />
              <YAxis />
              <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
              <Bar dataKey="fine" fill="#dc3545" name="Fine Amount" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default RegulatorDashboard;
