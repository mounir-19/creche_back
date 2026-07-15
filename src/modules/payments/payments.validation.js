const Joi = require('joi')

const createPaymentScheduleSchema = Joi.object({
    childId: Joi.string().uuid().required(),
    months: Joi.array().items(
        Joi.object({
            dueDate: Joi.date().required(),
            amountDue: Joi.number().positive().required()
        })
    ).min(1).required()
})

const recordPaymentSchema = Joi.object({
    amountPaid: Joi.number().positive().required(),
    mode: Joi.string().valid('ESPECES', 'CIB', 'CHEQUE').required(),
    chequeRef: Joi.string().when('mode', {
        is: 'CHEQUE',
        then: Joi.required(),
        otherwise: Joi.optional()
    }),
    paidAt: Joi.date().default(() => new Date()),
    discount: Joi.object({
        type: Joi.string().valid('PERCENTAGE', 'FIXED').required(),
        value: Joi.number().positive().required(),
        reason: Joi.string().required()
    }).optional()
})

module.exports = { createPaymentScheduleSchema, recordPaymentSchema }