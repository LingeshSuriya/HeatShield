import { useState, useEffect, useCallback } from 'react'
import { MapContainer, TileLayer, Marker, Popup, Circle, useMap } from 'react-leaflet'
import L from 'leaflet'
import axios from 'axios'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'

// Fix default Leaflet marker icons in Vite
delete L.Icon.Default.prototype._getIconUrl
L.Icon.Default.mergeOptions({
  iconRetinaUrl: 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon-2x.png',
  iconUrl:       'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-icon.png',
  shadowUrl:     'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/images/marker-shadow.png',
})

const mkIcon = (color, size = 14) => L.divIcon({
  className: '',
  html: `<div style="width:${size}px;height:${size}px;border-radius:50%;background:${color};border:2.5px solid white;box-shadow:0 2px 6px rgba(0,0,0,0.35)"></div>`,
  iconAnchor: [size / 2, size / 2],
})

const userIcon = L.divIcon({
  className: '',
  html: `<div style="width:18px;height:18px;border-radius:50%;background:#f97316;border:3px solid white;box-shadow:0 0 0 3px #f9731644"></div>`,
  iconAnchor: [9, 9],
})

const TYPE = {
  ac_shelter:  { label: 'AC Shelter',   color: '#16a34a' },
  medical:     { label: 'Medical',      color: '#dc2626' },
  shade:       { label: 'Tree Shade',   color: '#d97706' },
  water_point: { label: 'Water Point',  color: '#2563eb' },
}

// Helper — re-centers map when user location changes
function MapRecenter({ lat, lng }) {
  const map = useMap()
  useEffect(() => {
    if (lat && lng) map.setView([lat, lng], 15, { animate: true })
  }, [lat, lng, map])
  return null
}

export default function Map() {
  const DEFAULT = { lat: 9.9252, lng: 78.1198 }

  const [userLocation, setUserLocation]   = useState(null)
  const [spots, setSpots]                 = useState([])
  const [loading, setLoading]             = useState(false)
  const [locError, setLocError]           = useState(null)
  const [selectedSpot, setSelectedSpot]   = useState(null)
  const [locStatus, setLocStatus]         = useState('idle') // idle | loading | success | error

  // Fetch nearby spots from backend using user coordinates
  const fetchNearbySpots = useCallback(async (lat, lng) => {
    try {
      setLoading(true)
      const res = await axios.get(`${API}/api/cool-spots`, {
        params: { lat, lng, radius: 10 } // 10km radius
      })
      setSpots(res.data.data)
    } catch (err) {
      console.error('Failed to fetch spots:', err)
      // Fall back to all spots without distance
      const res = await axios.get(`${API}/api/cool-spots`)
      setSpots(res.data.data)
    } finally {
      setLoading(false)
    }
  }, [])

  // Load all spots on mount (no user location yet)
  useEffect(() => {
    fetchNearbySpots(DEFAULT.lat, DEFAULT.lng)
  }, [])

  // Get user's real GPS location
  const getUserLocation = () => {
    if (!navigator.geolocation) {
      setLocError('Geolocation is not supported by your browser')
      return
    }
    setLocStatus('loading')
    setLocError(null)

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const { latitude: lat, longitude: lng } = position.coords
        setUserLocation({ lat, lng })
        setLocStatus('success')
        fetchNearbySpots(lat, lng)
      },
      (error) => {
        setLocStatus('error')
        switch (error.code) {
          case error.PERMISSION_DENIED:
            setLocError('Location access denied. Please allow location in browser settings.')
            break
          case error.POSITION_UNAVAILABLE:
            setLocError('Location unavailable. Showing Madurai default.')
            break
          case error.TIMEOUT:
            setLocError('Location request timed out. Try again.')
            break
          default:
            setLocError('Could not get your location.')
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    )
  }

  const mapCenter = userLocation
    ? [userLocation.lat, userLocation.lng]
    : [DEFAULT.lat, DEFAULT.lng]

  const formatDist = (km) => {
    if (!km && km !== 0) return ''
    if (km < 1) return `${Math.round(km * 1000)}m away`
    return `${km}km away`
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>

      {/* ── LOCATION BAR ── */}
      <div className="card" style={{ padding: '14px 20px', display: 'flex', alignItems: 'center', gap: 16, flexWrap: 'wrap' }}>
        <div style={{ flex: 1 }}>
          {locStatus === 'idle' && (
            <div style={{ fontSize: 13, color: 'var(--text2)' }}>
              Showing default location · Madurai. Share your location for nearby spots.
            </div>
          )}
          {locStatus === 'loading' && (
            <div style={{ fontSize: 13, color: 'var(--text2)' }}>Getting your location...</div>
          )}
          {locStatus === 'success' && (
            <div style={{ fontSize: 13, color: 'var(--safe)' }}>
              Location found · {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
            </div>
          )}
          {locStatus === 'error' && (
            <div style={{ fontSize: 13, color: 'var(--critical)' }}>{locError}</div>
          )}
        </div>
        <button
          onClick={getUserLocation}
          disabled={locStatus === 'loading'}
          style={{
            padding: '10px 20px',
            borderRadius: 10,
            border: '1.5px solid var(--accent)',
            background: locStatus === 'success' ? 'var(--accent)' : 'transparent',
            color: locStatus === 'success' ? '#fff' : 'var(--accent)',
            fontFamily: "'Rajdhani', sans-serif",
            fontSize: 14, fontWeight: 700, letterSpacing: 0.5,
            cursor: locStatus === 'loading' ? 'not-allowed' : 'pointer',
            opacity: locStatus === 'loading' ? 0.6 : 1,
            transition: 'all 0.2s',
            flexShrink: 0,
            display: 'flex', alignItems: 'center', gap: 8,
          }}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
            <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z"/>
            <circle cx="12" cy="9" r="2.5"/>
          </svg>
          {locStatus === 'loading' ? 'Locating...' : locStatus === 'success' ? 'Location shared' : 'Share my location'}
        </button>
      </div>

      {/* ── LEGEND ── */}
      <div className="card" style={{ padding: '12px 20px' }}>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'center' }}>
          <div className="section-title" style={{ marginBottom: 0 }}>Legend</div>
          {Object.entries(TYPE).map(([k, v]) => (
            <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text2)' }}>
              <div style={{ width: 11, height: 11, borderRadius: '50%', background: v.color, border: '1.5px solid white' }} />
              {v.label}
            </div>
          ))}
          {userLocation && (
            <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: 'var(--text2)', marginLeft: 'auto' }}>
              <div style={{ width: 12, height: 12, borderRadius: '50%', background: '#f97316', border: '2px solid white', boxShadow: '0 0 0 3px #f9731644' }} />
              You are here
            </div>
          )}
        </div>
      </div>

      {/* ── MAP + LIST ── */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,2fr) minmax(0,1fr)', gap: 16, alignItems: 'start' }}>

        {/* Map */}
        <div className="map-wrap fade-up">
          <MapContainer center={mapCenter} zoom={14} style={{ height: '100%', width: '100%' }} zoomControl>
            <TileLayer
              attribution='&copy; <a href="https://www.openstreetmap.org/">OpenStreetMap</a>'
              url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            />

            {/* Re-center when user location changes */}
            {userLocation && <MapRecenter lat={userLocation.lat} lng={userLocation.lng} />}

            {/* User location marker + accuracy circle */}
            {userLocation && (
              <>
                <Circle
                  center={[userLocation.lat, userLocation.lng]}
                  radius={100}
                  pathOptions={{ color: '#f97316', fillColor: '#f97316', fillOpacity: 0.15, weight: 1.5 }}
                />
                <Marker position={[userLocation.lat, userLocation.lng]} icon={userIcon}>
                  <Popup>
                    <strong>You are here</strong><br />
                    {userLocation.lat.toFixed(5)}, {userLocation.lng.toFixed(5)}
                  </Popup>
                </Marker>
              </>
            )}

            {/* Default center circle when no user location */}
            {!userLocation && (
              <Circle
                center={[DEFAULT.lat, DEFAULT.lng]}
                radius={80}
                pathOptions={{ color: '#f97316', fillColor: '#f97316', fillOpacity: 0.2 }}
              />
            )}

            {/* Cooling spot markers */}
            {spots.map(spot => (
              <Marker
                key={spot.id}
                position={[spot.lat, spot.lng]}
                icon={mkIcon(TYPE[spot.type]?.color || '#888', selectedSpot?.id === spot.id ? 18 : 14)}
                eventHandlers={{ click: () => setSelectedSpot(spot) }}
              >
                <Popup>
                  <strong>{spot.name}</strong><br />
                  {TYPE[spot.type]?.label}<br />
                  {spot.distance_km !== undefined && (
                    <span style={{ color: '#16a34a', fontWeight: 600 }}>
                      {formatDist(spot.distance_km)}
                    </span>
                  )}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>

        {/* Spot list */}
        <div className="card fade-up" style={{ padding: 16 }}>
          <div className="section-header">
            <div className="section-title">
              {userLocation ? `Nearby (${spots.length})` : `All spots (${spots.length})`}
            </div>
            {loading && <span style={{ fontSize: 11, color: 'var(--text3)' }}>Loading...</span>}
          </div>

          {spots.length === 0 && !loading && (
            <div style={{ fontSize: 13, color: 'var(--text3)', textAlign: 'center', padding: '20px 0' }}>
              No spots found within 10km
            </div>
          )}

          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {spots.map((spot, i) => {
              const isSelected = selectedSpot?.id === spot.id
              const color = TYPE[spot.type]?.color || '#888'
              return (
                <div
                  key={spot.id}
                  onClick={() => setSelectedSpot(isSelected ? null : spot)}
                  style={{
                    display: 'flex', gap: 12, alignItems: 'flex-start',
                    padding: '11px 12px',
                    background: isSelected ? color + '18' : 'var(--surface2)',
                    border: `1px solid ${isSelected ? color + '88' : 'var(--border)'}`,
                    borderRadius: 10,
                    cursor: 'pointer',
                    transition: 'all 0.15s',
                  }}
                >
                  {/* Rank badge — only when sorted by distance */}
                  {spot.distance_km !== undefined && (
                    <div style={{
                      width: 22, height: 22, borderRadius: '50%',
                      background: i === 0 ? color : 'var(--surface3)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 11, fontWeight: 700, color: i === 0 ? '#fff' : 'var(--text2)',
                      flexShrink: 0, marginTop: 2,
                    }}>
                      {i + 1}
                    </div>
                  )}

                  {/* Color dot */}
                  {spot.distance_km === undefined && (
                    <div style={{
                      width: 32, height: 32, borderRadius: '50%', flexShrink: 0,
                      background: color + '22', border: `1.5px solid ${color}`,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                    }}>
                      <div style={{ width: 9, height: 9, borderRadius: '50%', background: color }} />
                    </div>
                  )}

                  <div style={{ flex: 1 }}>
                    <div style={{ fontSize: 13, fontWeight: 500, lineHeight: 1.3 }}>{spot.name}</div>
                    <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 2 }}>
                      {TYPE[spot.type]?.label}
                      {spot.address && ` · ${spot.address}`}
                    </div>
                    {spot.distance_km !== undefined && (
                      <div style={{ fontSize: 12, color, fontWeight: 600, marginTop: 3 }}>
                        {formatDist(spot.distance_km)}
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Prompt when no location shared yet */}
          {!userLocation && (
            <div style={{
              marginTop: 14, padding: '12px 14px',
              background: 'var(--accent-dim)',
              border: '1px solid var(--accent)33',
              borderRadius: 10,
              fontSize: 12, color: 'var(--text2)', lineHeight: 1.5,
            }}>
              Share your location above to see spots sorted by distance from you.
            </div>
          )}
        </div>
      </div>

    </div>
  )
}