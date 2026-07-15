const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')

const getAllChildren = async (crecheId, query) => {
    const { skip, take, page, limit } = paginate(query)

    const where = {
        crecheId,
        deletedAt: null,
        ...(query.groupId && { groupAssignment: { groupId: query.groupId } }),
        ...(query.isActive !== undefined && { isActive: query.isActive === 'true' }),
        ...(query.dossierStatus && { dossierStatus: query.dossierStatus })
    }

    const [children, total] = await Promise.all([
        prisma.child.findMany({
            where,
            skip,
            take,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                dateOfBirth: true,
                gender: true,
                lunchOption: true,
                dossierStatus: true,
                isActive: true,
                createdAt: true,
                groupAssignment: {
                    select: {
                        group: {
                            select: {
                                id: true,
                                name: true,
                                class: { select: { id: true, name: true } }
                            }
                        }
                    }
                }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.child.count({ where })
    ])

    return paginatedResponse(children, total, page, limit)
}

const getChildById = async (id, crecheId, t, all = false) => {
    const child = await prisma.child.findUnique({
        where: { id },
        include: {
            parents: true,
            documents: true,
            groupAssignment: {
                include: {
                    group: {
                        include: {
                            class: true
                        }
                    }
                }
            },
            absences: {
                orderBy: { date: 'desc' },
                take: all ? undefined : 10
            },
            payments: {
                orderBy: { dueDate: 'desc' },
                take: all ? undefined : 12
            },
            evaluations: {
                orderBy: { createdAt: 'desc' },
                take: all ? undefined : 20
            }
        }
    })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    return child
}

const createChild = async (crecheId, data, t, options = {}) => {
    const group = await prisma.group.findUnique({
        where: { id: data.groupId },
        include: {
            _count: { select: { assignments: true } },
            class: { include: { creche: true } }
        }
    })

    if (!group || group.class.creche.id !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    if (group._count.assignments >= group.maxCapacity) {
        throw new AppError(t('group.full'), 400)
    }

    const settings = await prisma.crecheSettings.findUnique({ where: { crecheId } })
    const monthlyFee = settings?.monthlyFee || 0
    const registrationFee = settings?.registrationFee || 0

    const child = await prisma.$transaction(async (tx) => {
        const newChild = await tx.child.create({
            data: {
                crecheId,
                firstName: data.firstName,
                lastName: data.lastName,
                dateOfBirth: new Date(data.dateOfBirth),
                gender: data.gender,
                lunchOption: data.lunchOption || 'HOME',
                dossierStatus: 'INCOMPLET',
                parents: {
                    create: data.parents
                },
                documents: data.documents ? {
                    create: data.documents
                } : undefined
            }
        })

        await tx.groupAssignment.create({
            data: {
                childId: newChild.id,
                groupId: data.groupId
            }
        })

        const allProvided = data.documents?.every(d => d.isProvided)
        if (allProvided && data.documents?.length > 0) {
            await tx.child.update({
                where: { id: newChild.id },
                data: { dossierStatus: 'COMPLET' }
            })
        }

        if (monthlyFee > 0 && data.startMonth) {
            const months = data.months || 1
            const startDate = new Date(data.startMonth)
            const paymentData = []

            if (registrationFee > 0) {
                paymentData.push({
                    childId: newChild.id,
                    crecheId,
                    amountDue: registrationFee,
                    dueDate: startDate
                })
            }

            for (let i = 0; i < months; i++) {
                const dueDate = new Date(startDate)
                dueDate.setMonth(dueDate.getMonth() + i)
                paymentData.push({
                    childId: newChild.id,
                    crecheId,
                    amountDue: monthlyFee,
                    dueDate
                })
            }

            await tx.payment.createMany({ data: paymentData })
        }

        return tx.child.findUnique({
            where: { id: newChild.id },
            include: { parents: true, documents: true, groupAssignment: true, payments: true }
        })
    })

    if (options.pdf) {
        const { generateEnrollmentCertificate } = require('../documents/documents.service')
        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')
        generatePdfAsync(options.userId, 'enrollment-certificate', () =>
            generateEnrollmentCertificate(child.id, crecheId, t)
        )
    }

    return child
}

const updateChild = async (id, crecheId, data, t) => {
    const child = await prisma.child.findUnique({ where: { id } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const updated = await prisma.child.update({
        where: { id },
        data
    })

    return updated
}

const exitChild = async (id, crecheId, exitReason, t) => {
    const child = await prisma.child.findUnique({ where: { id } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    if (!child.isActive) {
        throw new AppError(t('child.already_exited'), 400)
    }

    const updated = await prisma.child.update({
        where: { id },
        data: {
            isActive: false,
            exitReason,
            exitDate: new Date()
        }
    })

    return updated
}

const updateDocumentStatus = async (childId, documentId, crecheId, isProvided, t) => {
    const child = await prisma.child.findUnique({ where: { id: childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const document = await prisma.childDocument.update({
        where: { id: documentId },
        data: { isProvided }
    })

    const allDocs = await prisma.childDocument.findMany({ where: { childId } })
    const allProvided = allDocs.every(d => d.isProvided)

    await prisma.child.update({
        where: { id: childId },
        data: { dossierStatus: allProvided ? 'COMPLET' : 'INCOMPLET' }
    })

    return document
}

const restoreChild = async (id, crecheId, t) => {
    const child = await prisma.child.findUnique({ where: { id } })

    if (!child || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    if (child.isActive && !child.deletedAt) {
        throw new AppError(t('child.not_found'), 400)
    }

    const updated = await prisma.child.update({
        where: { id },
        data: {
            isActive: true,
            deletedAt: null
        }
    })

    return updated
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