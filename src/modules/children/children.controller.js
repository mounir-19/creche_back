const childrenService = require('./children.service')
const { createChildSchema, updateChildSchema, exitChildSchema } = require('./children.validation')
const { AppError } = require('../../common/errors/AppError')

const getAllChildren = async (req, res, next) => {
    try {
        const result = await childrenService.getAllChildren(req.crecheId, req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const getChildById = async (req, res, next) => {
    try {
        const all = req.query.all === 'true'
        const child = await childrenService.getChildById(req.params.id, req.crecheId, req.t, all)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: child
        })
    } catch (err) {
        next(err)
    }
}

const createChild = async (req, res, next) => {
    try {
        const { error } = createChildSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const options = { pdf: req.query.pdf === 'true', userId: req.user.id }
        const child = await childrenService.createChild(req.crecheId, req.body, req.t, options)

        res.status(201).json({
            success: true,
            message: req.t('child.created'),
            data: child
        })
    } catch (err) {
        next(err)
    }
}

const updateChild = async (req, res, next) => {
    try {
        const { error } = updateChildSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const child = await childrenService.updateChild(req.params.id, req.crecheId, req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('child.updated'),
            data: child
        })
    } catch (err) {
        next(err)
    }
}

const exitChild = async (req, res, next) => {
    try {
        const { error } = exitChildSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const child = await childrenService.exitChild(req.params.id, req.crecheId, req.body.exitReason, req.t)

        res.status(200).json({
            success: true,
            message: req.t('child.exited'),
            data: child
        })
    } catch (err) {
        next(err)
    }
}

const updateDocumentStatus = async (req, res, next) => {
    try {
        const document = await childrenService.updateDocumentStatus(
            req.params.id,
            req.params.documentId,
            req.crecheId,
            req.body.isProvided,
            req.t
        )

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: document
        })
    } catch (err) {
        next(err)
    }
}

const restoreChild = async (req, res, next) => {
    try {
        const child = await childrenService.restoreChild(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('child.updated'),
            data: child
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getAllChildren,
    getChildById,
    createChild,
    updateChild,
    exitChild,
    updateDocumentStatus,
    restoreChild
}