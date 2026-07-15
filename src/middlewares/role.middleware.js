const { AppError } = require('../common/errors/AppError')

const authorize = (...roles) => {
    return (req, res, next) => {
        if (!req.user) {
            return next(new AppError(req.t('auth.unauthorized'), 401))
        }

        if (!roles.includes(req.user.role)) {
            return next(new AppError(req.t('auth.forbidden'), 403))
        }

        next()
    }
}

module.exports = { authorize }