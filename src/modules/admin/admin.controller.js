const adminService = require('./admin.service')
const { createChargeSchema, updateChargeSchema, addBonusSchema } = require('./admin.validation')
const { AppError } = require('../../common/errors/AppError')

const getDashboard = async (req, res, next) => {
    try {
        const data = await adminService.getDashboard()

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data
        })
    } catch (err) {
        next(err)
    }
}

const getFinancialDashboard = async (req, res, next) => {
    try {
        const data = await adminService.getFinancialDashboard(req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data
        })
    } catch (err) {
        next(err)
    }
}

const getAllCharges = async (req, res, next) => {
    try {
        const result = await adminService.getAllCharges(req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const createCharge = async (req, res, next) => {
    try {
        const { error } = createChargeSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const charge = await adminService.createCharge(req.body)

        res.status(201).json({
            success: true,
            message: req.t('general.fetched'),
            data: charge
        })
    } catch (err) {
        next(err)
    }
}

const updateCharge = async (req, res, next) => {
    try {
        const { error } = updateChargeSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const charge = await adminService.updateCharge(req.params.id, req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: charge
        })
    } catch (err) {
        next(err)
    }
}

const getNetworkChildren = async (req, res, next) => {
    try {
        const result = await adminService.getNetworkChildren(req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const getNetworkEmployees = async (req, res, next) => {
    try {
        const result = await adminService.getNetworkEmployees(req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const addBonus = async (req, res, next) => {
    try {
        const { error } = addBonusSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const payslip = await adminService.addBonus(req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('document.generated'),
            data: payslip
        })
    } catch (err) {
        next(err)
    }
}

const getReports = async (req, res, next) => {
    try {
        const data = await adminService.getReports(req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getDashboard,
    getFinancialDashboard,
    getAllCharges,
    createCharge,
    updateCharge,
    getNetworkChildren,
    getNetworkEmployees,
    addBonus,
    getReports
}