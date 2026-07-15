const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')
const { startOfMonth, endOfMonth } = require('../../common/helpers/dateUtils')

const getPaymentsByChild = async (childId, crecheId, t) => {
    const child = await prisma.child.findUnique({ where: { id: childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const payments = await prisma.payment.findMany({
        where: { childId, crecheId },
        orderBy: { dueDate: 'asc' }
    })

    return payments
}

const getDashboard = async (crecheId, query) => {
    const { skip, take, page, limit } = paginate(query)

    const month = query.month ? new Date(query.month) : new Date()
    const start = startOfMonth(month)
    const end = endOfMonth(month)

    const where = {
        crecheId,
        dueDate: { gte: start, lte: end },
        ...(query.isPaid !== undefined && { isPaid: query.isPaid === 'true' }),
        ...(query.classId && {
            child: { groupAssignment: { group: { class: { id: query.classId } } } }
        })
    }

    const [payments, total, totalPaid, totalPending] = await Promise.all([
        prisma.payment.findMany({
            where,
            skip,
            take,
            include: {
                child: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        groupAssignment: {
                            select: {
                                group: { select: { name: true, class: { select: { name: true } } } }
                            }
                        }
                    }
                }
            },
            orderBy: { dueDate: 'asc' }
        }),
        prisma.payment.count({ where }),
        prisma.payment.aggregate({
            where: { crecheId, isPaid: true, dueDate: { gte: start, lte: end } },
            _sum: { amountPaid: true }
        }),
        prisma.payment.aggregate({
            where: { crecheId, isPaid: false, dueDate: { gte: start, lte: end } },
            _sum: { amountDue: true }
        })
    ])

    return {
        ...paginatedResponse(payments, total, page, limit),
        summary: {
            totalCollected: totalPaid._sum.amountPaid || 0,
            totalPending: totalPending._sum.amountDue || 0
        }
    }
}

const createPaymentSchedule = async (crecheId, data, t) => {
    const child = await prisma.child.findUnique({ where: { id: data.childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const payments = await prisma.$transaction(
        data.months.map(month =>
            prisma.payment.create({
                data: {
                    childId: data.childId,
                    crecheId,
                    amountDue: month.amountDue,
                    dueDate: new Date(month.dueDate)
                }
            })
        )
    )

    return payments
}

const recordPayment = async (paymentId, crecheId, data, t) => {
    const payment = await prisma.payment.findUnique({ where: { id: paymentId } })

    if (!payment || payment.crecheId !== crecheId) {
        throw new AppError(t('payment.not_found'), 404)
    }

    if (data.discount && !data.discount.reason) {
        throw new AppError(t('payment.discount_reason_required'), 422)
    }

    let finalAmountDue = payment.amountDue

    if (data.discount) {
        if (data.discount.type === 'PERCENTAGE') {
            if (data.discount.value < 0 || data.discount.value > 100) {
                throw new AppError(t('payment.invalid_discount'), 422)
            }
            finalAmountDue = payment.amountDue - (payment.amountDue * data.discount.value / 100)
        } else {
            if (data.discount.value > payment.amountDue) {
                throw new AppError(t('payment.invalid_discount'), 422)
            }
            finalAmountDue = payment.amountDue - data.discount.value
        }
    }

    const isPaid = data.amountPaid >= finalAmountDue

    const updated = await prisma.payment.update({
        where: { id: paymentId },
        data: {
            amountPaid: data.amountPaid,
            paidAt: data.paidAt || new Date(),
            mode: data.mode,
            chequeRef: data.chequeRef || null,
            isPaid,
            discountType: data.discount?.type || null,
            discountValue: data.discount?.value || null,
            discountReason: data.discount?.reason || null,
            amountDue: finalAmountDue
        }
    })

    return updated
}

const getLatePayments = async (crecheId, query) => {
    const { skip, take, page, limit } = paginate(query)

    const today = new Date()

    const where = {
        crecheId,
        isPaid: false,
        dueDate: { lt: today }
    }
    const [payments, total] = await Promise.all([
        prisma.payment.findMany({
            where,
            skip,
            take,
            include: {
                child: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true
                    }
                }
            },
            orderBy: { dueDate: 'asc' }
        }),
        prisma.payment.count({ where })
    ])
    return paginatedResponse(payments, total, page, limit)
}

module.exports = {
    getPaymentsByChild,
    getDashboard,
    createPaymentSchedule,
    recordPayment,
    getLatePayments
}