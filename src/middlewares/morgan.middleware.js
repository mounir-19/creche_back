const morgan = require('morgan')
const logger = require('../config/logger')

morgan.token('correlation-id', (req) => req.correlationId || '-')
morgan.token('user-id', (req) => req.user?.id || 'anonymous')
morgan.token('user-role', (req) => req.user?.role || '-')

const stream = {
    write: (message) => logger.http(message.trim())
}

const skip = () => {
    return process.env.NODE_ENV === 'test'
}

const morganMiddleware = morgan(
    '[:correlation-id] :method :url :status :res[content-length] - :response-time ms - :remote-addr - :user-id [:user-role]',
    { stream, skip }
)

module.exports = morganMiddleware