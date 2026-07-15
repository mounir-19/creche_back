const { AppError } = require('./AppError')
const logger = require('../../config/logger')

const errorHandler = (err, req, res, next) => {
    let statusCode = err.statusCode || 500
    let message = err.message || req.t('general.server_error')

    const correlationId = req.correlationId || '-'
    const userId = req.user?.id || 'anonymous'
    const userRole = req.user?.role || '-'

    if (err.code === 'P2002') {
        statusCode = 409
        message = req.t('general.not_found')
    }

    if (err.code === 'P2025') {
        statusCode = 404
        message = req.t('general.not_found')
    }

    if (err.name === 'JsonWebTokenError') {
        statusCode = 401
        message = req.t('auth.token_invalid')
    }

    if (err.name === 'TokenExpiredError') {
        statusCode = 401
        message = req.t('auth.token_expired')
    }

    if (err.name === 'ValidationError') {
        statusCode = 422
    }

    if (statusCode >= 500) {
        logger.error(
            `[${correlationId}] ${req.method} ${req.originalUrl} - ${statusCode} - ${err.message} - userId:${userId} [${userRole}]`,
            { stack: err.stack }
        )
    } else if (statusCode >= 400 && process.env.NODE_ENV === 'development') {
        logger.warn(
            `[${correlationId}] ${req.method} ${req.originalUrl} - ${statusCode} - ${message} - userId:${userId} [${userRole}]`
        )
    }

    if (process.env.NODE_ENV === 'development') {
        return res.status(statusCode).json({
            success: false,
            message,
            correlationId,
            stack: err.stack
        })
    }

    res.status(statusCode).json({
        success: false,
        message,
        correlationId
    })
}

module.exports = { errorHandler }