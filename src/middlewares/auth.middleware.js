const jwt = require('jsonwebtoken')
const { AppError } = require('../common/errors/AppError')
const { prisma } = require('../prisma/client')

const authenticate = async (req, res, next) => {
    try {
        const authHeader = req.headers.authorization

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            return next(new AppError(req.t('auth.unauthorized'), 401))
        }

        const token = authHeader.split(' ')[1]
        const decoded = jwt.verify(token, process.env.JWT_SECRET)

        const user = await prisma.user.findUnique({
            where: { id: decoded.id },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                crecheId: true,
                isActive: true
            }
        })

        if (!user || !user.isActive) {
            return next(new AppError(req.t('auth.unauthorized'), 401))
        }

        req.user = user
        next()
    } catch (err) {
        next(err)
    }
}

module.exports = { authenticate }