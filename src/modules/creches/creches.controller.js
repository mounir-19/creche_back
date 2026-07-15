const crecheService = require('./creches.service')
const { createCrecheSchema, updateCrecheSchema, assignResponsableSchema } = require('./creches.validation')
const { AppError } = require('../../common/errors/AppError')

const getAllCreches = async (req, res, next) => {
    try {
        const result = await crecheService.getAllCreches(req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const getCrecheById = async (req, res, next) => {
    try {
        const creche = await crecheService.getCrecheById(req.params.id, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: creche
        })
    } catch (err) {
        next(err)
    }
}

const createCreche = async (req, res, next) => {
    try {
        const { error } = createCrecheSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const creche = await crecheService.createCreche(req.body, req.t)

        res.status(201).json({
            success: true,
            message: req.t('creche.created'),
            data: creche
        })
    } catch (err) {
        next(err)
    }
}

const updateCreche = async (req, res, next) => {
    try {
        const { error } = updateCrecheSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const creche = await crecheService.updateCreche(req.params.id, req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('creche.updated'),
            data: creche
        })
    } catch (err) {
        next(err)
    }
}

const activateCreche = async (req, res, next) => {
    try {
        const creche = await crecheService.activateCreche(req.params.id, req.t)

        res.status(200).json({
            success: true,
            message: req.t('creche.activated'),
            data: creche
        })
    } catch (err) {
        next(err)
    }
}

const deactivateCreche = async (req, res, next) => {
    try {
        const creche = await crecheService.deactivateCreche(req.params.id, req.t)

        res.status(200).json({
            success: true,
            message: req.t('creche.deactivated'),
            data: creche
        })
    } catch (err) {
        next(err)
    }
}

const assignResponsable = async (req, res, next) => {
    try {
        const { error } = assignResponsableSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const user = await crecheService.assignResponsable(req.params.id, req.body.userId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('creche.updated'),
            data: user
        })
    } catch (err) {
        next(err)
    }
}

const restoreResponsable = async (req, res, next) => {
    try {
        const user = await crecheService.restoreResponsable(req.params.userId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('creche.updated'),
            data: user
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getAllCreches,
    getCrecheById,
    createCreche,
    updateCreche,
    activateCreche,
    deactivateCreche,
    assignResponsable,
    restoreResponsable
}