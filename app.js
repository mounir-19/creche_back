const express = require('express')
const path = require('path')
const fs = require('fs')
const helmet = require('helmet')
const cors = require('cors')
const rateLimit = require('express-rate-limit')
const i18nextMiddleware = require('i18next-http-middleware')
const i18next = require('./src/config/i18n')
const morganMiddleware = require('./src/middlewares/morgan.middleware')
const { correlationId } = require('./src/middlewares/correlationId.middleware')

const logDir = path.join(process.cwd(), 'logs')
if (!fs.existsSync(logDir)) {
    fs.mkdirSync(logDir, { recursive: true })
}

const { errorHandler } = require('./src/common/errors/errorHandler')
const { notFound } = require('./src/common/errors/notFound')

const authRoutes = require('./src/modules/auth/auth.routes')
const crecheRoutes = require('./src/modules/creches/creches.routes')
const childrenRoutes = require('./src/modules/children/children.routes')
const classesRoutes = require('./src/modules/classes/classes.routes')
const groupsRoutes = require('./src/modules/groups/groups.routes')
const employeesRoutes = require('./src/modules/employees/employees.routes')
const paymentsRoutes = require('./src/modules/payments/payments.routes')
const evaluationsRoutes = require('./src/modules/evaluations/evaluations.routes')
const absencesRoutes = require('./src/modules/absences/absences.routes')
const settingsRoutes = require('./src/modules/settings/settings.routes')
const adminRoutes = require('./src/modules/admin/admin.routes')
const documentsRoutes = require('./src/modules/documents/documents.routes')
const notificationsRoutes = require('./src/modules/notifications/notifications.routes')

const app = express()

app.use(helmet())
app.use(cors({
    origin: process.env.CLIENT_URL,
    credentials: true
}))
app.use(express.json( /*{ limit: '10kb' }*/))
app.use(express.urlencoded({ extended: true /*, limit: '10kb'*/ }))
// app.use(mongoSanitize())
// app.use(xss())

app.use(rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 100,
    message: 'Too many requests, please try again later.'
}))

app.use(i18nextMiddleware.handle(i18next))
app.use(correlationId)
app.use(morganMiddleware)


app.use('/uploads', express.static(path.join(process.cwd(), 'uploads')))

app.use('/api/auth', authRoutes)
app.use('/api/creches', crecheRoutes)
app.use('/api/children', childrenRoutes)
app.use('/api/classes', classesRoutes)
app.use('/api/groups', groupsRoutes)
app.use('/api/employees', employeesRoutes)
app.use('/api/payments', paymentsRoutes)
app.use('/api/evaluations', evaluationsRoutes)
app.use('/api/absences', absencesRoutes)
app.use('/api/settings', settingsRoutes)
app.use('/api/admin', adminRoutes)
app.use('/api/documents', documentsRoutes)
app.use('/api/notifications', notificationsRoutes)

app.use(notFound)
app.use(errorHandler)

module.exports = app