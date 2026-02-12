from flask import Flask, request, jsonify
from flask_cors import CORS
from flask_sqlalchemy import SQLAlchemy
from flask_socketio import SocketIO, emit, join_room, leave_room
from datetime import datetime, timedelta
import random
import math
import os
import json
import uuid

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///cyberwar_banking.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
app.config['SECRET_KEY'] = 'cyberwar-banking-defense-secret-key'
CORS(app, resources={r"/*": {"origins": "*"}})

db = SQLAlchemy(app)
# Use threading mode for better Windows compatibility, or auto-detect
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

# Database Models - Updated to match specification schema
class BankInfrastructure(db.Model):
    __tablename__ = 'bank_infrastructure'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    asset_name = db.Column(db.String(100), nullable=False)
    asset_type = db.Column(db.String(50), nullable=True)  # Additional field for compatibility
    criticality = db.Column(db.Integer, default=50)  # 0-100
    exposure = db.Column(db.Integer, default=50)  # 0-100
    security_level = db.Column(db.Integer, default=50)  # 0-100
    data_sensitivity = db.Column(db.Integer, default=50)  # 0-100
    value_if_breached = db.Column(db.Float, default=1000000)  # DECIMAL - value if breached
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    
    # Alias properties for backward compatibility
    @property
    def name(self):
        return self.asset_name
    
    @property
    def financial_value(self):
        return self.value_if_breached

# Keep BankAsset as alias for backward compatibility
BankAsset = BankInfrastructure

class SecurityBudget(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    total_budget = db.Column(db.Float, default=1000000)  # Annual budget in USD
    prevention = db.Column(db.Float, default=0.30)  # Percentage
    detection = db.Column(db.Float, default=0.25)  # Percentage
    response = db.Column(db.Float, default=0.20)  # Percentage
    recovery = db.Column(db.Float, default=0.15)  # Percentage
    training = db.Column(db.Float, default=0.10)  # Percentage
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class AttackEvent(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    attack_type = db.Column(db.String(50), nullable=False)  # DDoS, Ransomware, DataBreach, SupplyChain, InsiderThreat, InfrastructureSabotage
    target_asset_id = db.Column(db.String(36), db.ForeignKey('bank_infrastructure.id'), nullable=True)  # Nullable for supply chain attacks
    attacker_skill = db.Column(db.Integer, default=50)  # 0-100
    success_probability = db.Column(db.Float, default=0.5)
    status = db.Column(db.String(20), default='pending')  # pending, in_progress, successful, failed
    stage = db.Column(db.String(20), default='recon')  # recon, exploit, impact
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)
    was_successful = db.Column(db.Boolean, nullable=True)  # None until attack completes
    attacker_role = db.Column(db.String(50), default='RedTeam')  # RedTeam, Insider, External
    lateral_movement = db.Column(db.Boolean, default=False)  # For advanced attacks
    affected_assets = db.Column(db.String(500), nullable=True)  # JSON array of affected asset IDs

class Incident(db.Model):
    __tablename__ = 'incidents'
    id = db.Column(db.Integer, primary_key=True)
    attack_event_id = db.Column(db.Integer, db.ForeignKey('attack_event.id'), nullable=False)
    asset_id = db.Column(db.String(36), db.ForeignKey('bank_infrastructure.id'), nullable=False)
    detected_at = db.Column(db.DateTime, default=datetime.utcnow)
    response_time = db.Column(db.Integer, nullable=True)  # minutes
    recovery_time = db.Column(db.Integer, nullable=True)  # minutes
    status = db.Column(db.String(20), default='active')  # active, contained, recovered, resolved
    business_interruption_cost = db.Column(db.Float, default=0)
    recovery_cost = db.Column(db.Float, default=0)
    regulatory_fine = db.Column(db.Float, default=0)
    reputation_damage = db.Column(db.Float, default=0)
    total_cost = db.Column(db.Float, default=0)

class IncidentResponse(db.Model):
    __tablename__ = 'incident_responses'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = db.Column(db.Integer, db.ForeignKey('incidents.id'), nullable=False)
    action_type = db.Column(db.String(50), nullable=False)  # contain, recover_backup, rebuild
    taken_at = db.Column(db.DateTime, default=datetime.utcnow)
    effectiveness = db.Column(db.Float, default=0.5)  # 0-1

class IncidentsResolved(db.Model):
    __tablename__ = 'incidents_resolved'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    incident_id = db.Column(db.Integer, db.ForeignKey('incidents.id'), nullable=False)
    resolution_type = db.Column(db.String(50), nullable=False)  # payment, recovery, backup_restore
    cost = db.Column(db.Float, default=0)  # DECIMAL - resolution cost
    time_to_resolve_hours = db.Column(db.Integer, nullable=True)  # Time to resolve in hours
    data_recovered_percent = db.Column(db.Integer, default=0)  # 0-100
    timestamp = db.Column(db.DateTime, default=datetime.utcnow)

class SecurityMeasure(db.Model):
    __tablename__ = 'security_measures'
    id = db.Column(db.String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    round_id = db.Column(db.Integer, nullable=False)  # Round when measure was applied
    asset_id = db.Column(db.String(36), db.ForeignKey('bank_infrastructure.id'), nullable=True)  # NULL for global measures
    measure_type = db.Column(db.String(50), nullable=False)  # firewall, encryption, training, etc
    effectiveness = db.Column(db.Integer, default=50)  # 0-100
    cost = db.Column(db.Float, default=0)  # DECIMAL - cost of measure
    implementation_time_days = db.Column(db.Integer, default=0)  # Days to implement
    applied_date = db.Column(db.Date, default=datetime.utcnow)

class RiskReport(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    generated_at = db.Column(db.DateTime, default=datetime.utcnow)
    security_posture_score = db.Column(db.Float, default=50)  # 0-100
    total_losses_avoided = db.Column(db.Float, default=0)
    total_losses_incurred = db.Column(db.Float, default=0)
    risk_level = db.Column(db.String(20), default='Medium')  # Low, Medium, High
    active_threats = db.Column(db.Integer, default=0)
    active_incidents = db.Column(db.Integer, default=0)

# Multiplayer and Game Session Models
class GameSession(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    session_code = db.Column(db.String(10), unique=True, nullable=False)
    status = db.Column(db.String(20), default='waiting')  # waiting, active, completed
    current_round = db.Column(db.Integer, default=1)
    max_rounds = db.Column(db.Integer, default=8)
    scenario_id = db.Column(db.Integer, nullable=True)
    difficulty = db.Column(db.String(20), default='Medium')  # Easy, Medium, Hard
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    started_at = db.Column(db.DateTime, nullable=True)
    completed_at = db.Column(db.DateTime, nullable=True)

class Player(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    game_session_id = db.Column(db.Integer, db.ForeignKey('game_session.id'), nullable=False)
    player_name = db.Column(db.String(100), nullable=False)
    role = db.Column(db.String(50), nullable=False)  # CISO, RedTeam, Regulator, InsuranceProvider, CriticalInfrastructure
    socket_id = db.Column(db.String(100), nullable=True)
    score = db.Column(db.Float, default=0)
    is_ready = db.Column(db.Boolean, default=False)
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

class GameRound(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    game_session_id = db.Column(db.Integer, db.ForeignKey('game_session.id'), nullable=False)
    round_number = db.Column(db.Integer, nullable=False)
    status = db.Column(db.String(20), default='planning')  # planning, active, completed
    started_at = db.Column(db.DateTime, default=datetime.utcnow)
    completed_at = db.Column(db.DateTime, nullable=True)

class Scenario(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    description = db.Column(db.Text, nullable=True)
    difficulty = db.Column(db.String(20), default='Medium')
    initial_budget = db.Column(db.Float, default=1000000)
    attack_frequency = db.Column(db.Float, default=0.3)  # Probability per round
    special_conditions = db.Column(db.Text, nullable=True)  # JSON
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class PlayerScore(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    player_id = db.Column(db.Integer, db.ForeignKey('player.id'), nullable=False)
    game_session_id = db.Column(db.Integer, db.ForeignKey('game_session.id'), nullable=False)
    round_number = db.Column(db.Integer, nullable=False)
    score = db.Column(db.Float, default=0)
    metrics = db.Column(db.Text, nullable=True)  # JSON with role-specific metrics
    calculated_at = db.Column(db.DateTime, default=datetime.utcnow)

class InsurancePolicy(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    game_session_id = db.Column(db.Integer, db.ForeignKey('game_session.id'), nullable=False)
    policy_type = db.Column(db.String(50), nullable=False)  # CyberLiability, BusinessInterruption, etc.
    coverage_amount = db.Column(db.Float, default=0)
    premium = db.Column(db.Float, default=0)
    deductible = db.Column(db.Float, default=0)
    active = db.Column(db.Boolean, default=True)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

class ComplianceViolation(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    game_session_id = db.Column(db.Integer, db.ForeignKey('game_session.id'), nullable=False)
    violation_type = db.Column(db.String(50), nullable=False)
    severity = db.Column(db.String(20), default='Medium')  # Low, Medium, High, Critical
    fine_amount = db.Column(db.Float, default=0)
    detected_at = db.Column(db.DateTime, default=datetime.utcnow)
    resolved = db.Column(db.Boolean, default=False)

# Simulation Logic
class SimulationEngine:
    @staticmethod
    def calculate_defense_strength(budget):
        """Calculate overall defense strength with diminishing returns"""
        weights = {
            'prevention': 0.30,
            'detection': 0.25,
            'response': 0.20,
            'recovery': 0.15,
            'training': 0.10
        }
        
        total_strength = 0
        for category, weight in weights.items():
            percentage = getattr(budget, category, 0)
            # Diminishing returns: sqrt function
            strength = math.sqrt(percentage / 100) * 100
            total_strength += strength * weight
        
        return min(total_strength, 100)
    
    @staticmethod
    def calculate_attack_success(attack, asset, defense_strength):
        """Calculate attack success probability based on attack type"""
        # Attack type modifiers
        attack_type_modifiers = {
            'DDoS': 0.7,  # Higher base success, but easier to mitigate
            'Ransomware': 0.5,
            'DataBreach': 0.4,
            'SupplyChain': 0.6,  # Harder to detect
            'InsiderThreat': 0.8,  # High success, low detection
            'InfrastructureSabotage': 0.3  # Very difficult, requires physical access
        }
        
        base_probability = attack_type_modifiers.get(attack.attack_type, 0.5)
        
        if asset:
            # Asset exposure increases success chance
            exposure_factor = asset.exposure / 100
            # Asset security level decreases success chance
            security_factor = 1 - (asset.security_level / 100)
        else:
            # For supply chain attacks, no direct asset
            exposure_factor = 0.7  # High exposure through vendors
            security_factor = 0.5  # Moderate security assumption
        
        # Attacker skill increases success chance
        skill_factor = attack.attacker_skill / 100
        
        # Defense strength decreases success chance
        defense_factor = 1 - (defense_strength / 100)
        
        # Insider threats bypass many defenses
        if attack.attack_type == 'InsiderThreat':
            defense_factor = 1 - (defense_strength / 200)  # Less effective against insiders
        
        success_prob = base_probability * (1 + exposure_factor * 0.3) * (1 + skill_factor * 0.3) * defense_factor * (security_factor if asset else 0.7)
        
        return max(0.1, min(0.9, success_prob))
    
    @staticmethod
    def calculate_incident_cost(incident, asset):
        """Calculate total incident cost"""
        # Business interruption (per hour of downtime)
        downtime_hours = (incident.recovery_time or 0) / 60
        hourly_loss = asset.financial_value * 0.01  # 1% of asset value per hour
        business_cost = downtime_hours * hourly_loss
        
        # Recovery cost (based on asset criticality)
        recovery_cost = asset.financial_value * (asset.criticality / 100) * 0.1
        
        # Regulatory fine (based on data sensitivity)
        if asset.data_sensitivity > 70:
            regulatory_fine = asset.financial_value * 0.05
        elif asset.data_sensitivity > 40:
            regulatory_fine = asset.financial_value * 0.02
        else:
            regulatory_fine = asset.financial_value * 0.01
        
        # Reputation damage (based on criticality and data sensitivity)
        reputation_damage = asset.financial_value * (asset.criticality / 100) * (asset.data_sensitivity / 100) * 0.15
        
        total_cost = business_cost + recovery_cost + regulatory_fine + reputation_damage
        
        return {
            'business_interruption_cost': business_cost,
            'recovery_cost': recovery_cost,
            'regulatory_fine': regulatory_fine,
            'reputation_damage': reputation_damage,
            'total_cost': total_cost
        }
    
    @staticmethod
    def calculate_security_posture(budget, assets, recent_incidents):
        """Calculate overall security posture score"""
        defense_strength = SimulationEngine.calculate_defense_strength(budget)
        
        # Average asset security
        avg_asset_security = sum(a.security_level for a in assets) / len(assets) if assets else 50
        
        # Incident penalty
        incident_penalty = min(len(recent_incidents) * 5, 30)
        
        posture = (defense_strength * 0.5 + avg_asset_security * 0.5) - incident_penalty
        
        return max(0, min(100, posture))

# API Routes
@app.route('/api/assets', methods=['GET'])
def get_assets():
    assets = BankInfrastructure.query.all()
    return jsonify([{
        'id': a.id,
        'name': a.name,
        'asset_type': a.asset_type,
        'criticality': a.criticality,
        'exposure': a.exposure,
        'security_level': a.security_level,
        'data_sensitivity': a.data_sensitivity,
        'financial_value': a.financial_value
    } for a in assets])

@app.route('/api/assets', methods=['POST'])
def create_asset():
    data = request.json
    asset = BankInfrastructure(
        asset_name=data.get('name') or data.get('asset_name', 'New Asset'),
        asset_type=data.get('asset_type', 'Unknown'),
        criticality=data.get('criticality', 50),
        exposure=data.get('exposure', 50),
        security_level=data.get('security_level', 50),
        data_sensitivity=data.get('data_sensitivity', 50),
        value_if_breached=data.get('financial_value') or data.get('value_if_breached', 1000000)
    )
    db.session.add(asset)
    db.session.commit()
    return jsonify({'id': asset.id, 'message': 'Asset created'}), 201

@app.route('/api/budget', methods=['GET'])
def get_budget():
    budget = SecurityBudget.query.first()
    if not budget:
        budget = SecurityBudget()
        db.session.add(budget)
        db.session.commit()
    return jsonify({
        'id': budget.id,
        'total_budget': budget.total_budget,
        'prevention': budget.prevention,
        'detection': budget.detection,
        'response': budget.response,
        'recovery': budget.recovery,
        'training': budget.training
    })

@app.route('/api/budget', methods=['PUT'])
def update_budget():
    data = request.json
    budget = SecurityBudget.query.first()
    if not budget:
        budget = SecurityBudget()
        db.session.add(budget)
    
    budget.total_budget = data.get('total_budget', budget.total_budget)
    budget.prevention = data.get('prevention', budget.prevention)
    budget.detection = data.get('detection', budget.detection)
    budget.response = data.get('response', budget.response)
    budget.recovery = data.get('recovery', budget.recovery)
    budget.training = data.get('training', budget.training)
    
    db.session.commit()
    
    # Calculate defense strength
    defense_strength = SimulationEngine.calculate_defense_strength(budget)
    
    return jsonify({
        'id': budget.id,
        'total_budget': budget.total_budget,
        'prevention': budget.prevention,
        'detection': budget.detection,
        'response': budget.response,
        'recovery': budget.recovery,
        'training': budget.training,
        'defense_strength': defense_strength
    })

@app.route('/api/attacks', methods=['POST'])
def create_attack():
    data = request.json
    target_asset_id = data.get('target_asset_id')
    
    # Supply chain attacks may not have direct target
    asset = None
    if target_asset_id:
        asset = BankInfrastructure.query.get(target_asset_id)
        if not asset:
            return jsonify({'error': 'Asset not found'}), 404
    
    budget = SecurityBudget.query.first()
    if not budget:
        budget = SecurityBudget()
        db.session.add(budget)
        db.session.commit()
    
    attack = AttackEvent(
        attack_type=data['attack_type'],
        target_asset_id=target_asset_id,
        attacker_skill=data.get('attacker_skill', random.randint(40, 80)),
        attacker_role=data.get('attacker_role', 'RedTeam')
    )
    
    defense_strength = SimulationEngine.calculate_defense_strength(budget)
    attack.success_probability = SimulationEngine.calculate_attack_success(attack, asset, defense_strength)
    
    # Special handling for different attack types
    if attack.attack_type == 'SupplyChain':
        # Supply chain attacks can affect multiple assets
        attack.lateral_movement = True
    elif attack.attack_type == 'InsiderThreat':
        # Insider threats have higher base success
        attack.success_probability = min(0.95, attack.success_probability * 1.2)
    
    db.session.add(attack)
    db.session.commit()
    
    return jsonify({
        'id': attack.id,
        'attack_type': attack.attack_type,
        'target_asset_id': attack.target_asset_id,
        'success_probability': attack.success_probability,
        'status': attack.status,
        'stage': attack.stage,
        'attacker_role': attack.attacker_role
    }), 201

@app.route('/api/attacks/<int:attack_id>/progress', methods=['POST'])
def progress_attack(attack_id):
    attack = AttackEvent.query.get(attack_id)
    if not attack:
        return jsonify({'error': 'Attack not found'}), 404
    
    if attack.status == 'pending':
        attack.status = 'in_progress'
        attack.stage = 'recon'
    elif attack.stage == 'recon':
        attack.stage = 'exploit'
    elif attack.stage == 'exploit':
        attack.stage = 'impact'
        # Determine success
        success = random.random() < attack.success_probability
        attack.was_successful = success
        attack.status = 'successful' if success else 'failed'
        attack.completed_at = datetime.utcnow()
        
        if success:
            # Handle different attack types
            if attack.attack_type == 'SupplyChain':
                # Supply chain attacks can affect multiple assets
                assets = BankInfrastructure.query.all()
                affected = random.sample(assets, min(3, len(assets)))
                attack.affected_assets = ','.join(str(a.id) for a in affected)
                # Create incidents for each affected asset
                for asset in affected:
                    incident = Incident(
                        attack_event_id=attack.id,
                        asset_id=asset.id,
                        status='active'
                    )
                    db.session.add(incident)
            elif attack.attack_type == 'InsiderThreat':
                # Insider threats may have lateral movement
                if random.random() < 0.5:
                    attack.lateral_movement = True
                    # Affect additional connected assets
                    assets = BankInfrastructure.query.filter(BankInfrastructure.id != attack.target_asset_id).all()
                    if assets:
                        additional = random.choice(assets)
                        incident = Incident(
                            attack_event_id=attack.id,
                            asset_id=additional.id,
                            status='active'
                        )
                        db.session.add(incident)
            
            # Create primary incident
            if attack.target_asset_id:
                incident = Incident(
                    attack_event_id=attack.id,
                    asset_id=attack.target_asset_id,
                    status='active'
                )
                db.session.add(incident)
    
    db.session.commit()
    
    return jsonify({
        'id': attack.id,
        'status': attack.status,
        'stage': attack.stage,
        'was_successful': attack.was_successful,
        'lateral_movement': attack.lateral_movement,
        'affected_assets': attack.affected_assets
    })

@app.route('/api/attacks', methods=['GET'])
def get_attacks():
    attacks = AttackEvent.query.order_by(AttackEvent.started_at.desc()).all()
    return jsonify([{
        'id': a.id,
        'attack_type': a.attack_type,
        'target_asset_id': a.target_asset_id,
        'attacker_skill': a.attacker_skill,
        'success_probability': a.success_probability,
        'status': a.status,
        'stage': a.stage,
        'was_successful': a.was_successful,
        'started_at': a.started_at.isoformat() if a.started_at else None,
        'completed_at': a.completed_at.isoformat() if a.completed_at else None
    } for a in attacks])

@app.route('/api/incidents', methods=['GET'])
def get_incidents():
    incidents = Incident.query.order_by(Incident.detected_at.desc()).all()
    return jsonify([{
        'id': i.id,
        'attack_event_id': i.attack_event_id,
        'asset_id': i.asset_id,
        'detected_at': i.detected_at.isoformat() if i.detected_at else None,
        'response_time': i.response_time,
        'recovery_time': i.recovery_time,
        'status': i.status,
        'business_interruption_cost': i.business_interruption_cost,
        'recovery_cost': i.recovery_cost,
        'regulatory_fine': i.regulatory_fine,
        'reputation_damage': i.reputation_damage,
        'total_cost': i.total_cost
    } for i in incidents])

@app.route('/api/incidents/<int:incident_id>/respond', methods=['POST'])
def respond_to_incident(incident_id):
    incident = Incident.query.get(incident_id)
    if not incident:
        return jsonify({'error': 'Incident not found'}), 404
    
    data = request.json
    action_type = data.get('action_type', 'contain')
    
    asset = BankInfrastructure.query.get(incident.asset_id)
    budget = SecurityBudget.query.first()
    
    # Calculate response effectiveness based on budget allocation
    response_budget = budget.response if budget else 0.2
    effectiveness = min(0.9, response_budget * 2)  # Higher response budget = better effectiveness
    
    response = IncidentResponse(
        incident_id=incident.id,
        action_type=action_type,
        effectiveness=effectiveness
    )
    db.session.add(response)
    
    # Update incident status and calculate costs
    if action_type == 'contain':
        incident.status = 'contained'
        incident.response_time = random.randint(15, 60)  # minutes
    elif action_type == 'recover_backup':
        incident.status = 'recovered'
        incident.response_time = random.randint(30, 90)
        incident.recovery_time = random.randint(60, 240)
    elif action_type == 'rebuild':
        incident.status = 'recovered'
        incident.response_time = random.randint(60, 120)
        incident.recovery_time = random.randint(180, 480)
    
    # Calculate costs
    costs = SimulationEngine.calculate_incident_cost(incident, asset)
    incident.business_interruption_cost = costs['business_interruption_cost']
    incident.recovery_cost = costs['recovery_cost']
    incident.regulatory_fine = costs['regulatory_fine']
    incident.reputation_damage = costs['reputation_damage']
    incident.total_cost = costs['total_cost']
    
    db.session.commit()
    
    return jsonify({
        'id': response.id,
        'incident_id': incident.id,
        'action_type': action_type,
        'effectiveness': effectiveness,
        'incident_status': incident.status,
        'total_cost': incident.total_cost
    })

@app.route('/api/dashboard', methods=['GET'])
def get_dashboard():
    budget = SecurityBudget.query.first()
    if not budget:
        budget = SecurityBudget()
        db.session.add(budget)
        db.session.commit()
    
    assets = BankInfrastructure.query.all()
    attacks = AttackEvent.query.filter(AttackEvent.status.in_(['pending', 'in_progress'])).all()
    incidents = Incident.query.filter(Incident.status == 'active').all()
    all_incidents = Incident.query.all()
    
    # Calculate security posture
    security_posture = SimulationEngine.calculate_security_posture(budget, assets, all_incidents[-10:])
    
    # Calculate losses
    total_losses_incurred = sum(i.total_cost for i in all_incidents if i.status in ['recovered', 'resolved'])
    
    # Estimate avoided losses (failed attacks)
    failed_attacks = AttackEvent.query.filter(AttackEvent.was_successful == False).all()
    total_losses_avoided = 0
    for attack in failed_attacks:
        asset = BankAsset.query.get(attack.target_asset_id)
        if asset:
            # Estimate potential loss
            potential_loss = asset.financial_value * (asset.criticality / 100) * 0.2
            total_losses_avoided += potential_loss
    
    # Determine risk level
    if security_posture >= 70 and len(attacks) < 2:
        risk_level = 'Low'
    elif security_posture >= 50 and len(attacks) < 5:
        risk_level = 'Medium'
    else:
        risk_level = 'High'
    
    return jsonify({
        'security_posture_score': security_posture,
        'active_threats': len(attacks),
        'active_incidents': len(incidents),
        'risk_level': risk_level,
        'total_losses_avoided': total_losses_avoided,
        'total_losses_incurred': total_losses_incurred,
        'defense_strength': SimulationEngine.calculate_defense_strength(budget)
    })

@app.route('/api/risk-analysis', methods=['GET'])
def get_risk_analysis():
    incidents = Incident.query.all()
    attacks = AttackEvent.query.all()
    budget = SecurityBudget.query.first()
    if not budget:
        budget = SecurityBudget()
    
    total_incident_cost = sum(i.total_cost for i in incidents)
    total_security_investment = budget.total_budget
    
    # Calculate losses avoided from failed attacks
    failed_attacks = AttackEvent.query.filter(AttackEvent.was_successful == False).all()
    total_losses_avoided = 0
    for attack in failed_attacks:
        asset = BankAsset.query.get(attack.target_asset_id)
        if asset:
            potential_loss = asset.financial_value * (asset.criticality / 100) * 0.2
            total_losses_avoided += potential_loss
    
    # ROI = (Losses Avoided - Security Investment) / Security Investment * 100
    roi = ((total_losses_avoided - total_security_investment) / total_security_investment * 100) if total_security_investment > 0 else 0
    
    return jsonify({
        'total_incidents': len(incidents),
        'total_attacks': len(attacks),
        'successful_attacks': len([a for a in attacks if a.was_successful]),
        'failed_attacks': len([a for a in attacks if a.was_successful == False]),
        'total_incident_cost': total_incident_cost,
        'total_security_investment': total_security_investment,
        'total_losses_avoided': total_losses_avoided,
        'roi': roi,
        'incidents': [{
            'id': i.id,
            'asset_id': i.asset_id,
            'total_cost': i.total_cost,
            'business_interruption_cost': i.business_interruption_cost,
            'recovery_cost': i.recovery_cost,
            'regulatory_fine': i.regulatory_fine,
            'reputation_damage': i.reputation_damage,
            'status': i.status
        } for i in incidents]
    })

# ==================== MULTIPLAYER & GAME SESSION ENDPOINTS ====================

def generate_session_code():
    """Generate unique 6-character session code"""
    chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
    while True:
        code = ''.join(random.choice(chars) for _ in range(6))
        if not GameSession.query.filter_by(session_code=code).first():
            return code

@app.route('/api/game/create', methods=['POST'])
def create_game_session():
    data = request.json
    session_code = generate_session_code()
    
    game = GameSession(
        session_code=session_code,
        max_rounds=data.get('max_rounds', 8),
        scenario_id=data.get('scenario_id'),
        difficulty=data.get('difficulty', 'Medium')
    )
    db.session.add(game)
    db.session.commit()
    
    return jsonify({
        'session_id': game.id,
        'session_code': session_code,
        'status': game.status
    }), 201

@app.route('/api/game/<session_code>', methods=['GET'])
def get_game_session(session_code):
    game = GameSession.query.filter_by(session_code=session_code).first()
    if not game:
        return jsonify({'error': 'Game session not found'}), 404
    
    players = Player.query.filter_by(game_session_id=game.id).all()
    
    return jsonify({
        'id': game.id,
        'session_code': game.session_code,
        'status': game.status,
        'current_round': game.current_round,
        'max_rounds': game.max_rounds,
        'difficulty': game.difficulty,
        'players': [{
            'id': p.id,
            'name': p.player_name,
            'role': p.role,
            'score': p.score,
            'is_ready': p.is_ready
        } for p in players]
    })

@app.route('/api/game/<session_code>/join', methods=['POST'])
def join_game(session_code):
    data = request.json
    game = GameSession.query.filter_by(session_code=session_code).first()
    if not game:
        return jsonify({'error': 'Game session not found'}), 404
    
    if game.status != 'waiting':
        return jsonify({'error': 'Game already started'}), 400
    
    # Check if role is available
    existing_players = Player.query.filter_by(game_session_id=game.id).all()
    roles_taken = [p.role for p in existing_players]
    
    if data['role'] in roles_taken:
        return jsonify({'error': 'Role already taken'}), 400
    
    if len(existing_players) >= 5:
        return jsonify({'error': 'Game is full (max 5 players)'}), 400
    
    player = Player(
        game_session_id=game.id,
        player_name=data['player_name'],
        role=data['role'],
        socket_id=data.get('socket_id')
    )
    db.session.add(player)
    db.session.commit()
    
    # Notify other players via WebSocket
    socketio.emit('player_joined', {
        'player': {
            'id': player.id,
            'name': player.player_name,
            'role': player.role
        }
    }, room=session_code)
    
    return jsonify({
        'player_id': player.id,
        'game_session_id': game.id
    }), 201

@app.route('/api/game/<session_code>/start', methods=['POST'])
def start_game(session_code):
    game = GameSession.query.filter_by(session_code=session_code).first()
    if not game:
        return jsonify({'error': 'Game session not found'}), 404
    
    players = Player.query.filter_by(game_session_id=game.id).all()
    if len(players) < 2:
        return jsonify({'error': 'Need at least 2 players'}), 400
    
    if not all(p.is_ready for p in players):
        return jsonify({'error': 'Not all players are ready'}), 400
    
    game.status = 'active'
    game.started_at = datetime.utcnow()
    
    # Create first round
    round_obj = GameRound(
        game_session_id=game.id,
        round_number=1,
        status='active'
    )
    db.session.add(round_obj)
    db.session.commit()
    
    # Notify via WebSocket
    socketio.emit('game_started', {
        'round': 1,
        'max_rounds': game.max_rounds
    }, room=session_code)
    
    return jsonify({
        'status': 'active',
        'current_round': 1
    })

@app.route('/api/game/<session_code>/round/next', methods=['POST'])
def next_round(session_code):
    game = GameSession.query.filter_by(session_code=session_code).first()
    if not game:
        return jsonify({'error': 'Game session not found'}), 404
    
    if game.current_round >= game.max_rounds:
        game.status = 'completed'
        game.completed_at = datetime.utcnow()
        db.session.commit()
        socketio.emit('game_completed', {}, room=session_code)
        return jsonify({'status': 'completed'})
    
    # Complete current round
    current_round_obj = GameRound.query.filter_by(
        game_session_id=game.id,
        round_number=game.current_round
    ).first()
    if current_round_obj:
        current_round_obj.status = 'completed'
        current_round_obj.completed_at = datetime.utcnow()
    
    # Start next round
    game.current_round += 1
    new_round = GameRound(
        game_session_id=game.id,
        round_number=game.current_round,
        status='active'
    )
    db.session.add(new_round)
    db.session.commit()
    
    socketio.emit('round_started', {
        'round': game.current_round,
        'max_rounds': game.max_rounds
    }, room=session_code)
    
    return jsonify({
        'current_round': game.current_round,
        'status': 'active'
    })

# ==================== SCORING SYSTEM ====================

class ScoringEngine:
    @staticmethod
    def calculate_ciso_score(game_session_id, round_number):
        """CISO: Minimize attacks, response time, financial impact"""
        incidents = Incident.query.join(AttackEvent).filter(
            AttackEvent.started_at >= datetime.utcnow() - timedelta(days=1)
        ).all()
        
        total_cost = sum(i.total_cost for i in incidents)
        avg_response_time = sum(i.response_time or 0 for i in incidents) / len(incidents) if incidents else 0
        successful_attacks = len([i for i in incidents if i.status in ['recovered', 'resolved']])
        
        # Lower is better, so invert
        cost_score = max(0, 1000 - (total_cost / 10000))
        response_score = max(0, 100 - (avg_response_time / 10))
        attack_score = max(0, 100 - (successful_attacks * 10))
        
        return (cost_score + response_score + attack_score) / 3
    
    @staticmethod
    def calculate_redteam_score(game_session_id, round_number):
        """Red Team: Maximize successful breaches and ransom payments"""
        attacks = AttackEvent.query.filter(
            AttackEvent.started_at >= datetime.utcnow() - timedelta(days=1)
        ).all()
        
        successful = len([a for a in attacks if a.was_successful])
        total_attacks = len(attacks)
        success_rate = (successful / total_attacks * 100) if total_attacks > 0 else 0
        
        # Calculate ransom collected
        incidents = Incident.query.join(AttackEvent).filter(
            AttackEvent.attack_type == 'Ransomware'
        ).all()
        ransom_collected = sum(i.total_cost * 0.1 for i in incidents)  # Assume 10% paid as ransom
        
        return (success_rate * 0.7) + (min(ransom_collected / 100000, 100) * 0.3)
    
    @staticmethod
    def calculate_regulator_score(game_session_id, round_number):
        """Regulator: Maintain financial system stability"""
        violations = ComplianceViolation.query.filter_by(
            game_session_id=game_session_id,
            resolved=False
        ).all()
        
        incidents = Incident.query.join(AttackEvent).all()
        total_impact = sum(i.total_cost for i in incidents)
        
        # Lower violations and impact = better
        violation_penalty = len(violations) * 10
        impact_penalty = min(total_impact / 100000, 50)
        
        return max(0, 100 - violation_penalty - impact_penalty)
    
    @staticmethod
    def calculate_insurance_score(game_session_id, round_number):
        """Insurance Provider: Manage claims and profitability"""
        policies = InsurancePolicy.query.filter_by(game_session_id=game_session_id, active=True).all()
        total_premium = sum(p.premium for p in policies)
        
        incidents = Incident.query.join(AttackEvent).all()
        total_claims = sum(i.total_cost for i in incidents)
        
        # Profitability = premiums - claims
        profit = total_premium - total_claims
        profit_score = min(profit / 10000, 100) if profit > 0 else 0
        
        return profit_score
    
    @staticmethod
    def calculate_critical_infrastructure_score(game_session_id, round_number):
        """Critical Infrastructure: Protect national payment systems"""
        # Focus on payment-related assets
        payment_assets = BankInfrastructure.query.filter(
            BankInfrastructure.asset_name.in_(['Payment Gateway', 'Core Banking System', 'ATM Network'])
        ).all()
        
        incidents = Incident.query.filter(
            Incident.asset_id.in_([a.id for a in payment_assets])
        ).all()
        
        # Lower incidents = better
        incident_penalty = len(incidents) * 15
        return max(0, 100 - incident_penalty)

@app.route('/api/game/<session_code>/score', methods=['GET'])
def get_scores(session_code):
    game = GameSession.query.filter_by(session_code=session_code).first()
    if not game:
        return jsonify({'error': 'Game session not found'}), 404
    
    players = Player.query.filter_by(game_session_id=game.id).all()
    scores = []
    
    for player in players:
        if player.role == 'CISO':
            score = ScoringEngine.calculate_ciso_score(game.id, game.current_round)
        elif player.role == 'RedTeam':
            score = ScoringEngine.calculate_redteam_score(game.id, game.current_round)
        elif player.role == 'Regulator':
            score = ScoringEngine.calculate_regulator_score(game.id, game.current_round)
        elif player.role == 'InsuranceProvider':
            score = ScoringEngine.calculate_insurance_score(game.id, game.current_round)
        elif player.role == 'CriticalInfrastructure':
            score = ScoringEngine.calculate_critical_infrastructure_score(game.id, game.current_round)
        else:
            score = 0
        
        player.score = score
        scores.append({
            'player_id': player.id,
            'player_name': player.player_name,
            'role': player.role,
            'score': score
        })
    
    db.session.commit()
    return jsonify({'scores': scores})

# ==================== ROLE-SPECIFIC ENDPOINTS ====================

@app.route('/api/regulator/violations', methods=['GET'])
def get_violations():
    game_session_id = request.args.get('game_session_id', type=int)
    violations = ComplianceViolation.query.filter_by(
        game_session_id=game_session_id,
        resolved=False
    ).all()
    
    return jsonify([{
        'id': v.id,
        'violation_type': v.violation_type,
        'severity': v.severity,
        'fine_amount': v.fine_amount,
        'detected_at': v.detected_at.isoformat()
    } for v in violations])

@app.route('/api/regulator/violations', methods=['POST'])
def create_violation():
    data = request.json
    violation = ComplianceViolation(
        game_session_id=data['game_session_id'],
        violation_type=data['violation_type'],
        severity=data.get('severity', 'Medium'),
        fine_amount=data.get('fine_amount', 0)
    )
    db.session.add(violation)
    db.session.commit()
    
    # Notify via WebSocket
    game = GameSession.query.get(data['game_session_id'])
    if game:
        socketio.emit('violation_issued', {
            'violation': {
                'id': violation.id,
                'type': violation.violation_type,
                'fine': violation.fine_amount
            }
        }, room=game.session_code)
    
    return jsonify({'id': violation.id}), 201

@app.route('/api/insurance/policies', methods=['GET'])
def get_policies():
    game_session_id = request.args.get('game_session_id', type=int)
    policies = InsurancePolicy.query.filter_by(game_session_id=game_session_id).all()
    
    return jsonify([{
        'id': p.id,
        'policy_type': p.policy_type,
        'coverage_amount': p.coverage_amount,
        'premium': p.premium,
        'deductible': p.deductible,
        'active': p.active
    } for p in policies])

@app.route('/api/insurance/policies', methods=['POST'])
def create_policy():
    data = request.json
    policy = InsurancePolicy(
        game_session_id=data['game_session_id'],
        policy_type=data['policy_type'],
        coverage_amount=data['coverage_amount'],
        premium=data['premium'],
        deductible=data.get('deductible', 0)
    )
    db.session.add(policy)
    db.session.commit()
    return jsonify({'id': policy.id}), 201

@app.route('/api/scenarios', methods=['GET'])
def get_scenarios():
    scenarios = Scenario.query.all()
    return jsonify([{
        'id': s.id,
        'name': s.name,
        'description': s.description,
        'difficulty': s.difficulty,
        'initial_budget': s.initial_budget,
        'attack_frequency': s.attack_frequency
    } for s in scenarios])

@app.route('/api/scenarios', methods=['POST'])
def create_scenario():
    data = request.json
    scenario = Scenario(
        name=data['name'],
        description=data.get('description'),
        difficulty=data.get('difficulty', 'Medium'),
        initial_budget=data.get('initial_budget', 1000000),
        attack_frequency=data.get('attack_frequency', 0.3),
        special_conditions=json.dumps(data.get('special_conditions', {}))
    )
    db.session.add(scenario)
    db.session.commit()
    return jsonify({'id': scenario.id}), 201

# ==================== WEBSOCKET HANDLERS ====================

@socketio.on('connect')
def handle_connect():
    emit('connected', {'message': 'Connected to game server'})

@socketio.on('join_game')
def handle_join_game(data):
    session_code = data['session_code']
    join_room(session_code)
    emit('joined_game', {'session_code': session_code})
    
    # Update player socket_id
    player_id = data.get('player_id')
    if player_id:
        player = Player.query.get(player_id)
        if player:
            player.socket_id = request.sid
            db.session.commit()

@socketio.on('leave_game')
def handle_leave_game(data):
    session_code = data['session_code']
    leave_room(session_code)
    emit('left_game', {'session_code': session_code})

@socketio.on('player_ready')
def handle_player_ready(data):
    player_id = data['player_id']
    player = Player.query.get(player_id)
    if player:
        player.is_ready = True
        db.session.commit()
        
        game = GameSession.query.get(player.game_session_id)
        socketio.emit('player_ready_status', {
            'player_id': player_id,
            'is_ready': True
        }, room=game.session_code)

@socketio.on('attack_launched')
def handle_attack_launched(data):
    session_code = data['session_code']
    socketio.emit('new_attack', {
        'attack': data['attack']
    }, room=session_code)

@socketio.on('incident_created')
def handle_incident_created(data):
    session_code = data['session_code']
    socketio.emit('new_incident', {
        'incident': data['incident']
    }, room=session_code)

# Initialize database function
def init_db():
    db.create_all()
    
    # Initialize default assets if none exist
    if BankAsset.query.count() == 0:
        default_assets = [
            BankAsset(asset_name='Core Banking System', asset_type='Core System', criticality=95, exposure=30, security_level=75, data_sensitivity=90, value_if_breached=50000000),
            BankAsset(asset_name='Online Banking Portal', asset_type='Customer Portal', criticality=85, exposure=80, security_level=70, data_sensitivity=85, value_if_breached=20000000),
            BankAsset(asset_name='Payment Gateway', asset_type='Payment System', criticality=90, exposure=70, security_level=80, data_sensitivity=80, value_if_breached=30000000),
            BankAsset(asset_name='ATM Network', asset_type='Infrastructure', criticality=75, exposure=60, security_level=65, data_sensitivity=60, value_if_breached=10000000),
            BankAsset(asset_name='Customer Database', asset_type='Database', criticality=100, exposure=40, security_level=85, data_sensitivity=100, value_if_breached=100000000),
            BankAsset(asset_name='Internal Network', asset_type='Network', criticality=70, exposure=50, security_level=60, data_sensitivity=50, value_if_breached=5000000)
        ]
        for asset in default_assets:
            db.session.add(asset)
        
        # Initialize default scenarios if none exist
        if Scenario.query.count() == 0:
            default_scenarios = [
                Scenario(
                    name='Ransomware Crisis',
                    description='A sophisticated ransomware group targets the bank. Multiple systems are at risk.',
                    difficulty='Hard',
                    initial_budget=1500000,
                    attack_frequency=0.5,
                    special_conditions=json.dumps({'attack_types': ['Ransomware'], 'multiplier': 1.5})
                ),
                Scenario(
                    name='Supply Chain Compromise',
                    description='A vendor breach has compromised multiple bank systems through supply chain attack.',
                    difficulty='Medium',
                    initial_budget=1000000,
                    attack_frequency=0.4,
                    special_conditions=json.dumps({'attack_types': ['SupplyChain'], 'lateral_movement': True})
                ),
                Scenario(
                    name='Insider Threat',
                    description='An insider threat has been detected. High-risk scenario with trusted access.',
                    difficulty='Hard',
                    initial_budget=1200000,
                    attack_frequency=0.3,
                    special_conditions=json.dumps({'attack_types': ['InsiderThreat'], 'detection_difficulty': 0.8})
                ),
                Scenario(
                    name='DDoS Campaign',
                    description='Coordinated DDoS attacks targeting customer-facing systems.',
                    difficulty='Easy',
                    initial_budget=800000,
                    attack_frequency=0.6,
                    special_conditions=json.dumps({'attack_types': ['DDoS'], 'duration_multiplier': 2})
                ),
                Scenario(
                    name='Data Breach Investigation',
                    description='Suspected data breach. Investigate and respond while maintaining operations.',
                    difficulty='Medium',
                    initial_budget=1000000,
                    attack_frequency=0.35,
                    special_conditions=json.dumps({'attack_types': ['DataBreach'], 'regulatory_scrutiny': True})
                ),
                Scenario(
                    name='Critical Infrastructure Attack',
                    description='Physical and cyber hybrid attack on critical banking infrastructure.',
                    difficulty='Hard',
                    initial_budget=2000000,
                    attack_frequency=0.25,
                    special_conditions=json.dumps({'attack_types': ['InfrastructureSabotage'], 'physical_access': True})
                )
            ]
            for scenario in default_scenarios:
                db.session.add(scenario)
        
        db.session.commit()

if __name__ == '__main__':
    with app.app_context():
        init_db()
    
    # Use threading mode for Windows compatibility (no eventlet needed)
    socketio.run(app, debug=True, port=5000, host='127.0.0.1', allow_unsafe_werkzeug=True)
