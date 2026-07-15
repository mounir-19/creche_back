const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')

const getEvaluationsByChild = async (childId, crecheId, query, t) => {
    const child = await prisma.child.findUnique({ where: { id: childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const where = {
        childId,
        crecheId,
        ...(query.period && { period: query.period })
    }

    const evaluations = await prisma.evaluation.findMany({
        where,
        orderBy: { createdAt: 'desc' }
    })

    return evaluations
}

const getEvaluationsByGroup = async (groupId, crecheId, query, t) => {
    const group = await prisma.group.findUnique({
        where: { id: groupId },
        include: { class: true }
    })

    if (!group || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    const where = {
        crecheId,
        period: query.period,
        child: {
            groupAssignment: { groupId }
        }
    }

    const evaluations = await prisma.evaluation.findMany({
        where,
        include: {
            child: {
                select: {
                    id: true,
                    firstName: true,
                    lastName: true
                }
            }
        },
        orderBy: { createdAt: 'desc' }
    })

    return evaluations
}

const createEvaluation = async (crecheId, data, t) => {
    const child = await prisma.child.findUnique({ where: { id: data.childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const evaluation = await prisma.evaluation.create({
        data: {
            childId: data.childId,
            crecheId,
            period: data.period,
            criteria: data.criteria,
            score: data.score || null,
            comment: data.comment || null
        }
    })

    return evaluation
}

const updateEvaluation = async (id, crecheId, data, t) => {
    const evaluation = await prisma.evaluation.findUnique({ where: { id } })

    if (!evaluation || evaluation.crecheId !== crecheId) {
        throw new AppError(t('evaluation.not_found'), 404)
    }

    const updated = await prisma.evaluation.update({
        where: { id },
        data
    })

    return updated
}

const deleteEvaluation = async (id, crecheId, t) => {
    const evaluation = await prisma.evaluation.findUnique({ where: { id } })

    if (!evaluation || evaluation.crecheId !== crecheId) {
        throw new AppError(t('evaluation.not_found'), 404)
    }

    await prisma.evaluation.delete({ where: { id } })
}

module.exports = {
    getEvaluationsByChild,
    getEvaluationsByGroup,
    createEvaluation,
    updateEvaluation,
    deleteEvaluation
}