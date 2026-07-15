const employeesService = require('./employees.service')
const {
    createEmployeeSchema,
    updateEmployeeSchema,
    createContractSchema,
    recordAbsenceSchema,
    generatePayslipSchema,
    assignTeacherSchema
} = require('./employees.validation')
const { AppError } = require('../../common/errors/AppError')

const getAllEmployees = async (req, res, next) => {
    try {
        const result = await employeesService.getAllEmployees(req.crecheId, req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const getEmployeeById = async (req, res, next) => {
    try {
        const all = req.query.all === 'true'
        const employee = await employeesService.getEmployeeById(req.params.id, req.crecheId, req.t, all)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: employee
        })
    } catch (err) {
        next(err)
    }
}

const createEmployee = async (req, res, next) => {
    try {
        const { error } = createEmployeeSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const employee = await employeesService.createEmployee(req.crecheId, req.body, req.t)

        res.status(201).json({
            success: true,
            message: req.t('employee.created'),
            data: employee
        })
    } catch (err) {
        next(err)
    }
}

const updateEmployee = async (req, res, next) => {
    try {
        const { error } = updateEmployeeSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const employee = await employeesService.updateEmployee(req.params.id, req.crecheId, req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('employee.updated'),
            data: employee
        })
    } catch (err) {
        next(err)
    }
}

const addContract = async (req, res, next) => {
    try {
        const { error } = createContractSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const options = { pdf: req.query.pdf === 'true', userId: req.user.id }
        const contract = await employeesService.addContract(req.params.id, req.crecheId, req.body, req.t, options)

        res.status(201).json({
            success: true,
            message: req.t('general.fetched'),
            data: contract
        })
    } catch (err) {
        next(err)
    }
}

const recordAbsence = async (req, res, next) => {
    try {
        const { error } = recordAbsenceSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const absence = await employeesService.recordAbsence(req.params.id, req.crecheId, req.body, req.t)

        res.status(201).json({
            success: true,
            message: req.t('absence.created'),
            data: absence
        })
    } catch (err) {
        next(err)
    }
}

const generatePayslip = async (req, res, next) => {
    try {
        const { error } = generatePayslipSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const options = { pdf: req.query.pdf === 'true', userId: req.user.id }
        const payslip = await employeesService.generatePayslip(req.params.id, req.crecheId, req.body, req.t, options)

        res.status(201).json({
            success: true,
            message: req.t('document.generated'),
            data: payslip
        })
    } catch (err) {
        next(err)
    }
}

const assignToGroup = async (req, res, next) => {
    try {
        const { error } = assignTeacherSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const assignment = await employeesService.assignToGroup(req.params.id, req.crecheId, req.body.groupId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('employee.updated'),
            data: assignment
        })
    } catch (err) {
        next(err)
    }
}

const unassignFromGroup = async (req, res, next) => {
    try {
        const { error } = assignTeacherSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const result = await employeesService.unassignFromGroup(req.params.id, req.crecheId, req.body.groupId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.deleted'),
            data: result
        })
    } catch (err) {
        next(err)
    }
}

const deleteEmployee = async (req, res, next) => {
    try {
        await employeesService.deleteEmployee(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.deleted')
        })
    } catch (err) {
        next(err)
    }
}

const restoreEmployee = async (req, res, next) => {
    try {
        await employeesService.restoreEmployee(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('employee.updated')
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    addContract,
    recordAbsence,
    generatePayslip,
    assignToGroup,
    unassignFromGroup,
    deleteEmployee,
    restoreEmployee
}