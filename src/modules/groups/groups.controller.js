const groupsService = require('./groups.service')
const { createGroupSchema, updateGroupSchema, assignChildSchema } = require('./groups.validation')
const { AppError } = require('../../common/errors/AppError')
const Joi = require('joi')

const changeTeacherSchema = Joi.object({
    employeeId: Joi.string().uuid().required()
})

const getGroupById = async (req, res, next) => {
    try {
        const group = await groupsService.getGroupById(req.params.id, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: group
        })
    } catch (err) {
        next(err)
    }
}

const createGroup = async (req, res, next) => {
    try {
        const { error } = createGroupSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const group = await groupsService.createGroup(req.crecheId, req.body, req.t)

        res.status(201).json({
            success: true,
            message: req.t('group.created'),
            data: group
        })
    } catch (err) {
        next(err)
    }
}

const updateGroup = async (req, res, next) => {
    try {
        const { error } = updateGroupSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const group = await groupsService.updateGroup(req.params.id, req.crecheId, req.body, req.t)

        res.status(200).json({
            success: true,
            message: req.t('group.updated'),
            data: group
        })
    } catch (err) {
        next(err)
    }
}

const assignChild = async (req, res, next) => {
    try {
        const { error } = assignChildSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const assignment = await groupsService.assignChild(req.params.id, req.body.childId, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: assignment.autoCreated ? req.t('class.full') : req.t('group.updated'),
            data: assignment
        })
    } catch (err) {
        next(err)
    }
}

const removeChild = async (req, res, next) => {
    try {
        await groupsService.removeChild(req.params.id, req.params.childId, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.deleted')
        })
    } catch (err) {
        next(err)
    }
}

const changeTeacher = async (req, res, next) => {
    try {
        const { error } = changeTeacherSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const result = await groupsService.changeTeacher(req.params.id, req.body.employeeId, req.crecheId, req.t)

        res.status(200).json({
            success: true,
            message: req.t('employee.updated'),
            data: result
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getGroupById,
    createGroup,
    updateGroup,
    assignChild,
    removeChild,
    changeTeacher
}