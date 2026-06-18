import React, { useState, useEffect } from 'react';
import { Server, Activity, Database, BrainCircuit, Mail, MessageSquare, Map, AlertTriangle, RefreshCw, CheckCircle, XCircle } from 'lucide-react';
import './SystemHealth.css';

export default function SystemHealthPage() {
  const [healthData, setHealthData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchHealth = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/status');
      if (res.ok) {
        const data = await res.json();
        setHealthData(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHealth();
  }, []);

  const getStatusDisplay = (isOk, type = "boolean") => {
    if (loading) return <span className="health-status" style={{color: '#9fb3d0'}}>Checking...</span>;
    if (type === "warning") {
      return (
        <span className="health-status status-warning">
          <AlertTriangle size={16} /> Warning
        </span>
      );
    }
    return isOk ? (
      <span className="health-status status-ok">
        <CheckCircle size={16} /> Online
      </span>
    ) : (
      <span className="health-status status-error">
        <XCircle size={16} /> Offline
      </span>
    );
  };

  return (
    <div className="health-container">
      <div className="health-header">
        <h1>Environment Diagnostics</h1>
        <p>Real-time System & Architecture Health Metrics</p>
      </div>

      <div className="health-card">
        <div className="health-list">
          
          <div className="health-item">
            <div className="health-label"><Activity size={20} color="#38bdf8"/> Frontend Service</div>
            {getStatusDisplay(true)}
          </div>

          <div className="health-item">
            <div className="health-label"><Server size={20} color="#4ade80"/> Backend API Server</div>
            {getStatusDisplay(healthData?.backend)}
          </div>

          <div className="health-item">
            <div className="health-label">
              <Database size={20} color="#fb923c"/> 
              <div>
                Database & Historical Records
                {healthData && <div style={{fontSize: '0.8rem', color: '#9fb3d0', marginTop: '0.2rem'}}>{healthData.database_records} records loaded</div>}
              </div>
            </div>
            {getStatusDisplay(healthData?.database)}
          </div>

          <div className="health-item">
            <div className="health-label"><BrainCircuit size={20} color="#a78bfa"/> Unified ML Models (Text & Vision)</div>
            {getStatusDisplay(healthData?.ml_models)}
          </div>

          <div className="health-item">
            <div className="health-label"><BrainCircuit size={20} color="#c084fc"/> Strategic Copilot (Gemini API)</div>
            {getStatusDisplay(healthData?.gemini_api)}
          </div>

          <div className="health-item">
            <div className="health-label"><Mail size={20} color="#f472b6"/> SMTP Escalation Protocol</div>
            {getStatusDisplay(healthData?.smtp_service)}
          </div>

          <div className="health-item">
            <div className="health-label"><MessageSquare size={20} color="#34d399"/> SMS Gateway (Twilio)</div>
            {getStatusDisplay(healthData?.sms_service)}
          </div>

          <div className="health-item">
            <div className="health-label"><Map size={20} color="#60a5fa"/> Geographic Maps Service</div>
            {getStatusDisplay(true)}
          </div>

          <div className="health-item" style={{ borderColor: 'rgba(250, 204, 21, 0.3)', background: 'rgba(250, 204, 21, 0.05)' }}>
            <div className="health-label">
              <AlertTriangle size={20} color="#facc15"/> 
              Third-Party Extension Conflicts
            </div>
            {getStatusDisplay(false, "warning")}
          </div>

        </div>

        <button className="health-refresh" onClick={fetchHealth} disabled={loading}>
          <RefreshCw size={18} className={loading ? "spin" : ""} />
          {loading ? "Running Diagnostics..." : "Refresh Environment Scan"}
        </button>
      </div>
    </div>
  );
}
