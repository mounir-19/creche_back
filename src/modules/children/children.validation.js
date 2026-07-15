const Joi = require('joi')

const createChildSchema = Joi.object({
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    dateOfBirth: Joi.date().max('now').required(),
    gender: Joi.string().valid('MALE', 'FEMALE').required(),
    lunchOption: Joi.string().valid('CRECHE', 'HOME').default('HOME'),
    groupId: Joi.string().uuid().required(),
    parents: Joi.array().items(
        Joi.object({
            name: Joi.string().required(),
            phone: Joi.string().min(10).required(),
            address: Joi.string().optional()
        })
    ).min(1).required(),
    documents: Joi.array().items(
        Joi.object({
            type: Joi.string().required(),
            isProvided: Joi.boolean().default(false)
        })
    ).optional(),
    startMonth: Joi.string().optional(),
    months: Joi.number().integer().min(1).max(12).optional()
})

const updateChildSchema = Joi.object({
    firstName: Joi.string().optional(),
    lastName: Joi.string().optional(),
    dateOfBirth: Joi.date().max('now').optional(),
    gender: Joi.string().valid('MALE', 'FEMALE').optional(),
    lunchOption: Joi.string().valid('CRECHE', 'HOME').optional()
})

const exitChildSchema = Joi.object({
    exitReason: Joi.string().valid('ABANDON', 'ABSENCE_PROLONGEE').required()
})

module.exports = { createChildSchema, updateChildSchema, exitChildSchema }