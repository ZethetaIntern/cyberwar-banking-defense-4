import React, { useEffect, useRef, useState } from 'react';
import * as d3 from 'd3';
import { getAssets, getAttacks } from '../services/api';

const NetworkVisualization = () => {
  const svgRef = useRef();
  const [assets, setAssets] = useState([]);
  const [attacks, setAttacks] = useState([]);

  useEffect(() => {
    loadData();
    const interval = setInterval(loadData, 3000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (assets.length > 0) {
      drawNetwork();
    }
  }, [assets, attacks]);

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

  const drawNetwork = () => {
    const svg = d3.select(svgRef.current);
    svg.selectAll('*').remove();

    const width = 800;
    const height = 600;
    svg.attr('width', width).attr('height', height);

    // Create force simulation
    const simulation = d3.forceSimulation(assets)
      .force('link', d3.forceLink().id(d => d.id).distance(100))
      .force('charge', d3.forceManyBody().strength(-300))
      .force('center', d3.forceCenter(width / 2, height / 2))
      .force('collision', d3.forceCollide().radius(50));

    // Create links (connections between assets)
    const links = [];
    for (let i = 0; i < assets.length - 1; i++) {
      links.push({ source: assets[i].id, target: assets[i + 1].id });
    }

    const link = svg.append('g')
      .selectAll('line')
      .data(links)
      .enter().append('line')
      .attr('stroke', '#999')
      .attr('stroke-opacity', 0.6)
      .attr('stroke-width', 2);

    // Create nodes (assets)
    const node = svg.append('g')
      .selectAll('circle')
      .data(assets)
      .enter().append('circle')
      .attr('r', d => Math.sqrt(d.financial_value / 100000) + 10)
      .attr('fill', d => {
        const risk = (d.exposure + (100 - d.security_level)) / 2;
        if (risk > 70) return '#dc3545';
        if (risk > 40) return '#ffc107';
        return '#28a745';
      })
      .attr('stroke', '#fff')
      .attr('stroke-width', 2)
      .call(d3.drag()
        .on('start', dragstarted)
        .on('drag', dragged)
        .on('end', dragended));

    // Add labels
    const label = svg.append('g')
      .selectAll('text')
      .data(assets)
      .enter().append('text')
      .text(d => d.name)
      .attr('font-size', '12px')
      .attr('dx', 15)
      .attr('dy', 4)
      .attr('fill', '#333');

    // Highlight attacked assets
    const activeAttacks = attacks.filter(a => a.status === 'in_progress' || a.status === 'successful');
    activeAttacks.forEach(attack => {
      if (attack.target_asset_id) {
        const attackedNode = node.filter(d => d.id === attack.target_asset_id);
        attackedNode.attr('stroke', '#dc3545')
          .attr('stroke-width', 4);
      }
    });

    // Update positions on simulation tick
    simulation.on('tick', () => {
      link
        .attr('x1', d => d.source.x)
        .attr('y1', d => d.source.y)
        .attr('x2', d => d.target.x)
        .attr('y2', d => d.target.y);

      node
        .attr('cx', d => d.x)
        .attr('cy', d => d.y);

      label
        .attr('x', d => d.x)
        .attr('y', d => d.y);
    });

    function dragstarted(event, d) {
      if (!event.active) simulation.alphaTarget(0.3).restart();
      d.fx = d.x;
      d.fy = d.y;
    }

    function dragged(event, d) {
      d.fx = event.x;
      d.fy = event.y;
    }

    function dragended(event, d) {
      if (!event.active) simulation.alphaTarget(0);
      d.fx = null;
      d.fy = null;
    }
  };

  return (
    <div className="card">
      <h1>Network Infrastructure Visualization</h1>
      <p style={{ marginBottom: '1.5rem', color: '#94a3b8' }}>
        Interactive network diagram showing bank assets and attack paths
      </p>
      <div style={{ overflow: 'auto', border: '1px solid rgba(148, 163, 184, 0.2)', borderRadius: '12px', background: 'rgba(15, 23, 42, 0.4)' }}>
        <svg ref={svgRef}></svg>
      </div>
      <div style={{ marginTop: '1rem', fontSize: '0.9rem', color: '#94a3b8' }}>
        <div>🟢 Low Risk | 🟡 Medium Risk | 🔴 High Risk</div>
        <div>Red borders indicate assets under active attack</div>
      </div>
    </div>
  );
};

export default NetworkVisualization;
