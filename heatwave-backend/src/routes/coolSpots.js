
const router = require('express').Router()
const pool   = require('../../config/db')

router.get('/', async (req, res, next) => {
  try {
    const { type } = req.query
    const query = type
      ? 'SELECT * FROM cooling_spots WHERE type = $1 ORDER BY name'
      : 'SELECT * FROM cooling_spots ORDER BY type, name'
    const { rows } = await pool.query(query, type ? [type] : [])
    res.json({ success: true, data: rows })
  } catch (err) { next(err) }
})

router.post('/', async (req, res, next) => {
  try {
    const { name, type, lat, lng, address } = req.body
    if (!name || !type || !lat || !lng)
      return res.status(400).json({ success: false, error: 'name, type, lat, lng are required' })
    const validTypes = ['ac_shelter','water_point','shade','medical']
    if (!validTypes.includes(type))
      return res.status(400).json({ success: false, error: 'Invalid type' })
    const { rows } = await pool.query(
      'INSERT INTO cooling_spots (name, type, lat, lng, address) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [name, type, lat, lng, address || null]
    )
    res.status(201).json({ success: true, data: rows[0] })
  } catch (err) { next(err) }
})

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
