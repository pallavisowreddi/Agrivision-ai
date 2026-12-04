import { useState, useEffect } from 'react';
import { MapContainer, TileLayer, Polygon, Popup, useMap } from 'react-leaflet';
import { Map as MapIcon, Layers, ZoomIn, ZoomOut, RotateCcw, Download, Info, ShieldAlert, CheckCircle2 } from 'lucide-react';
import { fieldService } from '../services/fieldService';
import { useGeolocation } from '../hooks/useGeolocation';
import { Field, HealthZone } from '../types';
import DemoModeBadge from '../components/common/DemoModeBadge';
import mapBg from '../assets/backgrounds/health-map-bg.png';

const zoneColors: Record<HealthZone['zoneType'], string> = {
  healthy: '#43e5a5',
  moderate_risk: '#f59e0b',
  high_risk: '#f97316',
  critical: '#ef4444',
};

function MapController({ center }: { center: [number, number] }) {
  const map = useMap();
  useEffect(() => {
    map.flyTo(center, 15);
  }, [center, map]);
  return null;
}

export default function HealthMap() {
  const [zones, setZones] = useState<HealthZone[]>([]);
  const [selectedZone, setSelectedZone] = useState<HealthZone | null>(null);
  const [mapStyle, setMapStyle] = useState<'satellite' | 'street'>('satellite');
  const [showZones, setShowZones] = useState(true);
  const [center, setCenter] = useState<[number, number] | null>(null);
  const [fieldId, setFieldId] = useState<string | null>(null);
  const [nearbyFields, setNearbyFields] = useState<Field[]>([]);
  const [nearbyMessage, setNearbyMessage] = useState<string | null>(null);
  const { location, error: locationError, requestLocation } = useGeolocation();

  useEffect(() => {
    fieldService.getFields().then((fields) => {
      const selectedField = fields[0];
      const nextFieldId = selectedField?.id || null;
      setFieldId(nextFieldId);
      if (selectedField?.latitude != null && selectedField.longitude != null) {
        setCenter([selectedField.latitude, selectedField.longitude]);
      }
      if (nextFieldId) {
        fieldService.getHealthZones(nextFieldId).then((nextZones) => {
          setZones(nextZones);
          setSelectedZone(nextZones[0] || null);
        });
      }
    });
    requestLocation().then((current) => { if (current) setCenter([current.latitude, current.longitude]); });
  }, [requestLocation]);

  useEffect(() => {
    if (!location) return;
    fieldService.getNearbyFields(location.latitude, location.longitude, 10)
      .then((response) => {
        setNearbyFields(response.fields || []);
        setNearbyMessage(response.available ? null : response.message || 'Nearby field discovery is unavailable.');
      })
      .catch(() => setNearbyMessage('Nearby field discovery is unavailable.'));
  }, [location]);

  const nearbyBoundary = (field: Field): [number, number][] => {
    const coordinates = field.boundaryGeojson?.coordinates?.[0] || [];
    return coordinates.map(([longitude, latitude]) => [latitude, longitude]);
  };

  const handleExport = () => {
    alert('Exporting Field Health Map snapshot as GeoJSON/PDF...');
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        backgroundImage: `linear-gradient(160deg,rgba(3,20,14,0.93) 0%,rgba(5,20,14,0.87) 100%), url(${mapBg})`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 w-full flex-1 flex flex-col">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-extrabold text-white flex items-center gap-3">
              <MapIcon size={28} style={{ color: '#38bdf8' }} />
              Field Health Map
            </h1>
            <p className="text-white/50 mt-1 text-sm">Spatial segmentation of farmland health zones and anomaly clusters</p>
          </div>
          <div className="flex items-center gap-3">
            <DemoModeBadge />
            <button className="btn-secondary text-xs" onClick={handleExport}>
              <Download size={14} /> Export Map
            </button>
          </div>
        </div>

        {/* Main grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-[550px]">
          {/* Map View */}
          <div className="lg:col-span-8 glass-card overflow-hidden relative flex flex-col min-h-[450px]">
            {/* Control Bar Overlay */}
            <div
              className="absolute top-4 left-4 right-4 z-[1000] flex items-center justify-between gap-2 p-2 rounded-xl"
              style={{ background: 'rgba(6,28,22,0.85)', backdropFilter: 'blur(12px)', border: '1px solid rgba(67,229,165,0.2)' }}
            >
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setMapStyle(mapStyle === 'satellite' ? 'street' : 'satellite')}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                  style={{
                    background: mapStyle === 'satellite' ? 'rgba(67,229,165,0.2)' : 'transparent',
                    color: mapStyle === 'satellite' ? '#43e5a5' : 'rgba(255,255,255,0.6)',
                  }}
                >
                  <Layers size={13} /> {mapStyle === 'satellite' ? 'Satellite View' : 'Street View'}
                </button>
                <button
                  onClick={() => setShowZones(!showZones)}
                  className="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all"
                  style={{
                    background: showZones ? 'rgba(56,189,248,0.2)' : 'transparent',
                    color: showZones ? '#38bdf8' : 'rgba(255,255,255,0.6)',
                  }}
                >
                  {showZones ? 'Hide Health Overlay' : 'Show Health Overlay'}
                </button>
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => { if (location) setCenter([location.latitude, location.longitude]); }}
                  className="p-1.5 rounded-lg text-white/70 hover:text-white transition-colors"
                  title="Reset View"
                >
                  <RotateCcw size={15} />
                </button>
              </div>
            </div>

            {/* Leaflet Map */}
            <div className="w-full flex-1 h-full min-h-[450px]">
              {center ? <MapContainer
                center={center}
                zoom={15}
                scrollWheelZoom={true}
                className="w-full h-full"
                style={{ background: '#071f1b' }}
              >
                <MapController center={center} />
                {mapStyle === 'satellite' ? (
                  <TileLayer
                    url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
                    attribution="&copy; Esri &mdash; Source: Esri, i-cubed, USDA, USGS, AEX, GeoEye, Getmapping, Aerogrid, IGN, IGP, UPR-EGP, and the GIS User Community"
                  />
                ) : (
                  <TileLayer
                    url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                    attribution="&copy; OpenStreetMap contributors"
                  />
                )}

                {showZones &&
                  zones.map((zone) => {
                    const color = zoneColors[zone.zoneType];
                    const isSelected = selectedZone?.id === zone.id;
                    return (
                      <Polygon
                        key={zone.id}
                        positions={zone.coordinates}
                        pathOptions={{
                          color: color,
                          fillColor: color,
                          fillOpacity: isSelected ? 0.6 : 0.35,
                          weight: isSelected ? 3 : 1.5,
                        }}
                        eventHandlers={{
                          click: () => setSelectedZone(zone),
                        }}
                      >
                        <Popup className="agri-popup">
                          <div className="p-2 text-slate-900">
                            <h4 className="font-bold text-sm">{zone.name}</h4>
                            <p className="text-xs text-slate-600 mt-1">Health Score: <strong>{zone.score}%</strong></p>
                            <p className="text-xs text-slate-600">Area: {zone.areaHa} ha</p>
                          </div>
                        </Popup>
                      </Polygon>
                    );
                  })}
                {nearbyFields.map((field) => {
                  const boundary = nearbyBoundary(field);
                  if (boundary.length < 3) return null;
                  return (
                    <Polygon
                      key={field.id}
                      positions={boundary}
                      pathOptions={{ color: '#38bdf8', fillColor: '#38bdf8', fillOpacity: 0.12, weight: 1.5, dashArray: '5 5' }}
                      eventHandlers={{ click: () => setCenter([field.latitude!, field.longitude!]) }}
                    >
                      <Popup className="agri-popup">
                        <div className="p-2 text-slate-900">
                          <h4 className="font-bold text-sm">{field.name}</h4>
                          <p className="text-xs text-slate-600 mt-1">Nearby mapped field · {field.distanceKm ?? '?'} km away</p>
                          <p className="text-xs text-slate-600">Health overlay: unavailable until this field is analyzed.</p>
                        </div>
                      </Popup>
                    </Polygon>
                  );
                })}
              </MapContainer> : <div className="h-full min-h-[450px] flex items-center justify-center p-8 text-center text-white/55"><div><MapIcon size={42} className="mx-auto mb-4 text-white/25" /><p>{locationError ? 'Location unavailable. Allow location access or choose a field manually.' : 'Location permission required to center the map.'}</p></div></div>}
            </div>
          </div>

          {/* Details Sidebar */}
          <div className="lg:col-span-4 space-y-5">
            {/* Zone detail card */}
            {selectedZone ? (
              <div className="glass-card p-6 space-y-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <span
                      className="text-[11px] font-bold px-2.5 py-1 rounded-full uppercase"
                      style={{
                        background: zoneColors[selectedZone.zoneType] + '20',
                        color: zoneColors[selectedZone.zoneType],
                        border: `1px solid ${zoneColors[selectedZone.zoneType]}44`,
                      }}
                    >
                      {selectedZone.zoneType.replace('_', ' ')}
                    </span>
                    <h3 className="text-lg font-bold text-white mt-2">{selectedZone.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-black" style={{ color: zoneColors[selectedZone.zoneType] }}>
                      {selectedZone.score}%
                    </div>
                    <div className="text-[11px] text-white/40">Zone Score</div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <span className="text-white/40">Acreage</span>
                    <p className="text-sm font-bold text-white mt-0.5">{selectedZone.areaHa} ha</p>
                  </div>
                  <div className="rounded-xl p-3" style={{ background: 'rgba(255,255,255,0.04)' }}>
                    <span className="text-white/40">Anomaly Tag</span>
                    <p className="text-sm font-bold text-white mt-0.5 capitalize">
                      {selectedZone.anomalyType ? selectedZone.anomalyType.replace('_', ' ') : 'None'}
                    </p>
                  </div>
                </div>

                <div>
                  <h4 className="text-xs font-bold text-white/70 mb-1">Zone Diagnostics</h4>
                  <p className="text-xs text-white/50 leading-relaxed">{selectedZone.details}</p>
                </div>
              </div>
            ) : (
              <div className="glass-card p-6 text-center text-white/40 text-sm">
                Click a health zone polygon on the map to inspect spatial diagnostics.
              </div>
            )}

            {/* Zone List */}
            <div className="glass-card p-5">
              <h3 className="text-sm font-bold text-white mb-3 flex items-center justify-between">
                <span>Field Health Zones</span>
                <span className="text-xs text-white/40 font-normal">{zones.length} zones</span>
              </h3>
              <div className="space-y-2 max-h-[260px] overflow-y-auto pr-1">
                {zones.map((z) => {
                  const color = zoneColors[z.zoneType];
                  const isSel = selectedZone?.id === z.id;
                  return (
                    <button
                      key={z.id}
                      onClick={() => { setSelectedZone(z); setCenter(z.coordinates[0]); }}
                      className="w-full text-left p-3 rounded-xl flex items-center justify-between transition-all"
                      style={{
                        background: isSel ? `${color}18` : 'rgba(255,255,255,0.03)',
                        border: isSel ? `1px solid ${color}44` : '1px solid rgba(255,255,255,0.06)',
                      }}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate">{z.name}</p>
                          <p className="text-[11px] text-white/40 truncate">{z.areaHa} ha · {z.zoneType.replace('_', ' ')}</p>
                        </div>
                      </div>
                      <span className="text-xs font-extrabold" style={{ color }}>{z.score}%</span>
                    </button>
                  );
                })}
              </div>
              {zones.length === 0 && <p className="text-xs text-white/45 mt-3">No health overlay is available. Run a field analysis for a georeferenced field first.</p>}
              {zones.length > 0 && <p className="text-xs text-white/35 mt-3">Overlay source: {zones[0].overlaySource || 'analysis-derived'}.</p>}
              {nearbyFields.length > 0 && <p className="text-xs text-sky-300/70 mt-3">{nearbyFields.length} real nearby farmland boundaries discovered from OpenStreetMap. Their health remains unscored until imagery analysis is run.</p>}
              {nearbyMessage && <p className="text-xs text-amber-300/70 mt-3">{nearbyMessage}</p>}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
