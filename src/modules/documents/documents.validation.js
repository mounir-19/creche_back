const Joi = require('joi')

const enrollmentCertificateSchema = Joi.object({
    childId: Joi.string().uuid().required()
})

const payslipPdfSchema = Joi.object({
    payslipId: Joi.string().uuid().required()
})

const contractPdfSchema = Joi.object({
    contractId: Joi.string().uuid().required()
})

const reportCardSchema = Joi.object({
    childId: Joi.string().uuid().required(),
    period: Joi.string().required()
})

const workCertificateSchema = Joi.object({
    employeeId: Joi.string().uuid().required()
})

module.exports = {
    enrollmentCertificateSchema,
    payslipPdfSchema,
    contractPdfSchema,
    reportCardSchema,
    workCertificateSchema
}