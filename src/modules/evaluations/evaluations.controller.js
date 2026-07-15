const evaluationsService = require('./evaluations.service')
const { createEvaluationSchema, updateEvaluationSchema } = require('./evaluations.validation')
const { AppError } = require('../../common/errors/AppError')

const getEvaluationsByChild = async (req, res, next) => {
    try {
        const evaluations = await evaluationsService.getEvaluationsByChild(
            req.params.childId,
            req.crecheId,
            req.query,
            req.t
        )

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: evaluations
        })
    } catch (err) {
        next(err)
    }
}

const getEvaluationsByGroup = async (req, res, next) => {
    try {
        const evaluations = await evaluationsService.getEvaluationsByGroup(
            req.params.groupId,
            req.crecheId,
            req.query,
            req.t
        )

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: evaluations
        })
    } catch (err) {
        next(err)
    }
}

const createEvaluation = async (req, res, next) => {
    try {
        const { error } = createEvaluationSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const evaluation = await evaluationsService.createEvaluation(req.crecheId, req.body, req.t)

        res.status(201).json({
            success: true,
            message: req.t('evaluation.created'),
            data: evaluation
        })
    } catch (err) {
        next(err)
    }
}

const updateEvaluation = async (req, res, next) => {
    try {
        const { error } = updateEvaluationSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const evaluation = await evaluationsService.updateEvaluation(req.params.id, req.crecheId, req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('evaluation.updated'),
            data: evaluation
        })
    } catch (err) {
        next(err)
    }
}

const deleteEvaluation = async (req, res, next) => {
    try {
        await evaluationsService.deleteEvaluation(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.deleted')
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getEvaluationsByChild,
    getEvaluationsByGroup,
    createEvaluation,
    updateEvaluation,
    deleteEvaluation
}