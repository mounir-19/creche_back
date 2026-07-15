const classesService = require('./classes.service')
const { createClassSchema, updateClassSchema } = require('./classes.validation')
const { AppError } = require('../../common/errors/AppError')

const getAllClasses = async (req, res, next) => {
    try {
        const result = await classesService.getAllClasses(req.crecheId, req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const getClassById = async (req, res, next) => {
    try {
        const cls = await classesService.getClassById(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: cls
        })
    } catch (err) {
        next(err)
    }
}

const createClass = async (req, res, next) => {
    try {
        const { error } = createClassSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const cls = await classesService.createClass(req.crecheId, req.body, req.t)

        res.status(201).json({
            success: true,
            message: req.t('class.created'),
            data: cls
        })
    } catch (err) {
        next(err)
    }
}

const updateClass = async (req, res, next) => {
    try {
        const { error } = updateClassSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const cls = await classesService.updateClass(req.params.id, req.crecheId, req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('class.updated'),
            data: cls
        })
    } catch (err) {
        next(err)
    }
}

const checkAndSplitGroup = async (req, res, next) => {
    try {
        const result = await classesService.checkAndSplitGroup(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: result.message,
            data: result
        })
    } catch (err) {
        next(err)
    }
}

const deleteClass = async (req, res, next) => {
    try {
        await classesService.deleteClass(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.deleted')
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getAllClasses,
    getClassById,
    createClass,
    updateClass,
    checkAndSplitGroup,
    deleteClass
}