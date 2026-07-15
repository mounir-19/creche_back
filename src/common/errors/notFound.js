const { AppError } = require('./AppError')

const notFound = (req, res, next) => {
    next(new AppError(req.t('general.not_found'), 404))
}

module.exports = { notFound }