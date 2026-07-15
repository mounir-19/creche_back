const bcrypt = require('bcryptjs')
const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { paginate, paginatedResponse } = require('../../common/helpers/pagination')
const { diffInDays } = require('../../common/helpers/dateUtils')

const getAllEmployees = async (crecheId, query) => {
    const { skip, take, page, limit } = paginate(query)

    const where = {
        crecheId,
        deletedAt: null,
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
                specialty: true,
                isActive: true,
                createdAt: true,
                contracts: {
                    orderBy: { startDate: 'desc' },
                    take: 1,
                    select: {
                        id: true,
                        type: true,
                        position: true,
                        baseSalary: true,
                        startDate: true,
                        endDate: true
                    }
                },
                teacherAssignments: {
                    where: { endedAt: null },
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
        prisma.employee.count({ where })
    ])

    return paginatedResponse(employees, total, page, limit)
}

const getEmployeeById = async (id, crecheId, t, all = false) => {
    const employee = await prisma.employee.findUnique({
        where: { id },
        include: {
            contracts: {
                orderBy: { startDate: 'desc' },
                take: all ? undefined : 5
            },
            absences: {
                orderBy: { startDate: 'desc' },
                take: all ? undefined : 20
            },
            payslips: {
                orderBy: { createdAt: 'desc' },
                take: all ? undefined : 12
            },
            teacherAssignments: {
                where: { endedAt: null },
                include: {
                    group: {
                        include: { class: true }
                    }
                }
            }
        }
    })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    return employee
}

const createEmployee = async (crecheId, data, t) => {
    const existingUser = await prisma.user.findUnique({ where: { email: data.email } })
    if (existingUser) {
        throw new AppError(t('auth.email_taken'), 409)
    }

    const hashedPassword = await bcrypt.hash(data.password, 12)

    const employee = await prisma.$transaction(async (tx) => {
        const newEmployee = await tx.employee.create({
            data: {
                crecheId,
                firstName: data.firstName,
                lastName: data.lastName,
                phone: data.phone,
                email: data.email,
                specialty: data.specialty || null
            }
        })

        await tx.user.create({
            data: {
                name: `${data.firstName} ${data.lastName}`,
                email: data.email,
                password: hashedPassword,
                phone: data.phone,
                role: 'ENSEIGNANTE',
                crecheId
            }
        })

        await tx.contract.create({
            data: {
                employeeId: newEmployee.id,
                type: data.contract.type,
                position: data.contract.position,
                baseSalary: data.contract.baseSalary,
                startDate: new Date(data.contract.startDate),
                endDate: data.contract.endDate ? new Date(data.contract.endDate) : null,
                clauses: data.contract.clauses || null
            }
        })

        return tx.employee.findUnique({
            where: { id: newEmployee.id },
            include: { contracts: true }
        })
    })

    if (data.groupId) {
        const group = await prisma.group.findUnique({
            where: { id: data.groupId },
            include: { class: true }
        })
        if (group && group.class.crecheId === crecheId) {
            await prisma.teacherAssignment.create({
                data: { employeeId: employee.id, groupId: data.groupId }
            })
        }
    }

    return employee
}

const updateEmployee = async (id, crecheId, data, t) => {
    const employee = await prisma.employee.findUnique({ where: { id } })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const updated = await prisma.employee.update({
        where: { id },
        data
    })

    return updated
}

const addContract = async (employeeId, crecheId, data, t, options = {}) => {
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const contract = await prisma.contract.create({
        data: {
            employeeId,
            type: data.type,
            position: data.position,
            baseSalary: data.baseSalary,
            startDate: new Date(data.startDate),
            endDate: data.endDate ? new Date(data.endDate) : null,
            clauses: data.clauses || null
        }
    })

    if (options.pdf) {
        const { generateContractPdf } = require('../documents/documents.service')
        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')
        generatePdfAsync(options.userId, 'contract', () =>
            generateContractPdf(contract.id, crecheId, t)
        )
    }

    return contract
}

const recordAbsence = async (employeeId, crecheId, data, t) => {
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const absence = await prisma.employeeAbsence.create({
        data: {
            employeeId,
            type: data.type,
            startDate: new Date(data.startDate),
            endDate: new Date(data.endDate),
            justification: data.justification || null
        }
    })

    return absence
}

const generatePayslip = async (employeeId, crecheId, data, t, options = {}) => {
    const employee = await prisma.employee.findUnique({
        where: { id: employeeId },
        include: {
            contracts: {
                orderBy: { startDate: 'desc' },
                take: 1
            },
            absences: {
                where: {
                    startDate: { gte: new Date(data.period + '-01') },
                    endDate: { lte: new Date(new Date(data.period + '-01').getFullYear(), new Date(data.period + '-01').getMonth() + 1, 0) }
                }
            }
        }
    })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const activeContract = employee.contracts[0]
    if (!activeContract) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const totalAbsenceDays = employee.absences.reduce((acc, absence) => {
        return acc + diffInDays(absence.startDate, absence.endDate)
    }, 0)

    const dailyRate = activeContract.baseSalary / 30
    const deductions = totalAbsenceDays * dailyRate
    const bonuses = data.bonuses || 0
    const netSalary = activeContract.baseSalary - deductions + bonuses

    const payslip = await prisma.payslip.create({
        data: {
            employeeId,
            period: data.period,
            grossSalary: activeContract.baseSalary,
            deductions,
            bonuses,
            netSalary
        }
    })

    if (options.pdf) {
        const { generatePayslipPdf } = require('../documents/documents.service')
        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')
        generatePdfAsync(options.userId, 'payslip', () =>
            generatePayslipPdf(payslip.id, crecheId, t)
        )
    }

    return payslip
}

const assignToGroup = async (employeeId, crecheId, groupId, t) => {
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const group = await prisma.group.findUnique({
        where: { id: groupId },
        include: { class: true }
    })

    if (!group || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    const existing = await prisma.teacherAssignment.findFirst({
        where: { employeeId, groupId, endedAt: null }
    })

    if (existing) {
        return existing
    }

    const assignment = await prisma.teacherAssignment.create({
        data: { employeeId, groupId }
    })

    return assignment
}

const unassignFromGroup = async (employeeId, crecheId, groupId, t) => {
    const employee = await prisma.employee.findUnique({ where: { id: employeeId } })

    if (!employee || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const assignment = await prisma.teacherAssignment.findFirst({
        where: { employeeId, groupId, endedAt: null }
    })

    if (!assignment) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const updated = await prisma.teacherAssignment.update({
        where: { id: assignment.id },
        data: { endedAt: new Date() }
    })

    return updated
}

const checkAndUpdateContractStatus = async () => {
    const today = new Date()

    await prisma.employee.updateMany({
        where: {
            isActive: true,
            contracts: {
                some: {
                    type: 'CDD',
                    endDate: { lte: today }
                }
            }
        },
        data: { isActive: false }
    })
}

const deleteEmployee = async (id, crecheId, t) => {
    const employee = await prisma.employee.findUnique({ where: { id } })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    await prisma.$transaction(async (tx) => {
        await tx.employee.update({
            where: { id },
            data: { deletedAt: new Date(), isActive: false }
        })

        await tx.teacherAssignment.updateMany({
            where: { employeeId: id, endedAt: null },
            data: { endedAt: new Date() }
        })

        const user = await tx.user.findFirst({ where: { email: employee.email } })
        if (user) {
            await tx.user.update({
                where: { id: user.id },
                data: { isActive: false }
            })
            await tx.refreshToken.deleteMany({ where: { userId: user.id } })
        }
    })
}

const restoreEmployee = async (id, crecheId, t) => {
    const employee = await prisma.employee.findUnique({ where: { id } })

    if (!employee || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    if (!employee.deletedAt) {
        throw new AppError(t('employee.not_found'), 400)
    }

    await prisma.$transaction(async (tx) => {
        await tx.employee.update({
            where: { id },
            data: { deletedAt: null, isActive: true }
        })

        const user = await tx.user.findFirst({ where: { email: employee.email } })
        if (user) {
            await tx.user.update({
                where: { id: user.id },
                data: { isActive: true }
            })
        }
    })
}

module.exports = {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    addContract,
    recordAbsence,
    generatePayslip,
    assignToGroup,
    unassignFromGroup,
    checkAndUpdateContractStatus,
    deleteEmployee,
    restoreEmployee
}