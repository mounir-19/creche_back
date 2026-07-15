const bcrypt = require('bcryptjs')
const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')

const getAllCreches = async (query) => {
    const { skip, take, page, limit } = paginate(query)

    const [creches, total] = await Promise.all([
        prisma.creche.findMany({
            where: { deletedAt: null },
            skip,
            take,
            select: {
                id: true,
                name: true,
                address: true,
                phone: true,
                logo: true,
                isActive: true,
                createdAt: true,
                _count: {
                    select: {
                        children: true,
                        employees: true
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.creche.count({ where: { deletedAt: null } })
    ])

    return paginatedResponse(creches, total, page, limit)
}

const getCrecheById = async (id, t) => {
    const creche = await prisma.creche.findUnique({
        where: { id },
        include: {
            settings: true,
            _count: {
                select: {
                    children: true,
                    employees: true,
                    classes: true
                }
            }
        }
    })

    if (!creche || creche.deletedAt) {
        throw new AppError(t('creche.not_found'), 404)
    }

    return creche
}

const createCreche = async (data, t) => {
    const existingUser = await prisma.user.findUnique({
        where: { email: data.responsable.email }
    })

    if (existingUser) {
        throw new AppError(t('auth.email_taken'), 409)
    }

    const hashedPassword = await bcrypt.hash(data.responsable.password, 12)

    const result = await prisma.$transaction(async (tx) => {
        const creche = await tx.creche.create({
            data: {
                name: data.name,
                address: data.address,
                phone: data.phone,
                logo: data.logo || null
            }
        })

        const responsable = await tx.user.create({
            data: {
                name: data.responsable.name,
                email: data.responsable.email,
                password: hashedPassword,
                phone: data.responsable.phone,
                role: 'RESPONSABLE',
                crecheId: creche.id
            },
            select: {
                id: true,
                name: true,
                email: true,
                phone: true,
                role: true,
                crecheId: true
            }
        })

        return { creche, responsable }
    })

    return result
}

const updateCreche = async (id, data, t) => {
    const creche = await prisma.creche.findUnique({ where: { id } })

    if (!creche || creche.deletedAt) {
        throw new AppError(t('creche.not_found'), 404)
    }

    const updated = await prisma.creche.update({
        where: { id },
        data
    })

    return updated
}

const activateCreche = async (id, t) => {
    const creche = await prisma.creche.findUnique({ where: { id } })

    if (!creche || creche.deletedAt) {
        throw new AppError(t('creche.not_found'), 404)
    }

    const updated = await prisma.creche.update({
        where: { id },
        data: { isActive: true }
    })

    return updated
}

const deactivateCreche = async (id, t) => {
    const creche = await prisma.creche.findUnique({ where: { id } })

    if (!creche || creche.deletedAt) {
        throw new AppError(t('creche.not_found'), 404)
    }

    const updated = await prisma.creche.update({
        where: { id },
        data: { isActive: false }
    })

    return updated
}

const assignResponsable = async (crecheId, userId, t) => {
    const creche = await prisma.creche.findUnique({ where: { id: crecheId } })

    if (!creche || creche.deletedAt) {
        throw new AppError(t('creche.not_found'), 404)
    }

    const newResponsable = await prisma.user.findUnique({ where: { id: userId } })

    if (!newResponsable || newResponsable.role !== 'RESPONSABLE') {
        throw new AppError(t('auth.forbidden'), 403)
    }

    const result = await prisma.$transaction(async (tx) => {
        const oldResponsable = await tx.user.findFirst({
            where: { crecheId, role: 'RESPONSABLE', id: { not: userId } }
        })

        if (oldResponsable) {
            await tx.user.update({
                where: { id: oldResponsable.id },
                data: { crecheId: null, isActive: false }
            })

            await tx.refreshToken.deleteMany({
                where: { userId: oldResponsable.id }
            })
        }

        const updated = await tx.user.update({
            where: { id: userId },
            data: { crecheId, isActive: true },
            select: {
                id: true,
                name: true,
                email: true,
                role: true,
                crecheId: true,
                isActive: true
            }
        })

        return updated
    })

    return result
}

const restoreResponsable = async (userId, t) => {
    const user = await prisma.user.findUnique({ where: { id: userId } })

    if (!user || user.role !== 'RESPONSABLE') {
        throw new AppError(t('general.not_found'), 404)
    }

    if (user.isActive) {
        return user
    }

    const updated = await prisma.user.update({
        where: { id: userId },
        data: { isActive: true },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            crecheId: true,
            isActive: true
        }
    })

    return updated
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