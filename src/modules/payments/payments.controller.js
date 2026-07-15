const paymentsService = require('./payments.service')
const { createPaymentScheduleSchema, recordPaymentSchema } = require('./payments.validation')
const { AppError } = require('../../common/errors/AppError')

const getDashboard = async (req, res, next) => {
    try {
        const result = await paymentsService.getDashboard(req.crecheId, req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const getPaymentsByChild = async (req, res, next) => {
    try {
        const payments = await paymentsService.getPaymentsByChild(req.params.childId, req.crecheId, req.t)
        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: payments
        })
    } catch (err) {
        next(err)
    }
}

const createPaymentSchedule = async (req, res, next) => {
    try {
        const { error } = createPaymentScheduleSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)
        const payments = await paymentsService.createPaymentSchedule(req.crecheId, req.body, req.t)
        res.status(201).json({
            success: true,
            message: req.t('payment.created'),
            data: payments
        })
    } catch (err) {
        next(err)
    }
}

const recordPayment = async (req, res, next) => {
    try {
        const { error } = recordPaymentSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)
        const payment = await paymentsService.recordPayment(req.params.id, req.crecheId, req.body, req.t)
        res.status(200).json({
            success: true,
            message: req.t('payment.updated'),
            data: payment
        })
    } catch (err) {
        next(err)
    }
}

const getLatePayments = async (req, res, next) => {
    try {
        const result = await paymentsService.getLatePayments(req.crecheId, req.query)
        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getDashboard,
    getPaymentsByChild,
    createPaymentSchedule,
    recordPayment,
    getLatePayments
}