const http = require('http')
const { Server } = require('socket.io')
const app = require('./app')
const { prisma } = require('./src/prisma/client')
const { initCronJobs } = require('./src/config/cron')
const { initSocket } = require('./src/config/socket')
const { ensureUploadDir, isMinioConfigured } = require('./src/config/storage')

const PORT = process.env.PORT || 3000

const httpServer = http.createServer(app)

const io = new Server(httpServer, {
    cors: {
        origin: process.env.CLIENT_URL,
        credentials: true
    }
})

initSocket(io)

const start = async () => {
    try {
        await prisma.$connect()
        console.log('Database connected')

        if (isMinioConfigured()) {
            const { ensureBucket } = require('./src/config/minio')
            await ensureBucket()
            console.log('MinIO bucket ready')
        } else {
            ensureUploadDir()
            console.log('Local storage ready')
        }

        initCronJobs()

        httpServer.listen(PORT, () => {
            console.log(`Server running on port ${PORT}`)
        })
    } catch (error) {
        console.error('Failed to start server:', error)
        await prisma.$disconnect()
        process.exit(1)
    }
}

process.on('SIGINT', async () => {
    await prisma.$disconnect()
    console.log('Database disconnected')
    process.exit(0)
})

process.on('SIGTERM', async () => {
    await prisma.$disconnect()
    console.log('Database disconnected')
    process.exit(0)
})

start()