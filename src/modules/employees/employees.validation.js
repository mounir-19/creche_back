const Joi = require('joi')

const createEmployeeSchema = Joi.object({
    firstName: Joi.string().required(),
    lastName: Joi.string().required(),
    phone: Joi.string().min(10).required(),
    email: Joi.string().email().required(),
    password: Joi.string().min(6).required(),
    specialty: Joi.string().optional(),
    groupId: Joi.string().uuid().optional(),
    contract: Joi.object({
        type: Joi.string().valid('CDI', 'CDD').required(),
        position: Joi.string().required(),
        baseSalary: Joi.number().positive().required(),
        startDate: Joi.date().required(),
        endDate: Joi.date().when('type', {
            is: 'CDD',
            then: Joi.required(),
            otherwise: Joi.optional()
        }),
        clauses: Joi.string().optional()
    }).required()
})

const updateEmployeeSchema = Joi.object({
    firstName: Joi.string().optional(),
    lastName: Joi.string().optional(),
    phone: Joi.string().min(10).optional(),
    email: Joi.string().email().optional(),
    specialty: Joi.string().optional()
})

const createContractSchema = Joi.object({
    type: Joi.string().valid('CDI', 'CDD').required(),
    position: Joi.string().required(),
    baseSalary: Joi.number().positive().required(),
    startDate: Joi.date().required(),
    endDate: Joi.date().optional(),
    clauses: Joi.string().optional()
})

const recordAbsenceSchema = Joi.object({
    type: Joi.string().valid('MALADIE', 'CONGE', 'INJUSTIFIEE').required(),
    startDate: Joi.date().required(),
    endDate: Joi.date().required(),
    justification: Joi.string().optional()
})

const generatePayslipSchema = Joi.object({
    period: Joi.string().required(),
    bonuses: Joi.number().min(0).default(0)
})

const assignTeacherSchema = Joi.object({
    groupId: Joi.string().uuid().required()
})

module.exports = {
    createEmployeeSchema,
    updateEmployeeSchema,
    createContractSchema,
    recordAbsenceSchema,
    generatePayslipSchema,
    assignTeacherSchema
}