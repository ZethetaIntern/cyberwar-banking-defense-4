import React, { useState, useEffect } from 'react';
import { getIncidents, respondToIncident, getAssets } from '../services/api';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

const IncidentResponse = () => {
  const [incidents, setIncidents] = useState([]);
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [incidentsRes, assetsRes] = await Promise.all([
        getIncidents(),
        getAssets()
      ]);
      setIncidents(incidentsRes.data);
      setAssets(assetsRes.data);
    } catch (error) {
      console.error('Error loading incidents:', error);
    }
  };

  const handleResponse = async (incidentId, actionType) => {
    if (!window.confirm(`Are you sure you want to ${actionType.replace('_', ' ')} this incident?`)) {
      return;
    }

    setLoading(true);
    try {
      await respondToIncident(incidentId, actionType);
      await loadData();
      alert('Response action executed successfully!');
    } catch (error) {
      console.error('Error responding to incident:', error);
      alert('Failed to execute response action');
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'active': return '#dc3545';
      case 'contained': return '#ffc107';
      case 'recovered': return '#28a745';
      case 'resolved': return '#6c757d';
      default: return '#6c757d';
    }
  };

  const getActionDescription = (actionType) => {
    switch (actionType) {
      case 'contain': return 'Contain the threat and isolate affected systems';
      case 'recover_backup': return 'Restore from backup (faster but may lose recent data)';
      case 'rebuild': return 'Rebuild systems from scratch (slower but clean)';
      default: return actionType;
    }
  };

  const activeIncidents = incidents.filter(i => i.status === 'active');
  const resolvedIncidents = incidents.filter(i => i.status !== 'active');

  const timelineData = incidents.slice(0, 10).map(incident => ({
    name: `Incident ${incident.id}`,
    response: incident.response_time || 0,
    recovery: incident.recovery_time || 0,
    cost: incident.total_cost / 1000 // in thousands
  }));

  return (
    <div>
      <div className="card">
        <h1>Incident Response Dashboard</h1>
        <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>
          Monitor and respond to active security incidents
        </p>

        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1.5rem' }}>
          <div className="stat-card" style={{ flex: 1 }}>
            <h3>Active Incidents</h3>
            <div className="value">{activeIncidents.length}</div>
          </div>
          <div className="stat-card" style={{ flex: 1 }}>
            <h3>Resolved Incidents</h3>
            <div className="value">{resolvedIncidents.length}</div>
          </div>
          <div className="stat-card" style={{ flex: 1 }}>
            <h3>Total Cost</h3>
            <div className="value">
              ${incidents.reduce((sum, i) => sum + (i.total_cost || 0), 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
            </div>
          </div>
        </div>
      </div>

      {activeIncidents.length > 0 && (
        <div className="card">
          <h2>Active Incidents - Action Required</h2>
          {activeIncidents.map(incident => {
            const asset = assets.find(a => a.id === incident.asset_id);
            return (
              <div
                key={incident.id}
                style={{
                  border: '2px solid #dc3545',
                  borderRadius: '8px',
                  padding: '1.5rem',
                  marginBottom: '1rem',
                  background: 'rgba(30, 41, 59, 0.6)',
                  backdropFilter: 'blur(10px)',
                  boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                }}
              >
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
                  <div>
                    <h3 style={{ color: '#f1f5f9' }}>Incident #{incident.id}</h3>
                    <p style={{ color: '#cbd5e1', marginTop: '0.25rem' }}>
                      Affected Asset: <strong>{asset?.name || 'Unknown'}</strong>
                    </p>
                    <p style={{ color: '#cbd5e1', marginTop: '0.25rem' }}>
                      Detected: {new Date(incident.detected_at).toLocaleString()}
                    </p>
                  </div>
                  <span
                    style={{
                      background: getStatusColor(incident.status),
                      color: 'white',
                      padding: '0.5rem 1rem',
                      borderRadius: '15px',
                      fontSize: '0.9rem',
                      fontWeight: 'bold'
                    }}
                  >
                    {incident.status.toUpperCase()}
                  </span>
                </div>

                <div style={{ marginTop: '1rem' }}>
                  <h4>Response Actions:</h4>
                  <div style={{ display: 'flex', gap: '1rem', marginTop: '0.5rem', flexWrap: 'wrap' }}>
                    <button
                      className="button button-secondary"
                      onClick={() => handleResponse(incident.id, 'contain')}
                      disabled={loading}
                    >
                      Contain Threat
                    </button>
                    <button
                      className="button button-success"
                      onClick={() => handleResponse(incident.id, 'recover_backup')}
                      disabled={loading}
                    >
                      Recover from Backup
                    </button>
                    <button
                      className="button"
                      onClick={() => handleResponse(incident.id, 'rebuild')}
                      disabled={loading}
                    >
                      Rebuild Systems
                    </button>
                  </div>
                  <div style={{ marginTop: '0.5rem', fontSize: '0.85rem', color: '#666' }}>
                    <strong>Note:</strong> Each action has different time and cost implications
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {resolvedIncidents.length > 0 && (
        <div className="card">
          <h2>Resolved Incidents</h2>
          <div style={{ marginTop: '1rem' }}>
            {resolvedIncidents.map(incident => {
              const asset = assets.find(a => a.id === incident.asset_id);
              return (
                <div
                  key={incident.id}
                  style={{
                    border: `2px solid ${getStatusColor(incident.status)}`,
                    borderRadius: '8px',
                    padding: '1rem',
                    marginBottom: '1rem',
                    background: 'rgba(30, 41, 59, 0.6)',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div>
                      <strong style={{ color: '#f1f5f9' }}>Incident #{incident.id}</strong> - <span style={{ color: '#e2e8f0' }}>{asset?.name || 'Unknown Asset'}</span>
                    </div>
                    <span
                      style={{
                        background: getStatusColor(incident.status),
                        color: 'white',
                        padding: '0.25rem 0.75rem',
                        borderRadius: '15px',
                        fontSize: '0.85rem'
                      }}
                    >
                      {incident.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '0.5rem' }}>
                    <div>
                      <strong>Response Time:</strong> {incident.response_time || 'N/A'} minutes
                    </div>
                    <div>
                      <strong>Recovery Time:</strong> {incident.recovery_time || 'N/A'} minutes
                    </div>
                    <div>
                      <strong>Total Cost:</strong> ${(incident.total_cost || 0).toLocaleString(undefined, { maximumFractionDigits: 0 })}
                    </div>
                  </div>

                  <div style={{ marginTop: '0.75rem', padding: '0.75rem', background: '#f8f9fa', borderRadius: '5px', fontSize: '0.9rem' }}>
                    <div><strong>Business Interruption:</strong> ${(incident.business_interruption_cost || 0).toLocaleString()}</div>
                    <div><strong>Recovery Cost:</strong> ${(incident.recovery_cost || 0).toLocaleString()}</div>
                    <div><strong>Regulatory Fine:</strong> ${(incident.regulatory_fine || 0).toLocaleString()}</div>
                    <div><strong>Reputation Damage:</strong> ${(incident.reputation_damage || 0).toLocaleString()}</div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {timelineData.length > 0 && (
        <div className="card">
          <h2>Incident Timeline Analysis</h2>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={timelineData}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="name" />
              <YAxis />
              <Tooltip />
              <Legend />
              <Line type="monotone" dataKey="response" stroke="#667eea" name="Response Time (min)" />
              <Line type="monotone" dataKey="recovery" stroke="#764ba2" name="Recovery Time (min)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {incidents.length === 0 && (
        <div className="card">
          <p>No incidents recorded yet. Launch attacks from the Attack Panel to generate incidents.</p>
        </div>
      )}
    </div>
  );
};

export default IncidentResponse;
