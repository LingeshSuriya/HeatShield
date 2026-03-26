const axios  = require('axios')
const pool   = require('../../config/db')
const { calcHeatIndex, getRiskLevel, RISK_MESSAGES } = require('./heatIndex')
require('dotenv').config()

const API_KEY = process.env.WEATHER_API_KEY
const LAT     = process.env.DEFAULT_LAT  || 9.9252
const LNG     = process.env.DEFAULT_LNG  || 78.1198
const INTERVAL = parseInt(process.env.WEATHER_POLL_INTERVAL) || 60000

// Mock data for demo when no API key is set
const MOCK_WEATHER = { temperature: 40, humidity: 72, city: 'Madurai (demo)' }

let latestWeather  = null
let latestRisk     = null
let pollTimer      = null
let ioInstance     = null

async function fetchWeather() {
  if (!API_KEY || API_KEY === 'your_openweathermap_api_key') {
    console.log('[Weather] No API key — using mock data')
    return MOCK_WEATHER
  }

  try {
    const url = `https://api.openweathermap.org/data/2.5/weather?lat=${LAT}&lon=${LNG}&appid=${API_KEY}&units=metric`
    const { data } = await axios.get(url, { timeout: 8000 })
    return {
      temperature: Math.round(data.main.temp * 10) / 10,
      humidity:    data.main.humidity,
      city:        data.name,
    }
  } catch (err) {
    console.warn('[Weather] API error — falling back to mock:', err.message)
    return MOCK_WEATHER
  }
}

async function processAndBroadcast() {
  const weather   = await fetchWeather()
  const heatIndex = calcHeatIndex(weather.temperature, weather.humidity)
  const riskLevel = getRiskLevel(heatIndex)
  const message   = RISK_MESSAGES[riskLevel]

  latestWeather = weather
  latestRisk    = riskLevel

  const payload = {
    temperature: weather.temperature,
    humidity:    weather.humidity,
    heat_index:  heatIndex,
    risk_level:  riskLevel,
    message,
    city:        weather.city,
    timestamp:   new Date().toISOString(),
  }

  // Broadcast to all connected clients
  if (ioInstance) {
    ioInstance.emit('weather_update', payload)

    // Extra alert event for high/critical
    if (riskLevel === 'high' || riskLevel === 'critical') {
      ioInstance.emit('risk_alert', { risk_level: riskLevel, message, heat_index: heatIndex })
    }
  }

  // Persist to DB (non-blocking — we don't await this)
  saveRiskEvent(payload).catch(err => console.error('[DB] Save failed:', err.message))

  console.log(`[Weather] ${weather.city} — ${weather.temperature}°C, ${weather.humidity}% RH → HI ${heatIndex}°C → ${riskLevel.toUpperCase()}`)
  return payload
}

async function saveRiskEvent({ temperature, humidity, heat_index, risk_level }) {
  try {
    // Save a generic system-level risk event (not tied to a specific user)
    // In production, you'd loop over active users and save per-user
    const query = `
      INSERT INTO risk_events (user_id, risk_level, temperature, humidity, heat_index, alert_sent)
      SELECT id, $1, $2, $3, $4, $5
      FROM users
      WHERE role = 'worker'
    `
    const alertSent = risk_level === 'high' || risk_level === 'critical'
    await pool.query(query, [risk_level, temperature, humidity, heat_index, alertSent])
  } catch (err) {
    // DB might not be set up yet — fail silently in demo mode
    console.warn('[DB] Could not save risk event:', err.message)
  }
}

function startPolling(io) {
  ioInstance = io
  console.log(`[Weather] Polling every ${INTERVAL / 1000}s`)

  // Run immediately on start
  processAndBroadcast()

  // Then poll on interval
  pollTimer = setInterval(processAndBroadcast, INTERVAL)
}

function stopPolling() {
  if (pollTimer) clearInterval(pollTimer)
}

function getLatest() {
  return { weather: latestWeather, risk: latestRisk }
}

module.exports = { startPolling, stopPolling, getLatest, processAndBroadcast }