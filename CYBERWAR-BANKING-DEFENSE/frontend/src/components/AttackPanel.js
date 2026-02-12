import React, { useState, useEffect } from 'react';
import { getAssets, createAttack, getAttacks, progressAttack } from '../services/api';

const AttackPanel = () => {
  const [assets, setAssets] = useState([]);
  const [attacks, setAttacks] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    attack_type: 'DDoS',
    target_asset_id: '',
    attacker_skill: 50
  });

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [assetsRes, attacksRes] = await Promise.all([
        getAssets(),
        getAttacks()
      ]);
      setAssets(assetsRes.data);
      setAttacks(attacksRes.data);
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    // Supply chain attacks don't require a direct target
    if (formData.attack_type !== 'SupplyChain' && !formData.target_asset_id) {
      alert('Please select a target asset');
      return;
    }

    setLoading(true);
    try {
      await createAttack(formData);
      setFormData({ attack_type: 'DDoS', target_asset_id: '', attacker_skill: 50 });
      await loadData();
      alert('Attack simulation started!');
    } catch (error) {
      console.error('Error creating attack:', error);
      alert('Failed to create attack');
    } finally {
      setLoading(false);
    }
  };

  const handleProgress = async (attackId) => {
    try {
      await progressAttack(attackId);
      await loadData();
    } catch (error) {
      console.error('Error progressing attack:', error);
      alert('Failed to progress attack');
    }
  };

  const getStatusColor = (status) => {
    switch (status) {
      case 'successful': return '#dc3545';
      case 'failed': return '#28a745';
      case 'in_progress': return '#ffc107';
      default: return '#6c757d';
    }
  };

  const getStageLabel = (stage) => {
    switch (stage) {
      case 'recon': return 'Reconnaissance';
      case 'exploit': return 'Exploitation';
      case 'impact': return 'Impact';
      default: return stage;
    }
  };

  return (
    <div>
      <div className="card">
        <h1>Attack Simulation Panel</h1>
        <p style={{ marginBottom: '1.5rem', color: '#666' }}>
          Simulate cyber attacks on bank infrastructure to test defense capabilities
        </p>

        <form onSubmit={handleSubmit}>
          <div className="grid">
            <div className="input-group">
              <label>Attack Type</label>
              <select
                value={formData.attack_type}
                onChange={(e) => setFormData({ ...formData, attack_type: e.target.value })}
                required
              >
                <option value="DDoS">DDoS Attack</option>
                <option value="Ransomware">Ransomware Attack</option>
                <option value="DataBreach">Data Breach</option>
                <option value="SupplyChain">Supply Chain Attack</option>
                <option value="InsiderThreat">Insider Threat</option>
                <option value="InfrastructureSabotage">Infrastructure Sabotage</option>
              </select>
            </div>

            <div className="input-group">
              <label>Target Asset {formData.attack_type === 'SupplyChain' ? '(Optional - affects multiple assets)' : ''}</label>
              <select
                value={formData.target_asset_id}
                onChange={(e) => setFormData({ ...formData, target_asset_id: e.target.value })}
                required={formData.attack_type !== 'SupplyChain'}
              >
                <option value="">Select an asset...</option>
                {assets.map(asset => (
                  <option key={asset.id} value={asset.id}>
                    {asset.name} (Criticality: {asset.criticality})
                  </option>
                ))}
              </select>
              {formData.attack_type === 'SupplyChain' && (
                <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.5rem' }}>
                  Supply chain attacks target vendor systems and can affect multiple bank assets
                </p>
              )}
              {formData.attack_type === 'InsiderThreat' && (
                <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.5rem' }}>
                  Insider threats have high success probability and are harder to detect
                </p>
              )}
              {formData.attack_type === 'InfrastructureSabotage' && (
                <p style={{ fontSize: '0.85rem', color: '#94a3b8', marginTop: '0.5rem' }}>
                  Infrastructure sabotage requires physical access and is very difficult
                </p>
              )}
            </div>

            <div className="input-group">
              <label>Attacker Skill Level (0-100)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={formData.attacker_skill}
                onChange={(e) => setFormData({ ...formData, attacker_skill: parseInt(e.target.value) })}
                required
              />
            </div>
          </div>

          <button type="submit" className="button" disabled={loading}>
            {loading ? 'Launching Attack...' : 'Launch Attack Simulation'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2>Active & Recent Attacks</h2>
        {attacks.length === 0 ? (
          <p>No attacks recorded yet. Launch an attack to begin simulation.</p>
        ) : (
          <div style={{ marginTop: '1rem' }}>
            {attacks.map(attack => {
              const asset = assets.find(a => a.id === attack.target_asset_id);
              return (
                <div
                  key={attack.id}
                  style={{
                    border: `2px solid ${getStatusColor(attack.status)}`,
                    borderRadius: '16px',
                    padding: '1.5rem',
                    marginBottom: '1.5rem',
                    background: 'rgba(30, 41, 59, 0.6)',
                    backdropFilter: 'blur(10px)',
                    boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.3)'
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                    <div>
                      <strong>{attack.attack_type}</strong> on <strong>{asset?.name || 'Unknown Asset'}</strong>
                    </div>
                    <span
                      style={{
                        background: getStatusColor(attack.status),
                        color: 'white',
                        padding: '0.5rem 1rem',
                        borderRadius: '12px',
                        fontSize: '0.8rem',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        letterSpacing: '0.5px',
                        boxShadow: '0 2px 4px rgba(0, 0, 0, 0.2)'
                      }}
                    >
                      {attack.status.toUpperCase()}
                    </span>
                  </div>
                  
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', marginTop: '0.5rem' }}>
                    <div>
                      <strong>Stage:</strong> {getStageLabel(attack.stage)}
                    </div>
                    <div>
                      <strong>Success Probability:</strong> {(attack.success_probability * 100).toFixed(1)}%
                    </div>
                    <div>
                      <strong>Attacker Skill:</strong> {attack.attacker_skill}
                    </div>
                    {(attack.status === 'successful' || attack.status === 'failed') && (
                      <div>
                        <strong>Result:</strong> {attack.was_successful ? '✅ Successful' : '❌ Failed'}
                      </div>
                    )}
                  </div>

                  {(attack.status === 'pending' || attack.status === 'in_progress') && (
                    <button
                      className="button"
                      style={{ marginTop: '0.75rem' }}
                      onClick={() => handleProgress(attack.id)}
                    >
                      {attack.status === 'pending' 
                        ? 'Start Attack (Reconnaissance)' 
                        : `Progress to ${attack.stage === 'recon' ? 'Exploitation' : attack.stage === 'exploit' ? 'Impact' : 'Next'} Stage`}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default AttackPanel;
