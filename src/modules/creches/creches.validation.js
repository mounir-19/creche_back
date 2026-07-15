const Joi = require('joi')

const createCrecheSchema = Joi.object({
    name: Joi.string().required(),
    address: Joi.string().required(),
    phone: Joi.string().min(10).required(),
    logo: Joi.string().optional(),
    responsable: Joi.object({
        name: Joi.string().required(),
        email: Joi.string().email().required(),
        password: Joi.string().min(6).required(),
        phone: Joi.string().min(10).required()
    }).required()
})

const updateCrecheSchema = Joi.object({
    name: Joi.string().optional(),
    address: Joi.string().optional(),
    phone: Joi.string().min(10).optional(),
    logo: Joi.string().optional()
})

const assignResponsableSchema = Joi.object({
    userId: Joi.string().uuid().required()
})

module.exports = { createCrecheSchema, updateCrecheSchema, assignResponsableSchema }