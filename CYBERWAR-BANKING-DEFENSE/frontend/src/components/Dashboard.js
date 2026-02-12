import React, { useState, useEffect } from 'react';
import { getDashboard, getAttacks, getIncidents } from '../services/api';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';

const Dashboard = () => {
  const [dashboardData, setDashboardData] = useState(null);
  const [attacks, setAttacks] = useState([]);
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 5000); // Refresh every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadData = async () => {
    try {
      const [dashboardRes, attacksRes, incidentsRes] = await Promise.all([
        getDashboard(),
        getAttacks(),
        getIncidents()
      ]);
      setDashboardData(dashboardRes.data);
      setAttacks(attacksRes.data);
      setIncidents(incidentsRes.data);
      setLoading(false);
    } catch (error) {
      console.error('Error loading dashboard:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="card">Loading dashboard...</div>;
  }

  if (!dashboardData) {
    return <div className="card">Error loading dashboard data</div>;
  }

  const riskClass = `risk-${dashboardData.risk_level.toLowerCase()}`;

  const recentAttacks = attacks.slice(0, 10).map(attack => ({
    name: attack.attack_type,
    probability: (attack.success_probability * 100).toFixed(1),
    skill: attack.attacker_skill
  }));

  const incidentCosts = incidents.slice(0, 5).map(incident => ({
    id: `Incident ${incident.id}`,
    cost: incident.total_cost
  }));

  return (
    <div>
      <div className="card">
        <h1>Security Overview Dashboard</h1>
        <div className="grid" style={{ marginTop: '1rem' }}>
          <div className="stat-card">
            <h3>Security Posture Score</h3>
            <div className="value">{dashboardData.security_posture_score.toFixed(1)}/100</div>
          </div>
          <div className="stat-card">
            <h3>Defense Strength</h3>
            <div className="value">{dashboardData.defense_strength.toFixed(1)}%</div>
          </div>
          <div className="stat-card">
            <h3>Active Threats</h3>
            <div className="value">{dashboardData.active_threats}</div>
          </div>
          <div className="stat-card">
            <h3>Active Incidents</h3>
            <div className="value">{dashboardData.active_incidents}</div>
          </div>
        </div>
        <div style={{ marginTop: '1.5rem', fontSize: '1.2rem' }}>
          <strong>Risk Level:</strong>
          <span className={`risk-indicator ${riskClass}`}>
            {dashboardData.risk_level}
          </span>
        </div>
      </div>

      <div className="grid">
        <div className="card">
          <h2>Financial Impact</h2>
          <div style={{ marginTop: '1rem' }}>
            <div style={{ marginBottom: '1rem' }}>
              <strong>Total Losses Avoided:</strong>
              <div style={{ fontSize: '1.75rem', color: '#10b981', marginTop: '0.5rem', fontWeight: '700' }}>
                ${dashboardData.total_losses_avoided.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>
            <div>
              <strong>Total Losses Incurred:</strong>
              <div style={{ fontSize: '1.75rem', color: '#ef4444', marginTop: '0.5rem', fontWeight: '700' }}>
                ${dashboardData.total_losses_incurred.toLocaleString(undefined, { maximumFractionDigits: 0 })}
              </div>
            </div>
          </div>
        </div>

        <div className="card">
          <h2>Recent Attack Activity</h2>
          {recentAttacks.length > 0 ? (
            <ResponsiveContainer width="100%" height={300}>
              <BarChart data={recentAttacks}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="name" />
                <YAxis />
                <Tooltip />
                <Legend />
                <Bar dataKey="probability" fill="#667eea" name="Success Probability %" />
                <Bar dataKey="skill" fill="#764ba2" name="Attacker Skill" />
              </BarChart>
            </ResponsiveContainer>
          ) : (
            <p>No recent attacks</p>
          )}
        </div>
      </div>

      {incidentCosts.length > 0 && (
        <div className="card">
          <h2>Recent Incident Costs</h2>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={incidentCosts}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey="id" />
              <YAxis />
              <Tooltip formatter={(value) => `$${value.toLocaleString()}`} />
              <Bar dataKey="cost" fill="#dc3545" name="Total Cost" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
