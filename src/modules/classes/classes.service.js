const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')

const getAllClasses = async (crecheId, query) => {
    const { skip, take, page, limit } = paginate(query)

    const where = {
        crecheId,
        deletedAt: null,
        ...(query.isActive !== undefined && { isActive: query.isActive === 'true' })
    }

    const [classes, total] = await Promise.all([
        prisma.class.findMany({
            where,
            skip,
            take,
            select: {
                id: true,
                name: true,
                minAge: true,
                maxAge: true,
                maxCapacity: true,
                isActive: true,
                createdAt: true,
                _count: {
                    select: { groups: true }
                },
                groups: {
                    where: { deletedAt: null },
                    select: {
                        id: true,
                        name: true,
                        maxCapacity: true,
                        _count: {
                            select: { assignments: true }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.class.count({ where })
    ])

    return paginatedResponse(classes, total, page, limit)
}

const getClassById = async (id, crecheId, t) => {
    const cls = await prisma.class.findUnique({
        where: { id },
        include: {
            groups: {
                where: { deletedAt: null },
                include: {
                    assignments: {
                        include: {
                            child: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true,
                                    dateOfBirth: true,
                                    lunchOption: true,
                                    dossierStatus: true
                                }
                            }
                        }
                    },
                    teacherAssignments: {
                        where: { endedAt: null },
                        include: {
                            employee: {
                                select: {
                                    id: true,
                                    firstName: true,
                                    lastName: true
                                }
                            }
                        }
                    }
                }
            }
        }
    })

    if (!cls || cls.deletedAt || cls.crecheId !== crecheId) {
        throw new AppError(t('class.not_found'), 404)
    }

    return cls
}

const createClass = async (crecheId, data, t) => {
    const settings = await prisma.crecheSettings.findUnique({ where: { crecheId } })
    const threshold = settings?.groupSizeThreshold || 20

    const cls = await prisma.$transaction(async (tx) => {
        const newClass = await tx.class.create({
            data: {
                crecheId,
                name: data.name,
                minAge: data.minAge,
                maxAge: data.maxAge,
                maxCapacity: data.maxCapacity
            }
        })

        await tx.group.create({
            data: {
                classId: newClass.id,
                name: 'Groupe A',
                maxCapacity: threshold
            }
        })

        return tx.class.findUnique({
            where: { id: newClass.id },
            include: { groups: true }
        })
    })

    return cls
}

const updateClass = async (id, crecheId, data, t) => {
    const cls = await prisma.class.findUnique({ where: { id } })

    if (!cls || cls.deletedAt || cls.crecheId !== crecheId) {
        throw new AppError(t('class.not_found'), 404)
    }

    const updated = await prisma.class.update({
        where: { id },
        data
    })

    return updated
}

const checkAndSplitGroup = async (classId, crecheId, t) => {
    const cls = await prisma.class.findUnique({
        where: { id: classId },
        include: {
            groups: {
                where: { deletedAt: null },
                include: { _count: { select: { assignments: true } } }
            }
        }
    })

    if (!cls || cls.crecheId !== crecheId) {
        throw new AppError(t('class.not_found'), 404)
    }

    const settings = await prisma.crecheSettings.findUnique({ where: { crecheId } })
    const threshold = settings?.groupSizeThreshold || 20

    const fullGroups = cls.groups.filter(g => g._count.assignments >= threshold)

    if (fullGroups.length === 0) {
        return { message: t('class.not_found'), split: false }
    }

    const existingCount = cls.groups.length
    const nextLetter = String.fromCharCode(65 + existingCount)

    const newGroup = await prisma.group.create({
        data: {
            classId,
            name: `Groupe ${nextLetter}`,
            maxCapacity: threshold
        }
    })

    return { newGroup, split: true, message: t('class.full') }
}

const deleteClass = async (id, crecheId, t) => {
    const cls = await prisma.class.findUnique({
        where: { id },
        include: {
            groups: {
                include: {
                    _count: { select: { assignments: true } }
                }
            }
        }
    })

    if (!cls || cls.deletedAt || cls.crecheId !== crecheId) {
        throw new AppError(t('class.not_found'), 404)
    }

    const hasChildren = cls.groups.some(g => g._count.assignments > 0)
    if (hasChildren) {
        throw new AppError(t('class.has_children'), 400)
    }

    await prisma.class.update({
        where: { id },
        data: { deletedAt: new Date(), isActive: false }
    })
}

module.exports = {
    getAllClasses,
    getClassById,
    createClass,
    updateClass,
    checkAndSplitGroup,
    deleteClass
}