const Joi = require('joi')

const createClassSchema = Joi.object({
    name: Joi.string().required(),
    minAge: Joi.number().integer().min(0).required(),
    maxAge: Joi.number().integer().min(0).required(),
    maxCapacity: Joi.number().integer().min(1).required()
})

const updateClassSchema = Joi.object({
    name: Joi.string().optional(),
    minAge: Joi.number().integer().min(0).optional(),
    maxAge: Joi.number().integer().min(0).optional(),
    maxCapacity: Joi.number().integer().min(1).optional()
})

module.exports = { createClassSchema, updateClassSchema }