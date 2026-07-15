const Joi = require('joi')

const createNotificationSchema = Joi.object({
    userId: Joi.string().uuid().required(),
    crecheId: Joi.string().uuid().optional(),
    type: Joi.string().valid('PAYMENT_LATE', 'ABSENCE_THRESHOLD', 'DOCUMENT_MISSING', 'CONTRACT_END', 'GENERAL').required(),
    title: Joi.string().required(),
    message: Joi.string().required()
})

module.exports = { createNotificationSchema }