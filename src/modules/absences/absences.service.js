const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')
const { startOfMonth, endOfMonth } = require('../../common/helpers/dateUtils')

const getAbsencesByChild = async (childId, crecheId, query, t) => {
    const child = await prisma.child.findUnique({ where: { id: childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const { skip, take, page, limit } = paginate(query)

    const month = query.month ? new Date(query.month) : null
    const where = {
        childId,
        crecheId,
        ...(month && {
            date: {
                gte: startOfMonth(month),
                lte: endOfMonth(month)
            }
        })
    }

    const [absences, total] = await Promise.all([
        prisma.childAbsence.findMany({
            where,
            skip,
            take,
            orderBy: { date: 'desc' }
        }),
        prisma.childAbsence.count({ where })
    ])

    return paginatedResponse(absences, total, page, limit)
}

const recordAbsence = async (crecheId, data, userId, t) => {
    const child = await prisma.child.findUnique({ where: { id: data.childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const existing = await prisma.childAbsence.findFirst({
        where: {
            childId: data.childId,
            date: new Date(data.date)
        }
    })

    if (existing) {
        return existing
    }

    const absence = await prisma.childAbsence.create({
        data: {
            childId: data.childId,
            crecheId,
            date: new Date(data.date)
        }
    })

    await checkAbsenceThreshold(data.childId, crecheId, userId, t)

    return absence
}

const bulkRecordAbsence = async (crecheId, data, userId, t) => {
    const group = await prisma.group.findUnique({
        where: { id: data.groupId },
        include: { class: true }
    })

    if (!group || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    const date = new Date(data.date)

    const absences = await prisma.$transaction(
        data.absentChildIds.map(childId =>
            prisma.childAbsence.upsert({
                where: {
                    childId_date: { childId, date }
                },
                update: {},
                create: { childId, crecheId, date }
            })
        )
    )

    const settings = await prisma.crecheSettings.findUnique({ where: { crecheId } })
    const threshold = settings?.absenceThreshold || 12

    const absenceCounts = await prisma.childAbsence.groupBy({
        by: ['childId'],
        where: { childId: { in: data.absentChildIds }, crecheId },
        _count: { id: true }
    })

    const overThreshold = absenceCounts.filter(a => a._count.id >= threshold)

    if (overThreshold.length > 0) {
        const responsable = await prisma.user.findFirst({
            where: { crecheId, role: 'RESPONSABLE' }
        })

        if (responsable) {
            const childIds = overThreshold.map(a => a.childId)
            const children = await prisma.child.findMany({
                where: { id: { in: childIds } },
                select: { id: true, firstName: true, lastName: true }
            })

            const childMap = {}
            children.forEach(c => { childMap[c.id] = c })

            const notifications = overThreshold.map(a => ({
                userId: responsable.id,
                crecheId,
                type: 'ABSENCE_THRESHOLD',
                title: "Seuil d'absences atteint",
                message: `L'enfant ${childMap[a.childId]?.firstName} ${childMap[a.childId]?.lastName} a atteint ${a._count.id} absences.`
            }))

            await prisma.notification.createMany({ data: notifications })
        }
    }

    return absences
}

const checkAbsenceThreshold = async (childId, crecheId, userId, t) => {
    const settings = await prisma.crecheSettings.findUnique({ where: { crecheId } })
    const threshold = settings?.absenceThreshold || 12

    const absenceCount = await prisma.childAbsence.count({
        where: { childId, crecheId }
    })

    if (absenceCount >= threshold) {
        const child = await prisma.child.findUnique({
            where: { id: childId },
            select: { firstName: true, lastName: true }
        })

        const responsable = await prisma.user.findFirst({
            where: { crecheId, role: 'RESPONSABLE' }
        })

        if (responsable) {
            await prisma.notification.create({
                data: {
                    userId: responsable.id,
                    crecheId,
                    type: 'ABSENCE_THRESHOLD',
                    title: `Seuil d'absences atteint`,
                    message: `L'enfant ${child.firstName} ${child.lastName} a atteint ${absenceCount} absences.`
                }
            })
        }
    }
}

const deleteAbsence = async (id, crecheId, t) => {
    const absence = await prisma.childAbsence.findUnique({ where: { id } })

    if (!absence || absence.crecheId !== crecheId) {
        throw new AppError(t('absence.not_found'), 404)
    }

    await prisma.childAbsence.delete({ where: { id } })
}

module.exports = {
    getAbsencesByChild,
    recordAbsence,
    bulkRecordAbsence,
    deleteAbsence
}