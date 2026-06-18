import React, { useState } from 'react';
import { Activity, ShieldAlert, Cpu, AlertTriangle, Send } from 'lucide-react';
import './NLPTriage.css';

export default function NLPTriagePage() {
  const [textInput, setTextInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  const handleAnalyze = async () => {
    if (!textInput.trim()) return;
    
    setLoading(true);
    setError('');
    setResult(null);

    try {
      const response = await fetch('/api/unified-incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: textInput,
          image_b64: '',
          location_verified: true,
          historical_score: 50,
          api_score: 50
        })
      });

      const data = await response.json();
      if (data.success) {
        setResult(data);
      } else {
        setError(data.error || 'Failed to analyze text.');
      }
    } catch (err) {
      setError('Network error occurred.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="nlp-container">
      <div className="nlp-header">
        <h1>NLP Incident Triage</h1>
        <p>Advanced Semantic Threat Detection & Dispatch Engine</p>
      </div>

      <div className="nlp-grid">
        <div className="nlp-card">
          <div className="nlp-input-area">
            <h3 style={{ margin: 0, fontSize: '1.2rem', color: '#fff' }}>Input Situation Report</h3>
            <textarea 
              className="nlp-textarea"
              placeholder="Enter field reports, distress signals, or civilian observations here for real-time natural language processing..."
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <button 
              className="nlp-button" 
              onClick={handleAnalyze}
              disabled={loading || !textInput.trim()}
            >
              {loading ? <span className="nlp-loader" /> : <><Cpu size={20}/> Initialize Inference</>}
            </button>
            {error && <div style={{ color: '#ef4444', marginTop: '1rem' }}>{error}</div>}
          </div>
        </div>

        <div className="nlp-card">
          <h3 style={{ margin: '0 0 1.5rem 0', fontSize: '1.2rem', color: '#fff' }}>Telemetry Output</h3>
          
          {result ? (
            <div className="nlp-results-grid">
              <div className="nlp-metric">
                <div className="nlp-metric-header">
                  <span>Incident ID</span>
                  <Activity size={16} />
                </div>
                <div className="nlp-metric-value">{result.incident_id}</div>
              </div>

              <div className="nlp-metric">
                <div className="nlp-metric-header">
                  <span>Detected Hazard</span>
                  <AlertTriangle size={16} />
                </div>
                <div className="nlp-metric-value">{result.disaster_type}</div>
              </div>

              <div className="nlp-metric">
                <div className="nlp-metric-header">
                  <span>Risk Score Matrix</span>
                  <Cpu size={16} />
                </div>
                <div className="nlp-metric-value">{result.risk_score}%</div>
                <div style={{ fontSize: '0.85rem', color: '#9fb3d0', marginTop: '0.5rem' }}>
                  Z-Score: {result.z_score > 0 ? '+' : ''}{result.z_score} | ML Confidence: {result.confidence_score}%
                </div>
              </div>

              <div className="nlp-metric" style={{ borderColor: `var(--color-${result.alert_level.toLowerCase()})`, background: 'rgba(255,255,255,0.02)' }}>
                <div className="nlp-metric-header">
                  <span>Protocol Alert Level</span>
                  <ShieldAlert size={16} />
                </div>
                <div className={`nlp-metric-value nlp-alert-${result.alert_level}`}>
                  {result.alert_level}
                </div>
              </div>
            </div>
          ) : (
            <div style={{ color: '#64748b', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '250px', border: '1px dashed rgba(255,255,255,0.1)', borderRadius: '12px' }}>
              Awaiting payload for inference...
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
