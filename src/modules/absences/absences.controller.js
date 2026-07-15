const absencesService = require('./absences.service')
const { recordAbsenceSchema, bulkRecordAbsenceSchema } = require('./absences.validation')
const { AppError } = require('../../common/errors/AppError')

const getAbsencesByChild = async (req, res, next) => {
    try {
        const result = await absencesService.getAbsencesByChild(
            req.params.childId,
            req.crecheId,
            req.query,
            req.t
        )

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const recordAbsence = async (req, res, next) => {
    try {
        const { error } = recordAbsenceSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const absence = await absencesService.recordAbsence(req.crecheId, req.body, req.user.id, req.t)

        res.status(201).json({
            success: true,
            message: req.t('absence.created'),
            data: absence
        })
    } catch (err) {
        next(err)
    }
}

const bulkRecordAbsence = async (req, res, next) => {
    try {
        const { error } = bulkRecordAbsenceSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const absences = await absencesService.bulkRecordAbsence(req.crecheId, req.body, req.user.id, req.t)

        res.status(201).json({
            success: true,
            message: req.t('absence.created'),
            data: absences
        })
    } catch (err) {
        next(err)
    }
}

const deleteAbsence = async (req, res, next) => {
    try {
        await absencesService.deleteAbsence(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.deleted')
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getAbsencesByChild,
    recordAbsence,
    bulkRecordAbsence,
    deleteAbsence
}