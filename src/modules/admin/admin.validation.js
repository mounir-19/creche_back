const Joi = require('joi')

const createChargeSchema = Joi.object({
    crecheId: Joi.string().uuid().required(),
    type: Joi.string().valid('FIXED_RECURRING', 'MONTHLY', 'QUARTERLY', 'ANNUAL').required(),
    frequency: Joi.string().valid('MONTHLY', 'QUARTERLY', 'ANNUAL').optional(),
    category: Joi.string().required(),
    amount: Joi.number().positive().required(),
    date: Joi.date().required(),
    chequeRef: Joi.string().optional(),
    paymentMode: Joi.string().valid('ESPECES', 'CIB', 'CHEQUE').required(),
    isRecurring: Joi.boolean().default(false),
    nextDueDate: Joi.date().when('isRecurring', {
        is: true,
        then: Joi.required(),
        otherwise: Joi.optional()
    })
})

const updateChargeSchema = Joi.object({
    category: Joi.string().optional(),
    amount: Joi.number().positive().optional(),
    date: Joi.date().optional(),
    chequeRef: Joi.string().optional(),
    paymentMode: Joi.string().valid('ESPECES', 'CIB', 'CHEQUE').optional(),
    nextDueDate: Joi.date().optional()
})

const addBonusSchema = Joi.object({
    employeeId: Joi.string().uuid().required(),
    amount: Joi.number().positive().required(),
    reason: Joi.string().required(),
    period: Joi.string().required()
})

module.exports = { createChargeSchema, updateChargeSchema, addBonusSchema }