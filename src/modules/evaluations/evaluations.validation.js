const Joi = require('joi')

const createEvaluationSchema = Joi.object({
    childId: Joi.string().uuid().required(),
    period: Joi.string().required(),
    criteria: Joi.string().required(),
    score: Joi.string().optional(),
    comment: Joi.string().optional()
})

const updateEvaluationSchema = Joi.object({
    score: Joi.string().optional(),
    comment: Joi.string().optional()
})

module.exports = { createEvaluationSchema, updateEvaluationSchema }