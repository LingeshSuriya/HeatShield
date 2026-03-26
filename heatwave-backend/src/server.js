require('dotenv').config()

const express    = require('express')
const http       = require('http')
const { Server } = require('socket.io')
const cors       = require('cors')

const weatherRoutes   = require('./routes/weather')
const userRoutes      = require('./routes/users')
const riskRoutes      = require('./routes/riskEvents')
const exposureRoutes  = require('./routes/exposure')
const coolSpotRoutes  = require('./routes/coolSpots')
const { errorHandler, notFound } = require('./middleware/errorHandler')
const { startPolling } = require('./services/weatherService')

const app    = express()
const server = http.createServer(app)
const io     = new Server(server, {
  cors: {
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    methods: ['GET', 'POST'],
  },
})

const PORT = process.env.PORT || 3001

// ─── MIDDLEWARE ───────────────────────────────────────────────────────────────
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }))
app.use(express.json())

// ─── ROUTES ───────────────────────────────────────────────────────────────────
app.use('/api/weather',     weatherRoutes)
app.use('/api/users',       userRoutes)
app.use('/api/risk-events', riskRoutes)
app.use('/api/exposure',    exposureRoutes)
app.use('/api/cool-spots',  coolSpotRoutes)

// Health check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() })
})

app.use(notFound)
app.use(errorHandler)

// ─── SOCKET.IO ────────────────────────────────────────────────────────────────
io.on('connection', (socket) => {
  console.log(`[Socket] Client connected: ${socket.id}`)

  // Send current weather immediately on connect
  const { getLatest } = require('./services/weatherService')
  const { calcHeatIndex, getRiskLevel, RISK_MESSAGES } = require('./services/heatIndex')
  const latest = getLatest()

  if (latest.weather) {
    const hi   = calcHeatIndex(latest.weather.temperature, latest.weather.humidity)
    const risk = getRiskLevel(hi)
    socket.emit('weather_update', {
      temperature: latest.weather.temperature,
      humidity:    latest.weather.humidity,
      heat_index:  hi,
      risk_level:  risk,
      message:     RISK_MESSAGES[risk],
      city:        latest.weather.city,
      timestamp:   new Date().toISOString(),
    })
  }

  socket.on('disconnect', () => {
    console.log(`[Socket] Client disconnected: ${socket.id}`)
  })

  // Client can request a manual refresh
  socket.on('request_refresh', async () => {
    const { processAndBroadcast } = require('./services/weatherService')
    await processAndBroadcast()
  })
})

// ─── START ────────────────────────────────────────────────────────────────────
server.listen(PORT, () => {
  console.log(`\n🌡  Heatwave Backend running on http://localhost:${PORT}`)
  console.log(`📡  WebSocket ready`)
  console.log(`🗄  API routes: /api/weather  /api/users  /api/risk-events  /api/exposure  /api/cool-spots\n`)

  // Start polling weather and broadcasting via WebSocket
  startPolling(io)
})

module.exports = { app, server }