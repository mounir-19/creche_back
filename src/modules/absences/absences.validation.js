const Joi = require('joi')

const recordAbsenceSchema = Joi.object({
    childId: Joi.string().uuid().required(),
    date: Joi.date().required()
})

const bulkRecordAbsenceSchema = Joi.object({
    groupId: Joi.string().uuid().required(),
    date: Joi.date().required(),
    absentChildIds: Joi.array().items(Joi.string().uuid()).min(1).required()
})

module.exports = { recordAbsenceSchema, bulkRecordAbsenceSchema }