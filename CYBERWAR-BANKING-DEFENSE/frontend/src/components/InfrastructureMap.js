import React, { useState, useEffect } from 'react';
import { getAssets } from '../services/api';
import './InfrastructureMap.css';

const InfrastructureMap = () => {
  const [assets, setAssets] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedAsset, setSelectedAsset] = useState(null);

  useEffect(() => {
    loadAssets();
  }, []);

  const loadAssets = async () => {
    try {
      const response = await getAssets();
      setAssets(response.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading assets:', error);
      setLoading(false);
    }
  };

  const getAssetColor = (asset) => {
    const risk = (asset.exposure + (100 - asset.security_level)) / 2;
    if (risk > 70) return '#dc3545';
    if (risk > 40) return '#ffc107';
    return '#28a745';
  };

  const getCriticalityColor = (criticality) => {
    if (criticality >= 80) return '#dc3545';
    if (criticality >= 50) return '#ffc107';
    return '#28a745';
  };

  if (loading) {
    return <div className="card">Loading infrastructure map...</div>;
  }

  return (
    <div>
      <div className="card">
        <h1>Bank Infrastructure Map</h1>
        <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>
          Visual representation of bank systems and their security status
        </p>
        
        <div className="infrastructure-grid">
          {assets.map(asset => (
            <div
              key={asset.id}
              className="asset-card"
              style={{ borderColor: getAssetColor(asset) }}
              onClick={() => setSelectedAsset(asset)}
            >
              <div className="asset-header">
                <h3>{asset.name}</h3>
                <span className="asset-type">{asset.asset_type}</span>
              </div>
              
              <div className="asset-metrics">
                <div className="metric">
                  <label>Criticality</label>
                  <div className="metric-bar">
                    <div
                      className="metric-fill"
                      style={{
                        width: `${asset.criticality}%`,
                        backgroundColor: getCriticalityColor(asset.criticality)
                      }}
                    />
                    <span>{asset.criticality}/100</span>
                  </div>
                </div>
                
                <div className="metric">
                  <label>Exposure</label>
                  <div className="metric-bar">
                    <div
                      className="metric-fill"
                      style={{
                        width: `${asset.exposure}%`,
                        backgroundColor: asset.exposure > 60 ? '#dc3545' : asset.exposure > 40 ? '#ffc107' : '#28a745'
                      }}
                    />
                    <span>{asset.exposure}/100</span>
                  </div>
                </div>
                
                <div className="metric">
                  <label>Security Level</label>
                  <div className="metric-bar">
                    <div
                      className="metric-fill"
                      style={{
                        width: `${asset.security_level}%`,
                        backgroundColor: asset.security_level > 70 ? '#28a745' : asset.security_level > 50 ? '#ffc107' : '#dc3545'
                      }}
                    />
                    <span>{asset.security_level}/100</span>
                  </div>
                </div>
                
                <div className="metric">
                  <label>Data Sensitivity</label>
                  <div className="metric-bar">
                    <div
                      className="metric-fill"
                      style={{
                        width: `${asset.data_sensitivity}%`,
                        backgroundColor: asset.data_sensitivity > 70 ? '#dc3545' : asset.data_sensitivity > 40 ? '#ffc107' : '#28a745'
                      }}
                    />
                    <span>{asset.data_sensitivity}/100</span>
                  </div>
                </div>
              </div>
              
              <div className="asset-value">
                <strong>Financial Value:</strong> ${asset.financial_value.toLocaleString()}
              </div>
            </div>
          ))}
        </div>
      </div>

      {selectedAsset && (
        <div className="card asset-detail-modal">
          <h2>Asset Details: {selectedAsset.name}</h2>
          <div className="asset-details">
            <div><strong>Type:</strong> {selectedAsset.asset_type}</div>
            <div><strong>Criticality:</strong> {selectedAsset.criticality}/100</div>
            <div><strong>Exposure Level:</strong> {selectedAsset.exposure}/100</div>
            <div><strong>Security Level:</strong> {selectedAsset.security_level}/100</div>
            <div><strong>Data Sensitivity:</strong> {selectedAsset.data_sensitivity}/100</div>
            <div><strong>Financial Value:</strong> ${selectedAsset.financial_value.toLocaleString()}</div>
          </div>
          <button className="button" onClick={() => setSelectedAsset(null)}>Close</button>
        </div>
      )}
    </div>
  );
};

export default InfrastructureMap;
