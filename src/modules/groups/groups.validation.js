const Joi = require('joi')

const createGroupSchema = Joi.object({
    name: Joi.string().required(),
    maxCapacity: Joi.number().integer().min(1).required(),
    classId: Joi.string().uuid().required()
})

const updateGroupSchema = Joi.object({
    name: Joi.string().optional(),
    maxCapacity: Joi.number().integer().min(1).optional()
})

const assignChildSchema = Joi.object({
    childId: Joi.string().uuid().required()
})

module.exports = { createGroupSchema, updateGroupSchema, assignChildSchema }