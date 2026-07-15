const Joi = require('joi')

const loginSchema = Joi.object({
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required()
})

const refreshSchema = Joi.object({
    refreshToken: Joi.string().required()
})

const changePasswordSchema = Joi.object({
    currentPassword: Joi.string().min(6).required(),
    newPassword: Joi.string().min(6).required()
})

const resetPasswordSchema = Joi.object({
    userId: Joi.string().uuid().required(),
    newPassword: Joi.string().min(6).required()
})

module.exports = { loginSchema, refreshSchema, changePasswordSchema, resetPasswordSchema }