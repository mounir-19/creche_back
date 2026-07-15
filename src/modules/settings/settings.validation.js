const Joi = require('joi')

const updateSettingsSchema = Joi.object({
    registrationFee: Joi.number().min(0).optional(),
    monthlyFee: Joi.number().min(0).optional(),
    groupSizeThreshold: Joi.number().integer().min(1).optional(),
    absenceThreshold: Joi.number().integer().min(1).optional(),
    paymentReminderDays: Joi.number().integer().min(1).optional(),
    evalPeriodType: Joi.string().valid('TRIMESTRE', 'SEMESTRE').optional(),
    schoolCalendar: Joi.object().optional(),
    absenceTypes: Joi.array().items(Joi.string()).optional(),
    evalCriteria: Joi.array().items(Joi.string()).optional()
})

module.exports = { updateSettingsSchema }