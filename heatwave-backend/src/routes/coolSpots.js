const router = require('express').Router()
const pool   = require('../../config/db')

// Haversine formula — calculates distance between two GPS points in km
function haversineDistance(lat1, lng1, lat2, lng2) {
  const R   = 6371 // Earth radius in km
  const dLat = (lat2 - lat1) * Math.PI / 180
  const dLng = (lng2 - lng1) * Math.PI / 180
  const a   =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(lat1 * Math.PI / 180) *
    Math.cos(lat2 * Math.PI / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))
  return Math.round(R * c * 10) / 10 // km, 1 decimal
}

// GET /api/cool-spots
// Optional: ?lat=9.92&lng=78.11&radius=5&type=ac_shelter
// If lat+lng provided → sorted by distance + distance_km added to each spot
router.get('/', async (req, res, next) => {
  try {
    const { type, lat, lng, radius = 10 } = req.query

    let query = 'SELECT * FROM cooling_spots'
    const params = []

    if (type) {
      query += ' WHERE type = $1'
      params.push(type)
    }

    query += ' ORDER BY name'

    const { rows } = await pool.query(query, params)

    // If user location provided — add distance and sort by nearest
    if (lat && lng) {
      const userLat = parseFloat(lat)
      const userLng = parseFloat(lng)
      const maxKm   = parseFloat(radius)

      const withDistance = rows
        .map(spot => ({
          ...spot,
          distance_km: haversineDistance(userLat, userLng, spot.lat, spot.lng),
        }))
        .filter(spot => spot.distance_km <= maxKm)
        .sort((a, b) => a.distance_km - b.distance_km)

      return res.json({ success: true, data: withDistance, user_location: { lat: userLat, lng: userLng } })
    }

    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
})

// POST /api/cool-spots
router.post('/', async (req, res, next) => {
  try {
    const { name, type, lat, lng, address } = req.body
    if (!name || !type || !lat || !lng)
      return res.status(400).json({ success: false, error: 'name, type, lat, lng are required' })
    const validTypes = ['ac_shelter', 'water_point', 'shade', 'medical']
    if (!validTypes.includes(type))
      return res.status(400).json({ success: false, error: 'Invalid type' })
    const { rows } = await pool.query(
      'INSERT INTO cooling_spots (name, type, lat, lng, address) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [name, type, lat, lng, address || null]
    )
    res.status(201).json({ success: true, data: rows[0] })
  } catch (err) { next(err) }
})

// DELETE /api/cool-spots/:id
router.delete('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      'DELETE FROM cooling_spots WHERE id = $1 RETURNING id', [req.params.id]
    )
    if (!rows.length) return res.status(404).json({ success: false, error: 'Spot not found' })
    res.json({ success: true, message: 'Deleted' })
  } catch (err) { next(err) }
})

module.exports = router