const jwt = require('jsonwebtoken')
const { prisma } = require('../prisma/client')

let io = null

const initSocket = (socketIo) => {
    io = socketIo

    io.use(async (socket, next) => {
        try {
            const token = socket.handshake.auth.token

            if (!token) {
                return next(new Error('Authentication error'))
            }

            const decoded = jwt.verify(token, process.env.JWT_SECRET)

            const user = await prisma.user.findUnique({
                where: { id: decoded.id },
                select: { id: true, name: true, role: true, crecheId: true, isActive: true }
            })

            if (!user || !user.isActive) {
                return next(new Error('Authentication error'))
            }

            socket.user = user
            next()
        } catch (err) {
            next(new Error('Authentication error'))
        }
    })

    io.on('connection', (socket) => {
        socket.join(socket.user.id)
        console.log(`User ${socket.user.id} connected`)

        socket.on('disconnect', () => {
            console.log(`User ${socket.user.id} disconnected`)
        })
    })

    console.log('Socket.io initialized')
}

const emitToUser = (userId, event, data) => {
    if (io) {
        io.to(userId).emit(event, data)
    }
}

module.exports = { initSocket, emitToUser }