import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Camera, Image as ImageIcon, Crosshair, Activity, AlertCircle, ShieldAlert } from 'lucide-react';
import './VisualAssessment.css';

export default function VisualAssessmentPage() {
  const [cameraOn, setCameraOn] = useState(false);
  const [imagePreview, setImagePreview] = useState(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [result, setResult] = useState(null);
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);
  const streamRef = useRef(null);

  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      streamRef.current = stream;
      setCameraOn(true);
      setImagePreview(null);
    } catch (err) {
      alert("Camera access denied or unavailable.");
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOn(false);
  };

  useEffect(() => {
    return () => stopCamera();
  }, []);

  const handleFileUpload = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    if (cameraOn) stopCamera();

    const reader = new FileReader();
    reader.onload = (event) => {
      setImagePreview(event.target.result);
      analyzeVisual(event.target.result.split(',')[1]); // Base64 without prefix
    };
    reader.readAsDataURL(file);
  };

  const captureFrame = () => {
    if (!cameraOn || !videoRef.current) return;
    const canvas = document.createElement('canvas');
    canvas.width = videoRef.current.videoWidth;
    canvas.height = videoRef.current.videoHeight;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(videoRef.current, 0, 0);
    const b64 = canvas.toDataURL('image/jpeg').split(',')[1];
    analyzeVisual(b64);
  };

  const analyzeVisual = async (b64) => {
    setAnalyzing(true);
    try {
      // Calling our newly built unified-incident logic mapping via the image analysis path
      const response = await fetch('/api/unified-incident', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: '',
          image_b64: b64,
          location_verified: true,
          historical_score: 50,
          api_score: 50
        })
      });

      const data = await response.json();
      if (data.success) {
        setResult(data);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="visual-container">
      <div className="visual-header">
        <h1>Visual Damage Assessment</h1>
        <p>Geospatial & Vision AI Intelligence System</p>
      </div>

      <div className="visual-grid">
        <div className="visual-hud">
          <div className="visual-video-feed">
            {!cameraOn && !imagePreview && (
              <div style={{ color: '#64748b', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                <Camera size={48} style={{ opacity: 0.5, marginBottom: '1rem' }} />
                <span>Initialize optical feed to begin inference</span>
              </div>
            )}
            
            <video 
              ref={videoRef} 
              autoPlay 
              playsInline 
              muted 
              style={{ display: cameraOn ? 'block' : 'none' }}
            />
            
            {imagePreview && (
              <img src={imagePreview} alt="Target" />
            )}

            {/* Simulated HUD target overlay if analyzing or result present */}
            {(analyzing || result) && (
              <div className="visual-overlay-target" style={{ top: '20%', left: '20%', width: '60%', height: '60%' }} />
            )}
          </div>

          <div className="visual-controls">
            <button className={`visual-btn ${cameraOn ? 'active' : ''}`} onClick={cameraOn ? stopCamera : startCamera}>
              <Camera size={20} />
              {cameraOn ? 'Disable Camera' : 'Enable Camera'}
            </button>
            <button className="visual-btn" onClick={() => fileInputRef.current?.click()}>
              <ImageIcon size={20} />
              Upload Image
            </button>
            <input 
              type="file" 
              ref={fileInputRef} 
              style={{ display: 'none' }} 
              accept="image/*"
              onChange={handleFileUpload}
            />
            {cameraOn && (
              <button className="visual-btn" style={{ background: '#38bdf8', color: '#0f172a', fontWeight: 'bold' }} onClick={captureFrame}>
                <Crosshair size={20} />
                Extract Frame
              </button>
            )}
          </div>
        </div>

        <div className="visual-sidebar">
          <div className="visual-telemetry-box">
            <h4><Activity size={18} /> Telemetry Status</h4>
            <div style={{ color: analyzing ? '#facc15' : '#4ade80', fontWeight: '600' }}>
              {analyzing ? 'PROCESSING FRAME...' : 'STANDBY'}
            </div>
          </div>

          {result && (
            <>
              <div className="visual-telemetry-box">
                <h4><AlertCircle size={18} /> Threat Classification</h4>
                <div style={{ fontSize: '1.2rem', color: '#fff', fontWeight: 'bold' }}>
                  {result.disaster_type}
                </div>
              </div>

              <div className="visual-telemetry-box" style={{ borderColor: `var(--color-${result.alert_level.toLowerCase()})` }}>
                <h4><ShieldAlert size={18} /> Escalatation Protocol</h4>
                <div style={{ fontSize: '1.5rem', fontWeight: 'bold', color: `var(--color-${result.alert_level.toLowerCase()})` }}>
                  {result.alert_level} ALERT
                </div>
                <div style={{ marginTop: '0.5rem', fontSize: '0.9rem', color: '#9fb3d0' }}>
                  Z-Score: {result.z_score > 0 ? '+' : ''}{result.z_score} <br />
                  Vision Confidence: {result.confidence_score}%<br />
                  Overall Risk Score: {result.risk_score}%
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
