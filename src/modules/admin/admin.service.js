const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')
const { startOfMonth, endOfMonth } = require('../../common/helpers/dateUtils')

const getDashboard = async () => {
    const [
        totalChildren,
        totalEmployees,
        totalCreches,
        crecheStats,
        revenueData,
        chargesData
    ] = await Promise.all([
        prisma.child.count({ where: { isActive: true, deletedAt: null } }),
        prisma.employee.count({ where: { isActive: true, deletedAt: null } }),
        prisma.creche.count({ where: { isActive: true, deletedAt: null } }),
        prisma.creche.findMany({
            where: { isActive: true, deletedAt: null },
            select: {
                id: true,
                name: true,
                _count: {
                    select: {
                        children: { where: { isActive: true } },
                        employees: { where: { isActive: true } },
                        classes: { where: { isActive: true } }
                    }
                }
            }
        }),
        prisma.payment.aggregate({
            where: {
                isPaid: true,
                paidAt: {
                    gte: startOfMonth(new Date()),
                    lte: endOfMonth(new Date())
                }
            },
            _sum: { amountPaid: true }
        }),
        prisma.charge.aggregate({
            where: {
                date: {
                    gte: startOfMonth(new Date()),
                    lte: endOfMonth(new Date())
                }
            },
            _sum: { amount: true }
        })
    ])

    const monthlyRevenue = revenueData._sum.amountPaid || 0
    const monthlyCharges = chargesData._sum.amount || 0

    return {
        totalChildren,
        totalEmployees,
        totalCreches,
        monthlyRevenue,
        monthlyCharges,
        netMargin: monthlyRevenue - monthlyCharges,
        crecheStats
    }
}

const getFinancialDashboard = async (query) => {
    const month = query.month ? new Date(query.month) : new Date()
    const start = startOfMonth(month)
    const end = endOfMonth(month)

    const crecheFilter = query.crecheId ? { crecheId: query.crecheId } : {}

    const [revenueByCreche, chargesByCreche, chargesByCategory] = await Promise.all([
        prisma.payment.groupBy({
            by: ['crecheId'],
            where: { isPaid: true, paidAt: { gte: start, lte: end }, ...crecheFilter },
            _sum: { amountPaid: true }
        }),
        prisma.charge.groupBy({
            by: ['crecheId'],
            where: { date: { gte: start, lte: end }, ...crecheFilter },
            _sum: { amount: true }
        }),
        prisma.charge.groupBy({
            by: ['category'],
            where: { date: { gte: start, lte: end }, ...crecheFilter },
            _sum: { amount: true }
        })
    ])

    const creches = await prisma.creche.findMany({
        where: { deletedAt: null },
        select: { id: true, name: true }
    })

    const crecheMap = {}
    creches.forEach(c => { crecheMap[c.id] = c.name })

    const currentMonth = query.month || new Date().toISOString().slice(0, 7)

    const comparison = revenueByCreche.map(r => {
        const charges = chargesByCreche.find(c => c.crecheId === r.crecheId)
        const revenue = r._sum.amountPaid || 0
        const charge = charges?._sum.amount || 0
        return {
            crecheId: r.crecheId,
            crecheName: crecheMap[r.crecheId],
            month: currentMonth,
            revenue,
            collected: revenue,
            pending: charge,
            charges: charge,
            net: revenue - charge
        }
    })

    return {
        month: currentMonth,
        comparison,
        chargesByCategory
    }
}

const getAllCharges = async (query) => {
    const { skip, take, page, limit } = paginate(query)

    const where = {
        ...(query.crecheId && { crecheId: query.crecheId }),
        ...(query.type && { type: query.type }),
        ...(query.isRecurring !== undefined && { isRecurring: query.isRecurring === 'true' })
    }

    const [charges, total] = await Promise.all([
        prisma.charge.findMany({
            where,
            skip,
            take,
            include: {
                creche: { select: { id: true, name: true } }
            },
            orderBy: { date: 'desc' }
        }),
        prisma.charge.count({ where })
    ])

    return paginatedResponse(charges, total, page, limit)
}

const createCharge = async (data) => {
    const charge = await prisma.charge.create({
        data: {
            crecheId: data.crecheId,
            type: data.type,
            frequency: data.frequency || null,
            category: data.category,
            amount: data.amount,
            date: new Date(data.date),
            chequeRef: data.chequeRef || null,
            paymentMode: data.paymentMode,
            isRecurring: data.isRecurring || false,
            nextDueDate: data.nextDueDate ? new Date(data.nextDueDate) : null
        }
    })

    return charge
}

const updateCharge = async (id, data, t) => {
    const charge = await prisma.charge.findUnique({ where: { id } })

    if (!charge) {
        throw new AppError(t('general.not_found'), 404)
    }

    const updated = await prisma.charge.update({
        where: { id },
        data
    })

    return updated
}

const processRecurringCharges = async () => {
    const today = new Date()

    const dueCharges = await prisma.charge.findMany({
        where: {
            isRecurring: true,
            nextDueDate: { lte: today }
        }
    })

    for (const charge of dueCharges) {
        await prisma.charge.create({
            data: {
                crecheId: charge.crecheId,
                type: charge.type,
                frequency: charge.frequency,
                category: charge.category,
                amount: charge.amount,
                date: today,
                paymentMode: charge.paymentMode,
                isRecurring: false
            }
        })

        let nextDueDate = new Date(charge.nextDueDate)
        if (charge.frequency === 'MONTHLY') nextDueDate.setMonth(nextDueDate.getMonth() + 1)
        else if (charge.frequency === 'QUARTERLY') nextDueDate.setMonth(nextDueDate.getMonth() + 3)
        else if (charge.frequency === 'ANNUAL') nextDueDate.setFullYear(nextDueDate.getFullYear() + 1)

        await prisma.charge.update({
            where: { id: charge.id },
            data: { nextDueDate }
        })
    }
}

const getNetworkChildren = async (query) => {
    const { skip, take, page, limit } = paginate(query)

    const where = {
        deletedAt: null,
        ...(query.crecheId && { crecheId: query.crecheId }),
        ...(query.isActive !== undefined && { isActive: query.isActive === 'true' })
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
                dossierStatus: true,
                isActive: true,
                createdAt: true,
                creche: { select: { id: true, name: true } }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.child.count({ where })
    ])

    return paginatedResponse(children, total, page, limit)
}

const getNetworkEmployees = async (query) => {
    const { skip, take, page, limit } = paginate(query)

    const where = {
        deletedAt: null,
        ...(query.crecheId && { crecheId: query.crecheId }),
        ...(query.isActive !== undefined && { isActive: query.isActive === 'true' })
    }

    const [employees, total] = await Promise.all([
        prisma.employee.findMany({
            where,
            skip,
            take,
            select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                email: true,
                isActive: true,
                creche: { select: { id: true, name: true } },
                contracts: {
                    orderBy: { startDate: 'desc' },
                    take: 1,
                    select: { type: true, position: true, baseSalary: true }
                }
            },
            orderBy: { createdAt: 'desc' }
        }),
        prisma.employee.count({ where })
    ])

    return paginatedResponse(employees, total, page, limit)
}

const addBonus = async (data, t) => {
    const payslip = await prisma.payslip.findFirst({
        where: {
            employeeId: data.employeeId,
            period: data.period
        }
    })

    if (!payslip) {
        throw new AppError(t('general.not_found'), 404)
    }

    const updated = await prisma.payslip.update({
        where: { id: payslip.id },
        data: {
            bonuses: payslip.bonuses + data.amount,
            netSalary: payslip.netSalary + data.amount
        }
    })

    return updated
}

const getReports = async (query) => {
    const month = query.month ? new Date(query.month) : new Date()
    const start = startOfMonth(month)
    const end = endOfMonth(month)

    const crecheFilter = query.crecheId ? { crecheId: query.crecheId } : {}

    const [
        totalChildren,
        activeChildren,
        totalPayments,
        latePayments,
        totalAbsences,
        totalEmployees
    ] = await Promise.all([
        prisma.child.count({ where: { deletedAt: null, ...crecheFilter } }),
        prisma.child.count({ where: { isActive: true, deletedAt: null, ...crecheFilter } }),
        prisma.payment.aggregate({
            where: { isPaid: true, paidAt: { gte: start, lte: end }, ...crecheFilter },
            _sum: { amountPaid: true },
            _count: true
        }),
        prisma.payment.count({
            where: { isPaid: false, dueDate: { lt: new Date() }, ...crecheFilter }
        }),
        prisma.childAbsence.count({
            where: { date: { gte: start, lte: end }, ...crecheFilter }
        }),
        prisma.employee.count({ where: { isActive: true, deletedAt: null, ...crecheFilter } })
    ])

    return {
        period: query.month || new Date().toISOString().slice(0, 7),
        children: { total: totalChildren, active: activeChildren },
        payments: {
            collected: totalPayments._sum.amountPaid || 0,
            count: totalPayments._count,
            late: latePayments
        },
        absences: { total: totalAbsences },
        employees: { active: totalEmployees }
    }
}

module.exports = {
    getDashboard,
    getFinancialDashboard,
    getAllCharges,
    createCharge,
    updateCharge,
    processRecurringCharges,
    getNetworkChildren,
    getNetworkEmployees,
    addBonus,
    getReports
}