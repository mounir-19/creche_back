const { prisma } = require('../../prisma/client')
const { emitToUser } = require('../../config/socket')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')
const { addDays } = require('../../common/helpers/dateUtils')

const getNotifications = async (userId, query) => {
    const { skip, take, page, limit } = paginate(query)

    const where = {
        userId,
        ...(query.isRead !== undefined && { isRead: query.isRead === 'true' }),
        ...(query.type && { type: query.type })
    }

    const [notifications, total] = await Promise.all([
        prisma.notification.findMany({
            where,
            skip,
            take,
            orderBy: { createdAt: 'desc' }
        }),
        prisma.notification.count({ where })
    ])

    return paginatedResponse(notifications, total, page, limit)
}

const markAsRead = async (id, userId, t) => {
    const notification = await prisma.notification.findUnique({ where: { id } })

    if (!notification || notification.userId !== userId) {
        throw new AppError(t('notification.not_found'), 404)
    }

    const updated = await prisma.notification.update({
        where: { id },
        data: { isRead: true }
    })

    return updated
}

const markAllAsRead = async (userId) => {
    await prisma.notification.updateMany({
        where: { userId, isRead: false },
        data: { isRead: true }
    })
}

const createNotification = async (data) => {
    const notification = await prisma.notification.create({
        data: {
            userId: data.userId,
            crecheId: data.crecheId || null,
            type: data.type,
            title: data.title,
            message: data.message
        }
    })

    emitToUser(data.userId, 'notification:new', notification)

    return notification
}

const deleteNotification = async (id, userId, t) => {
    const notification = await prisma.notification.findUnique({ where: { id } })

    if (!notification || notification.userId !== userId) {
        throw new AppError(t('notification.not_found'), 404)
    }

    await prisma.notification.delete({ where: { id } })
}

const triggerPaymentReminders = async () => {
    const creches = await prisma.creche.findMany({
        where: { isActive: true, deletedAt: null },
        include: { settings: true }
    })

    const crecheIds = creches.map(c => c.id)

    const [allResponsables, allExistingNotifications] = await Promise.all([
        prisma.user.findMany({
            where: { crecheId: { in: crecheIds }, role: 'RESPONSABLE', isActive: true },
            select: { id: true, crecheId: true }
        }),
        prisma.notification.findMany({
            where: { type: 'PAYMENT_LATE', userId: { in: [] } },
            select: { message: true, userId: true }
        })
    ])

    const responsableMap = {}
    allResponsables.forEach(r => { responsableMap[r.crecheId] = r })

    for (const creche of creches) {
        const responsable = responsableMap[creche.id]
        if (!responsable) continue

        const reminderDays = creche.settings?.paymentReminderDays || 5
        const thresholdDate = addDays(new Date(), reminderDays)

        const latePayments = await prisma.payment.findMany({
            where: {
                crecheId: creche.id,
                isPaid: false,
                dueDate: { lte: thresholdDate }
            },
            include: {
                child: { select: { firstName: true, lastName: true } }
            }
        })

        if (latePayments.length === 0) continue

        const existingNotifications = await prisma.notification.findMany({
            where: { userId: responsable.id, type: 'PAYMENT_LATE' },
            select: { message: true }
        })

        const existingMessages = new Set(existingNotifications.map(n => n.message))

        const newNotifications = latePayments
            .filter(p => !existingMessages.has(`Paiement en retard pour ${p.child.firstName} ${p.child.lastName} — ID: ${p.id}`))
            .map(p => ({
                userId: responsable.id,
                crecheId: creche.id,
                type: 'PAYMENT_LATE',
                title: 'Paiement en retard',
                message: `Paiement en retard pour ${p.child.firstName} ${p.child.lastName} — ID: ${p.id}`
            }))

        if (newNotifications.length > 0) {
            await prisma.notification.createMany({ data: newNotifications })
        }
    }
}

const triggerContractEndReminders = async () => {
    const inTwoWeeks = addDays(new Date(), 14)

    const expiringContracts = await prisma.contract.findMany({
        where: {
            type: 'CDD',
            endDate: { lte: inTwoWeeks, gte: new Date() }
        },
        include: {
            employee: {
                select: { firstName: true, lastName: true, crecheId: true }
            }
        }
    })

    if (expiringContracts.length === 0) return

    const crecheIds = [...new Set(expiringContracts.map(c => c.employee.crecheId))]

    const responsables = await prisma.user.findMany({
        where: { crecheId: { in: crecheIds }, role: 'RESPONSABLE', isActive: true },
        select: { id: true, crecheId: true }
    })

    const responsableMap = {}
    responsables.forEach(r => { responsableMap[r.crecheId] = r })

    const responsableIds = responsables.map(r => r.id)
    const existingNotifications = await prisma.notification.findMany({
        where: { userId: { in: responsableIds }, type: 'CONTRACT_END' },
        select: { message: true, userId: true }
    })

    const existingSet = new Set(existingNotifications.map(n => n.message))

    const newNotifications = expiringContracts
        .filter(contract => {
            const responsable = responsableMap[contract.employee.crecheId]
            if (!responsable) return false
            const msg = `Le contrat de ${contract.employee.firstName} ${contract.employee.lastName} expire le ${contract.endDate.toLocaleDateString()} — ID: ${contract.id}`
            return !existingSet.has(msg)
        })
        .map(contract => {
            const responsable = responsableMap[contract.employee.crecheId]
            return {
                userId: responsable.id,
                crecheId: contract.employee.crecheId,
                type: 'CONTRACT_END',
                title: 'Fin de contrat imminente',
                message: `Le contrat de ${contract.employee.firstName} ${contract.employee.lastName} expire le ${contract.endDate.toLocaleDateString()} — ID: ${contract.id}`
            }
        })

    if (newNotifications.length > 0) {
        await prisma.notification.createMany({ data: newNotifications })
    }
}

module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    createNotification,
    deleteNotification,
    triggerPaymentReminders,
    triggerContractEndReminders
}