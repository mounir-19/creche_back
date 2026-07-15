const { AppError } = require('../common/errors/AppError')
const { prisma } = require('../prisma/client')

const enforceTenant = async (req, res, next) => {
    try {
        if (req.user.role === 'ADMIN') {
            return next()
        }

        const crecheId = req.user.crecheId

        if (!crecheId) {
            return next(new AppError(req.t('creche.not_found'), 404))
        }

        const creche = await prisma.creche.findUnique({
            where: { id: crecheId },
            select: { id: true, isActive: true }
        })

        if (!creche || !creche.isActive) {
            return next(new AppError(req.t('creche.not_found'), 404))
        }

        req.crecheId = crecheId
        next()
    } catch (err) {
        next(err)
    }
}

module.exports = { enforceTenant }