import React, { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Marker, Popup, Polyline, Circle, Tooltip, useMap, useMapEvents } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import L from 'leaflet';
import './LiveMap.css';
import { getFloodZone, EXIT_TYPE_COLORS, EXIT_TYPE_ICONS } from './floodIntelligence';
import { MapPin } from 'lucide-react';

// Fix Leaflet Marker Icon bug in React builds
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';

delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

// Custom colored icons for basic rendering
const createCustomIcon = (color) => {
  return new L.Icon({
    iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-2x-${color}.png`,
    shadowUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.7.1/images/marker-shadow.png',
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    shadowSize: [41, 41]
  });
};

const icons = {
  red: createCustomIcon('red'),         // Danger
  gold: createCustomIcon('gold'),       // Yellow / Warning
  green: createCustomIcon('green'),     // Safe
  blue: createCustomIcon('blue'),       // Aid Received
  black: createCustomIcon('black'),     // Pending
  grey: createCustomIcon('grey')        // Historical
};

function MapClickHandler({ setLocation }) {
  useMapEvents({
    click(e) {
      setLocation(`${e.latlng.lat.toFixed(4)}, ${e.latlng.lng.toFixed(4)}`);
    }
  });
  return null;
}

// Leaflet map controller to fly to new geocoded coordinates
function MapRecenter({ coords }) {
  const map = useMap();
  useEffect(() => {
    if (coords) {
      map.flyTo(coords, 6, { duration: 1.5 });
    }
  }, [coords, map]);
  return null;
}

const SAFE_ZONES = [
  { id: 'sz_1', name: "IBA Sukkur Safe Campus", type: "shelter", coords: [27.7268, 68.8143], desc: "Elevated campus ground serving as major relief camp." },
  { id: 'sz_2', name: "Saidu Medical College", type: "hospital", coords: [35.7441, 72.3551], desc: "Emergency field hospital & safe zone in Swat." },
  { id: 'sz_3', name: "Quetta Cantonment Park", type: "camp", coords: [30.1983, 67.0177], desc: "Military-secured earthquake relief camp." },
  { id: 'sz_4', name: "Jinnah Stadium Relief Hub", type: "shelter", coords: [33.6844, 73.0479], desc: "Central relief distribution & safe shelter." }
];

const HISTORICAL_INCIDENTS = [
  { id: 'hist_1', text: "2022 Pakistan Floods - Severe flooding submerged 1/3 of the country.", location: "Sindh", severity: "Critical", label: "Historical Flood", coords: [26.0467, 68.9481], date: "August 25, 2022" },
  { id: 'hist_2', text: "2022 Pakistan Floods - Flash floods destroyed infrastructure.", location: "Balochistan", severity: "Critical", label: "Historical Flood", coords: [27.8006, 66.6173], date: "August 26, 2022" },
  { id: 'hist_3', text: "2005 Kashmir Earthquake - 7.6 magnitude earthquake caused massive devastation.", location: "Muzaffarabad", severity: "High", label: "Historical Earthquake", coords: [34.3700, 73.4711], date: "October 8, 2005" },
  { id: 'hist_4', text: "2010 Pakistan Floods - Indus river basin massive overflow.", location: "Sukkur", severity: "High", label: "Historical Flood", coords: [27.7244, 68.8228], date: "July 22, 2010" },
  { id: 'hist_5', text: "2010 Swat Valley Floods - Flash floods destroyed bridges and wiped out riverside infrastructure.", location: "Mingora, Swat", severity: "Critical", label: "Historical Flood", coords: [35.2827, 72.3609], date: "July 28, 2010" },
  { id: 'hist_6', text: "2022 Swat Valley Floods - Heavy monsoon rains caused the Swat River to overflow, washing away hotels.", location: "Kalam, Swat", severity: "Critical", label: "Historical Flood", coords: [35.4884, 72.5870], date: "August 26, 2022" }
];

export default function LiveMapPage() {
  const [incidents, setIncidents] = useState([]);
  const [floodOverlays, setFloodOverlays] = useState([]);
  const [reportType, setReportType] = useState('Flood');
  const [reportSeverity, setReportSeverity] = useState('High');
  const [reportDesc, setReportDesc] = useState('');
  const [reportLocationName, setReportLocationName] = useState('');
  const [smtpStatus, setSmtpStatus] = useState('');
  const [mapFilter, setMapFilter] = useState('All');

  // New map state
  const [mapStyle, setMapStyle] = useState('m'); // 'm' roadmap, 's' satellite, 'p' terrain
  const [mapViewMode, setMapViewMode] = useState('severity'); // 'severity' or 'aid'
  const [showHistorical, setShowHistorical] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(true);

  useEffect(() => {
    fetchIncidents();
  }, []);

  const fetchIncidents = async () => {
    try {
      const res = await fetch('http://127.0.0.1:8000/api/incidents-live');
      if (res.ok) {
        const data = await res.json();
        const apiIncidents = data.incidents || [];
        setIncidents(apiIncidents);
        
        // Generate flood overlays for any Flood incidents
        const overlays = [];
        apiIncidents.forEach(inc => {
          const type = inc.disaster_type || inc.disaster || '';
          if (type.includes('Flood')) {
            const locName = inc.location || '';
            const fz = getFloodZone(locName);
            if (fz) overlays.push(fz);
          }
        });
        setFloodOverlays(overlays);
      }
    } catch (e) {
      console.error("Failed to fetch map incidents", e);
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    
    let finalLat = 33.6844;
    let finalLng = 73.0479;

    // Check if reportLocationName is coordinates "Lat, Lng"
    const coordMatch = reportLocationName.trim().match(/^(-?\d+(\.\d+)?)[,\s]+(-?\d+(\.\d+)?)$/);
    if (coordMatch) {
      finalLat = parseFloat(coordMatch[1]);
      finalLng = parseFloat(coordMatch[3]);
    } else if (reportLocationName.trim()) {
      // Use OSM Geocoding
      try {
        const res = await fetch(`https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(reportLocationName + ', Pakistan')}`);
        const data = await res.json();
        if (data && data.length > 0) {
          finalLat = parseFloat(data[0].lat);
          finalLng = parseFloat(data[0].lon);
        } else {
          alert(`Could not find location "${reportLocationName}". Defaulting to Islamabad coordinates.`);
        }
      } catch (err) {
        console.error('OSM Geocoding failed:', err);
        alert('Geocoding service failed. Using default coordinates.');
      }
    }

    try {
      const res = await fetch('http://127.0.0.1:8000/api/civilian-report', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          latitude: finalLat,
          longitude: finalLng,
          disaster_type: reportType,
          severity: reportSeverity,
          description: reportDesc
        })
      });
      if (res.ok) {
        setReportDesc('');
        setReportLocationName('');
        fetchIncidents();
        alert("Civilian report submitted successfully.");
      }
    } catch (e) {
      console.error("Submit failed", e);
    }
  };

  const handleTestSmtp = async () => {
    setSmtpStatus('Testing...');
    try {
      const res = await fetch('http://127.0.0.1:8000/api/test-smtp', { method: 'POST' });
      if (res.ok) {
        setSmtpStatus('Success! Email Sent.');
      } else {
        setSmtpStatus('Failed to send.');
      }
    } catch (e) {
      setSmtpStatus('Error connecting to backend.');
    }
  };

  const filteredIncidents = incidents.filter(i => {
    if (mapFilter === 'All') return true;
    return i.disaster_type === mapFilter || i.disaster === mapFilter;
  });

  const getMarkerColor = (incident) => {
    if (mapViewMode === 'aid') {
      return (incident.status === 'Aid Received' || incident.aidStatus === 'received') ? '#2563eb' : '#7f1d1d';
    }
    const sev = (incident.severity || 'low').toLowerCase();
    if (sev === 'critical' || sev === 'high') return '#ef4444'; // red
    if (sev === 'medium') return '#f59e0b'; // amber
    return '#10b981'; // green
  };

  return (
    <div className="live-map-page">
      <div className="map-sidebar">
        <h2>Civilian Reporting Portal</h2>
        <p>Report disasters directly to the emergency response center.</p>
        
        <form onSubmit={handleReportSubmit} className="report-form">
          <div className="form-group">
            <label>Disaster Type</label>
            <select value={reportType} onChange={e => setReportType(e.target.value)}>
              <option>Flood</option>
              <option>Earthquake</option>
              <option>Fire</option>
              <option>Medical Emergency</option>
            </select>
          </div>
          <div className="form-group">
            <label>Severity / Status</label>
            <select value={reportSeverity} onChange={e => setReportSeverity(e.target.value)}>
              <option value="Critical">Critical (Danger)</option>
              <option value="Medium">Medium (Warning)</option>
              <option value="Low">Resolved (Safe)</option>
              <option value="Pending">Aid Pending</option>
              <option value="Aid Received">Aid Received</option>
            </select>
          </div>
          <div className="form-group">
            <label>Location (City or Area Name)</label>
            <input type="text" value={reportLocationName} onChange={e => setReportLocationName(e.target.value)} required placeholder="e.g. Sukkur, Karachi, Swat..." />
          </div>
          <div className="form-group">
            <label>Description</label>
            <textarea value={reportDesc} onChange={e => setReportDesc(e.target.value)} required placeholder="Describe the situation..."></textarea>
            <p><strong>Note:</strong> You can also click anywhere on the map to set the exact coordinates.</p>
          </div>
          <button type="submit" className="report-btn">Submit Emergency Report</button>
        </form>

        <div className="filter-group" style={{marginTop: '20px'}}>
          <label><strong>Map View Filter</strong></label>
          <select value={mapFilter} onChange={e => setMapFilter(e.target.value)}>
            <option value="All">All Incidents</option>
            <option value="Flood">Floods Only</option>
            <option value="Earthquake">Earthquakes Only</option>
          </select>
        </div>

        <div className="system-health-diagnostics" style={{marginTop: 'auto'}}>
          <h3>System Diagnostics</h3>
          <button onClick={handleTestSmtp} className="test-btn">Test SMTP Email Alerts</button>
          {smtpStatus && <p className="smtp-status">{smtpStatus}</p>}
        </div>
      </div>

      <div className="map-container-wrapper" style={{ flex: 1, padding: '2rem', display: 'flex', flexDirection: 'column' }}>
        <div className="glass-panel" style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          <div className="section-header" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
              <div className="section-header-icon blue"><MapPin size={16} /></div>
              <h2>
                {mapViewMode === 'severity' ? 'Disaster Severity Signaling Map' : 'LOGISTICAL AID DELIVERY STATUS MAP'}
              </h2>
            </div>

            {/* Controls & Layer toggles */}
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Map Overlay:</span>
              <button 
                className="page-btn"
                onClick={() => setMapViewMode('severity')}
                style={mapViewMode === 'severity' ? { borderColor: 'var(--red-critical)', color: 'var(--red-critical)', backgroundColor: 'rgba(239, 68, 68, 0.1)', padding: '0.35rem 0.65rem', fontSize: '0.72rem', fontWeight: 700 } : { padding: '0.35rem 0.65rem', fontSize: '0.72rem' }}
              >
                Disaster Severity (R/Y/G)
              </button>
              <button 
                className="page-btn"
                onClick={() => setMapViewMode('aid')}
                style={mapViewMode === 'aid' ? { borderColor: 'var(--blue-primary)', color: 'var(--blue-primary)', backgroundColor: 'rgba(59, 130, 246, 0.1)', padding: '0.35rem 0.65rem', fontSize: '0.72rem', fontWeight: 700 } : { padding: '0.35rem 0.65rem', fontSize: '0.72rem' }}
              >
                Aid Logistics (Red/Blue)
              </button>
              <div style={{ width: '1px', height: '16px', backgroundColor: 'var(--border-color)', margin: '0 0.25rem' }}></div>

              <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)', fontWeight: 700 }}>Tile View:</span>
              <button 
                className={`page-btn ${mapStyle === 'm' ? 'active' : ''}`}
                onClick={() => setMapStyle('m')}
                style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
              >
                Roadmap
              </button>
              <button 
                className={`page-btn ${mapStyle === 's' ? 'active' : ''}`}
                onClick={() => setMapStyle('s')}
                style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
              >
                Satellite
              </button>
              <button 
                className={`page-btn ${mapStyle === 'p' ? 'active' : ''}`}
                onClick={() => setMapStyle('p')}
                style={{ padding: '0.25rem 0.5rem', fontSize: '0.72rem' }}
              >
                Terrain
              </button>
            </div>
          </div>

          {/* Map Controls & Legend */}
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '1.25rem', padding: '0.5rem 0.75rem', backgroundColor: 'var(--bg-inner)', borderRadius: '6px', fontSize: '0.72rem', border: '1px solid var(--border-color)', flex: 1 }}>
              {mapViewMode === 'severity' ? (
                <>
                  <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>Severity Key:</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--red-critical)' }}></span> Danger / Critical (Red)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--amber-warning)' }}></span> Medium Disruption (Yellow)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: 'var(--green-success)' }}></span> Normal / Low (Green)</span>
                </>
              ) : (
                <>
                  <span style={{ fontWeight: 700, color: 'var(--text-secondary)' }}>Aid Tracking Key:</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#7f1d1d' }}></span> Pending Aid / No Aid (Dark Red)</span>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}><span style={{ width: '8px', height: '8px', borderRadius: '50%', backgroundColor: '#2563eb' }}></span> Aid Successfully Received (Blue)</span>
                </>
              )}
            </div>
            
            <div style={{ display: 'flex', gap: '0.5rem', marginLeft: '0.75rem' }}>
              <button 
                onClick={() => setShowSafeZones(!showSafeZones)}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: showSafeZones ? 'rgba(16, 185, 129, 0.15)' : 'var(--bg-inner)',
                  border: `1px solid ${showSafeZones ? 'var(--green-success)' : 'var(--border-color)'}`,
                  color: showSafeZones ? 'var(--green-success)' : 'var(--text-secondary)',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s ease'
                }}
              >
                <span>🛡️</span> {showSafeZones ? 'Hide Safe Zones' : 'Show Safe Zones'}
              </button>

              <button 
                onClick={() => setShowHistorical(!showHistorical)}
                style={{
                  padding: '0.5rem 1rem',
                  backgroundColor: showHistorical ? 'rgba(59, 130, 246, 0.15)' : 'var(--bg-inner)',
                  border: `1px solid ${showHistorical ? 'var(--blue-primary)' : 'var(--border-color)'}`,
                  color: showHistorical ? 'var(--blue-primary)' : 'var(--text-secondary)',
                  borderRadius: '6px',
                  fontSize: '0.75rem',
                  fontWeight: 700,
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.5rem',
                  transition: 'all 0.2s ease'
                }}
              >
                <span>📜</span> {showHistorical ? 'Hide Historical Context' : 'Show Historical Context'}
              </button>
            </div>
          </div>

          <div className="map-container-wrap" style={{ flex: 1, borderRadius: '8px', overflow: 'hidden', minHeight: '500px' }}>
            <MapContainer center={[27.5, 68.5]} zoom={6} style={{ height: '100%', width: '100%' }}>
              <MapClickHandler setLocation={setReportLocationName} />
              
              <TileLayer
                attribution='Map imagery &copy; Google Maps'
                url={`https://mt1.google.com/vt/lyrs=${mapStyle}&x={x}&y={y}&z={z}`}
              />

              {/* Render Safe Zones (if toggled) */}
              {showSafeZones && SAFE_ZONES.map(sz => (
                <Marker position={sz.coords} key={sz.id} icon={L.divIcon({
                  className: 'custom-div-icon',
                  html: `<div style='background-color:#10b981;width:24px;height:24px;display:flex;align-items:center;justify-content:center;border-radius:50%;color:white;font-size:14px;border:2px solid white;box-shadow:0 2px 5px rgba(0,0,0,0.3);'>🛡️</div>`,
                  iconSize: [24, 24],
                  iconAnchor: [12, 12]
                })}>
                  <Popup>
                    <div style={{ color: '#000', fontSize: '0.8rem', minWidth: '160px' }}>
                      <h4 style={{ fontWeight: 800, borderBottom: '1px solid #ddd', paddingBottom: '0.2rem', marginBottom: '0.35rem', color: '#10b981' }}>
                        🛡️ {sz.name}
                      </h4>
                      <p style={{ margin: '0.2rem 0' }}><strong>Type:</strong> {sz.type.toUpperCase()}</p>
                      <p style={{ margin: '0.2rem 0' }}><strong>Details:</strong> {sz.desc}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Render Historical Incidents (if toggled) */}
              {showHistorical && HISTORICAL_INCIDENTS.map(inc => (
                <Marker position={inc.coords} key={inc.id}>
                  <Popup>
                    <div style={{ color: '#000', fontSize: '0.8rem', minWidth: '160px' }}>
                      <h4 style={{ fontWeight: 800, borderBottom: '1px solid #ddd', paddingBottom: '0.2rem', marginBottom: '0.35rem', color: '#6b7280' }}>
                        📜 {inc.label}
                      </h4>
                      {inc.date && <p style={{ margin: '0.2rem 0', color: '#dc2626', fontWeight: 'bold' }}><strong>Event Date:</strong> {inc.date}</p>}
                      <p style={{ margin: '0.2rem 0' }}><strong>Location:</strong> {inc.location}</p>
                      <p style={{ margin: '0.2rem 0' }}><strong>Impact:</strong> {inc.text}</p>
                    </div>
                  </Popup>
                </Marker>
              ))}

              {/* Render Active Incidents */}
              {filteredIncidents.map((incident, index) => (
                incident.lat && incident.lng && (
                  <Marker 
                    key={incident.id || index} 
                    position={[incident.lat, incident.lng]} 
                    icon={getMarkerColor(incident) === '#ef4444' ? icons.red : 
                          getMarkerColor(incident) === '#f59e0b' ? icons.gold : 
                          getMarkerColor(incident) === '#2563eb' ? icons.blue : 
                          getMarkerColor(incident) === '#7f1d1d' ? icons.black : icons.green}
                  >
                    <Popup>
                      <strong style={{ display: 'block', fontSize: '1.1em', marginBottom: '4px' }}>{incident.disaster_type || incident.disaster || 'Incident'}</strong>
                      {incident.created_at && <p style={{ margin: '0.2rem 0', color: '#dc2626', fontWeight: 'bold' }}><strong>Report Date:</strong> {new Date(incident.created_at).toLocaleDateString()}</p>}
                      {incident.date && <p style={{ margin: '0.2rem 0', color: '#dc2626', fontWeight: 'bold' }}><strong>Event Date:</strong> {incident.date}</p>}
                      <div style={{ margin: '4px 0' }}>{incident.description || 'No description provided.'}</div>
                      <em style={{ color: '#555' }}>Status/Severity: {incident.status || incident.severity || 'Unknown'}</em>
                    </Popup>
                  </Marker>
                )
              ))}

              {/* Display safety radius circles around markers */}
              {filteredIncidents.map((inc, index) => (
                inc.lat && inc.lng && (
                  <Circle
                    center={[inc.lat, inc.lng]}
                    key={`c-${inc.id || index}`}
                    pathOptions={{
                      color: getMarkerColor(inc),
                      fillColor: getMarkerColor(inc),
                      fillOpacity: 0.15,
                      weight: 2
                    }}
                    radius={18000} // 18km radius overlay
                  />
                )
              ))}

              {/* ═══ FLOOD INTELLIGENCE OVERLAYS ═══ */}
              {floodOverlays.map((overlay, i) => (
                <React.Fragment key={`flood-overlay-${i}`}>
                  {overlay.waterFlowPath && overlay.waterFlowPath.length > 0 && (
                    <Polyline
                      positions={overlay.waterFlowPath}
                      pathOptions={{
                        color: '#ef4444',
                        weight: 5,
                        opacity: 0.85,
                        dashArray: '14, 8',
                        lineCap: 'round',
                        lineJoin: 'round',
                      }}
                    >
                      <Tooltip sticky direction="top">
                        <div style={{ fontWeight: 700, color: '#ef4444', fontSize: '0.8rem' }}>
                          {overlay.isCoastal ? '🌊 Sea Approach Route' : '🌊 Flood Flow'}: {overlay.label}
                        </div>
                        <div style={{ fontSize: '0.72rem', color: '#555', marginTop: '0.2rem' }}>
                          {overlay.warningZones?.join(' → ')}
                        </div>
                      </Tooltip>
                    </Polyline>
                  )}

                  {overlay.dangerBands?.map((band, bi) => (
                    <Polyline
                      key={`db-${i}-${bi}`}
                      positions={band}
                      pathOptions={{ color: '#ef4444', weight: 4, opacity: 0.7 }}
                    >
                      <Tooltip sticky direction="top">
                        <div style={{ fontWeight: 700, color: '#ef4444', fontSize: '0.8rem' }}>
                          {overlay.isCoastal ? '⚠️ Sea Route Boundary' : '⚠️ Danger Boundary'}
                        </div>
                      </Tooltip>
                    </Polyline>
                  ))}

                  {overlay.safeRoutes?.map((route, ri) => (
                    <Polyline
                      key={`sr-${i}-${ri}`}
                      positions={route}
                      pathOptions={{ color: '#10b981', weight: 5, opacity: 0.9, dashArray: '10, 10' }}
                    >
                      <Tooltip sticky direction="top">
                        <div style={{ fontWeight: 700, color: '#10b981', fontSize: '0.8rem' }}>
                          ✅ Safe Evacuation Route
                        </div>
                      </Tooltip>
                    </Polyline>
                  ))}

                  {overlay.exitPoints?.map((ep, ei) => {
                    const color = EXIT_TYPE_COLORS[ep.type] || '#10b981';
                    const emoji = EXIT_TYPE_ICONS[ep.type] || '✅';
                    return (
                      <Marker
                        key={`exit-${i}-${ei}`}
                        position={ep.coords}
                        icon={L.divIcon({
                          className: '',
                          html: `<div style="
                            background:${color};
                            color:#fff;
                            border:2.5px solid rgba(255,255,255,0.9);
                            border-radius:8px;
                            padding:3px 7px;
                            font-size:11px;
                            font-weight:800;
                            white-space:nowrap;
                            box-shadow:0 2px 10px ${color}88;
                            font-family:Outfit,sans-serif;
                          ">${emoji} Exit</div>`,
                          iconSize: [56, 24],
                          iconAnchor: [28, 12],
                        })}
                      >
                        <Popup>
                          <div style={{ fontSize: '0.8rem', color: '#000', minWidth: '200px' }}>
                            <strong style={{ color }}>{emoji} {ep.name} Exit</strong><br/>
                            <span>{ep.desc}</span>
                          </div>
                        </Popup>
                      </Marker>
                    );
                  })}
                </React.Fragment>
              ))}

            </MapContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
