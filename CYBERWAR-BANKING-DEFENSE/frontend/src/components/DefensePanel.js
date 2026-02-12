import React, { useState, useEffect } from 'react';
import { getBudget, updateBudget } from '../services/api';
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from 'recharts';

const DefensePanel = () => {
  const [budget, setBudget] = useState(null);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    total_budget: 1000000,
    prevention: 30,
    detection: 25,
    response: 20,
    recovery: 15,
    training: 10
  });

  useEffect(() => {
    loadBudget();
  }, []);

  const loadBudget = async () => {
    try {
      const response = await getBudget();
      const data = response.data;
      setBudget(data);
      setFormData({
        total_budget: data.total_budget,
        prevention: data.prevention,
        detection: data.detection,
        response: data.response,
        recovery: data.recovery,
        training: data.training
      });
    } catch (error) {
      console.error('Error loading budget:', error);
    }
  };

  const handleChange = (field, value) => {
    const numValue = parseFloat(value) || 0;
    setFormData(prev => ({ ...prev, [field]: numValue }));
  };

  const validatePercentages = () => {
    const total = formData.prevention + formData.detection + formData.response + formData.recovery + formData.training;
    return Math.abs(total - 100) < 0.01;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!validatePercentages()) {
      alert('Budget allocation percentages must sum to 100%');
      return;
    }

    setLoading(true);
    try {
      const response = await updateBudget(formData);
      setBudget(response.data);
      alert('Budget allocation updated successfully!');
    } catch (error) {
      console.error('Error updating budget:', error);
      alert('Failed to update budget');
    } finally {
      setLoading(false);
    }
  };

  const getTotalPercentage = () => {
    return formData.prevention + formData.detection + formData.response + formData.recovery + formData.training;
  };

  const pieData = [
    { name: 'Prevention', value: formData.prevention },
    { name: 'Detection', value: formData.detection },
    { name: 'Response', value: formData.response },
    { name: 'Recovery', value: formData.recovery },
    { name: 'Training', value: formData.training }
  ];

  const COLORS = ['#667eea', '#764ba2', '#f093fb', '#4facfe', '#00f2fe'];

  return (
    <div>
      <div className="card">
        <h1>Defense Allocation Panel</h1>
        <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>
          Allocate your annual cybersecurity budget across different defense categories
        </p>

        {budget && (
          <div style={{ marginBottom: '1.5rem', padding: '1rem', background: '#f8f9fa', borderRadius: '8px' }}>
            <h3>Current Defense Strength: {budget.defense_strength?.toFixed(1) || 'N/A'}%</h3>
            <p style={{ color: '#666', marginTop: '0.5rem' }}>
              Defense strength is calculated using diminishing returns to reflect realistic security investment outcomes.
            </p>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Total Annual Budget (USD)</label>
            <input
              type="number"
              min="0"
              step="10000"
              value={formData.total_budget}
              onChange={(e) => handleChange('total_budget', e.target.value)}
              required
            />
          </div>

          <h3 style={{ marginTop: '1.5rem', marginBottom: '1rem' }}>Budget Allocation (%)</h3>
          <p style={{ color: '#666', marginBottom: '1rem', fontSize: '0.9rem' }}>
            Allocate percentages that sum to 100%
          </p>

          <div className="grid">
            <div className="input-group">
              <label>Prevention (Firewalls, Access Control)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.prevention}
                onChange={(e) => handleChange('prevention', e.target.value)}
                required
              />
              <div style={{ marginTop: '0.5rem', color: '#94a3b8', fontWeight: '600' }}>
                ${(formData.total_budget * formData.prevention / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>

            <div className="input-group">
              <label>Detection (SIEM, Monitoring)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.detection}
                onChange={(e) => handleChange('detection', e.target.value)}
                required
              />
              <div style={{ marginTop: '0.5rem', color: '#94a3b8', fontWeight: '600' }}>
                ${(formData.total_budget * formData.detection / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>

            <div className="input-group">
              <label>Response (Incident Response Team)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.response}
                onChange={(e) => handleChange('response', e.target.value)}
                required
              />
              <div style={{ marginTop: '0.5rem', color: '#94a3b8', fontWeight: '600' }}>
                ${(formData.total_budget * formData.response / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>

            <div className="input-group">
              <label>Recovery (Backups, DR)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.recovery}
                onChange={(e) => handleChange('recovery', e.target.value)}
                required
              />
              <div style={{ marginTop: '0.5rem', color: '#94a3b8', fontWeight: '600' }}>
                ${(formData.total_budget * formData.recovery / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>

            <div className="input-group">
              <label>Training (Employee Awareness)</label>
              <input
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={formData.training}
                onChange={(e) => handleChange('training', e.target.value)}
                required
              />
              <div style={{ marginTop: '0.5rem', color: '#94a3b8', fontWeight: '600' }}>
                ${(formData.total_budget * formData.training / 100).toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>
          </div>

          <div style={{ 
            marginTop: '1rem', 
            padding: '1rem', 
            background: getTotalPercentage() === 100 
              ? 'rgba(16, 185, 129, 0.15)' 
              : 'rgba(239, 68, 68, 0.15)', 
            borderRadius: '12px',
            border: `1px solid ${getTotalPercentage() === 100 ? 'rgba(16, 185, 129, 0.3)' : 'rgba(239, 68, 68, 0.3)'}`
          }}>
            <strong style={{ color: '#e2e8f0' }}>Total Allocation: {getTotalPercentage().toFixed(1)}%</strong>
            {getTotalPercentage() !== 100 && (
              <div style={{ color: '#fca5a5', marginTop: '0.5rem' }}>
                ⚠️ Budget allocation must sum to exactly 100%
              </div>
            )}
          </div>

          <button
            type="submit"
            className="button"
            disabled={loading || getTotalPercentage() !== 100}
            style={{ marginTop: '1.5rem' }}
          >
            {loading ? 'Updating...' : 'Update Budget Allocation'}
          </button>
        </form>
      </div>

      <div className="card">
        <h2>Budget Allocation Visualization</h2>
        <ResponsiveContainer width="100%" height={400}>
          <PieChart>
            <Pie
              data={pieData}
              cx="50%"
              cy="50%"
              labelLine={false}
              label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              outerRadius={120}
              fill="#8884d8"
              dataKey="value"
            >
              {pieData.map((entry, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip />
            <Legend />
          </PieChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default DefensePanel;
