import { MapContainer, TileLayer, Marker, Popup, Circle } from 'react-leaflet'
import L from 'leaflet'

delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const mkIcon = (color) => L.divIcon({
  className: '',
  html: `<div style="width:14px;height:14px;border-radius:50%;background:${color};border:2.5px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.4)"></div>`,
  iconAnchor: [7, 7],
})

const SPOTS = [
  { id:1, name:'Madurai Corporation Office',    type:'ac_shelter',  lat:9.9252, lng:78.1198, addr:'Town Hall Rd' },
  { id:2, name:'Government Rajaji Hospital',    type:'medical',     lat:9.9312, lng:78.1152, addr:'Panagal Rd' },
  { id:3, name:'Meenakshi Temple Shade Area',   type:'shade',       lat:9.9195, lng:78.1193, addr:'Temple Rd' },
  { id:4, name:'Madurai Railway Station',       type:'ac_shelter',  lat:9.9390, lng:78.1212, addr:'Railway Station Rd' },
  { id:5, name:'Periyar Bus Stand Water Point', type:'water_point', lat:9.9355, lng:78.1151, addr:'Periyar Bus Stand' },
  { id:6, name:'KK Nagar Park Shade',           type:'shade',       lat:9.9085, lng:78.1020, addr:'KK Nagar' },
  { id:7, name:'Apollo Pharmacy Shelter',       type:'ac_shelter',  lat:9.9262, lng:78.1290, addr:'Anna Nagar' },
]

const TYPE = {
  ac_shelter:  { label: 'AC Shelter',   color: '#16a34a' },
  medical:     { label: 'Medical',      color: '#dc2626' },
  shade:       { label: 'Tree Shade',   color: '#d97706' },
  water_point: { label: 'Water Point',  color: '#2563eb' },
}

const center = [9.9252, 78.1198]

export default function Map() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* Legend */}
      <div className="card fade-up" style={{ padding: '14px 20px' }}>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Legend</div>
          {Object.entries(TYPE).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'var(--text2)' }}>
              <div style={{ width: 11, height: 11, borderRadius: '50%', background: v.color, border: '1.5px solid white' }} />
              {v.label}
            </div>
          ))}
          <div style={{ display: 'flex', alignItems: 'center', gap: 7, fontSize: 13, color: 'var(--text2)', marginLeft: 'auto' }}>
            <div style={{ width: 11, height: 11, borderRadius: '50%', background: '#f97316', border: '1.5px solid white' }} />
            You are here
          </div>
        </div>
      </div>

      {/* Map + List side by side on desktop */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', gap: 16, alignItems: 'start' }}>

        {/* Map */}
        <div className="map-wrap fade-up" style={{ animationDelay: '0.05s' }}>
          <MapContainer center={center} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />
            <Circle center={center} radius={80} pathOptions={{ color: '#f97316', fillColor: '#f97316', fillOpacity: 0.2 }} />
            <Marker position={center} icon={mkIcon('#f97316')}>
              <Popup>You are here</Popup>
            </Marker>
            {SPOTS.map(s => (
              <Marker key={s.id} position={[s.lat, s.lng]} icon={mkIcon(TYPE[s.type].color)}>
                <Popup><strong>{s.name}</strong><br />{TYPE[s.type].label}</Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {/* Spot list */}
        <div className="card fade-up" style={{ animationDelay: '0.1s', padding: '16px' }}>
          <div className="section-header">
            <div className="section-title">Nearby ({SPOTS.length})</div>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {SPOTS.map(s => (
              <div key={s.id} style={{
                display: 'flex', gap: 12, alignItems: 'flex-start',
                padding: '11px 12px',
                background: 'var(--surface2)',
                border: '1px solid var(--border)',
                borderRadius: 10,
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                  background: TYPE[s.type].color + '22',
                  border: `1.5px solid ${TYPE[s.type].color}`,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                }}>
                  <div style={{ width: 9, height: 9, borderRadius: '50%', background: TYPE[s.type].color }} />
                </div>
                <div>
                  <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>{s.name}</div>
                  <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                    {TYPE[s.type].label} · {s.addr}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}