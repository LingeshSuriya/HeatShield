const router = require('express').Router()
const pool   = require('../../config/db')

router.get('/', async (req, res, next) => {
  try {
    const { role } = req.query
    const query = role
      ? 'SELECT * FROM users WHERE role = $1 ORDER BY name'
      : 'SELECT * FROM users ORDER BY name'
    const { rows } = await pool.query(query, role ? [role] : [])
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [req.params.id])
    if (!rows.length) return res.status(404).json({ success: false, error: 'User not found' })
    res.json({ success: true, data: rows[0] })
  } catch (err) { next(err) }
})

router.post('/', async (req, res, next) => {
  try {
    const { name, role, phone, lat, lng } = req.body
    if (!name || !role)
      return res.status(400).json({ success: false, error: 'name and role are required' })
    const { rows } = await pool.query(
      'INSERT INTO users (name, role, phone, lat, lng) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [name, role, phone || null, lat || null, lng || null]
    )
    res.status(201).json({ success: true, data: rows[0] })
  } catch (err) { next(err) }
})

// PATCH /api/users/:id/location
// Body: { lat, lng }
// Called when user shares their GPS location
router.patch('/:id/location', async (req, res, next) => {
  try {
    const { lat, lng } = req.body
    if (!lat || !lng)
      return res.status(400).json({ success: false, error: 'lat and lng are required' })
    const { rows } = await pool.query(
      'UPDATE users SET lat = $1, lng = $2 WHERE id = $3 RETURNING *',
      [parseFloat(lat), parseFloat(lng), req.params.id]
    )
    if (!rows.length) return res.status(404).json({ success: false, error: 'User not found' })
    res.json({ success: true, data: rows[0] })
  } catch (err) { next(err) }
})

module.exports = router