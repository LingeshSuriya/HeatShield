
const router  = require('express').Router()
const { getLatest, processAndBroadcast } = require('../services/weatherService')
const { calcHeatIndex, getRiskLevel, RISK_MESSAGES } = require('../services/heatIndex')

router.get('/current', (req, res) => {
  const { weather, risk } = getLatest()
  if (!weather) return res.status(503).json({ success: false, error: 'Weather data not yet available' })
  const heatIndex = calcHeatIndex(weather.temperature, weather.humidity)
  res.json({
    success: true,
    data: {
      temperature: weather.temperature, humidity: weather.humidity,
      heat_index: heatIndex, risk_level: risk,
      message: RISK_MESSAGES[risk], city: weather.city,
      timestamp: new Date().toISOString(),
    },
  })
})

router.post('/calculate', (req, res) => {
  const { temperature, humidity } = req.body
  if (temperature === undefined || humidity === undefined)
    return res.status(400).json({ success: false, error: 'temperature and humidity are required' })
  const heatIndex = calcHeatIndex(Number(temperature), Number(humidity))
  const riskLevel = getRiskLevel(heatIndex)
  res.json({ success: true, data: { temperature: Number(temperature), humidity: Number(humidity), heat_index: heatIndex, risk_level: riskLevel, message: RISK_MESSAGES[riskLevel] } })
})

router.post('/refresh', async (req, res) => {
  try {
    const payload = await processAndBroadcast()
    res.json({ success: true, data: payload })
  } catch (err) {
    res.status(500).json({ success: false, error: err.message })
  }
})

module.exports = router
