const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')

const getGroupById = async (id, crecheId, t) => {
    const group = await prisma.group.findUnique({
        where: { id },
        include: {
            class: true,
            assignments: {
                include: {
                    child: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            dateOfBirth: true,
                            gender: true,
                            lunchOption: true,
                            dossierStatus: true,
                            isActive: true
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
                            lastName: true,
                            specialty: true
                        }
                    }
                }
            }
        }
    })

    if (!group || group.deletedAt || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    return group
}

const createGroup = async (crecheId, data, t) => {
    const cls = await prisma.class.findUnique({ where: { id: data.classId } })

    if (!cls || cls.deletedAt || cls.crecheId !== crecheId) {
        throw new AppError(t('class.not_found'), 404)
    }

    const group = await prisma.group.create({
        data: {
            classId: data.classId,
            name: data.name,
            maxCapacity: data.maxCapacity
        }
    })

    return group
}

const updateGroup = async (id, crecheId, data, t) => {
    const group = await prisma.group.findUnique({
        where: { id },
        include: { class: true }
    })

    if (!group || group.deletedAt || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    const updated = await prisma.group.update({
        where: { id },
        data
    })

    return updated
}

const assignChild = async (groupId, childId, crecheId, t) => {
    const group = await prisma.group.findUnique({
        where: { id: groupId },
        include: {
            class: {
                include: {
                    groups: {
                        where: { deletedAt: null },
                        orderBy: { createdAt: 'asc' }
                    }
                }
            },
            _count: { select: { assignments: true } }
        }
    })

    if (!group || group.deletedAt || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    const child = await prisma.child.findUnique({ where: { id: childId } })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    let targetGroupId = groupId
    let autoCreated = false

    if (group._count.assignments >= group.maxCapacity) {
        const existingCount = group.class.groups.length
        const nextLetter = String.fromCharCode(65 + existingCount)

        const newGroup = await prisma.group.create({
            data: {
                classId: group.classId,
                name: `Groupe ${nextLetter}`,
                maxCapacity: group.maxCapacity
            }
        })

        targetGroupId = newGroup.id
        autoCreated = true
    }

    const existing = await prisma.groupAssignment.findUnique({ where: { childId } })

    let assignment
    if (existing) {
        assignment = await prisma.groupAssignment.update({
            where: { childId },
            data: { groupId: targetGroupId }
        })
    } else {
        assignment = await prisma.groupAssignment.create({
            data: { childId, groupId: targetGroupId }
        })
    }

    return { assignment, autoCreated, groupId: targetGroupId }
}

const removeChild = async (groupId, childId, crecheId, t) => {
    const group = await prisma.group.findUnique({
        where: { id: groupId },
        include: { class: true }
    })

    if (!group || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    const assignment = await prisma.groupAssignment.findUnique({ where: { childId } })

    if (!assignment || assignment.groupId !== groupId) {
        throw new AppError(t('child.not_found'), 404)
    }

    await prisma.groupAssignment.delete({ where: { childId } })
}

const changeTeacher = async (groupId, employeeId, crecheId, t) => {
    const group = await prisma.group.findUnique({
        where: { id: groupId },
        include: { class: true }
    })

    if (!group || group.deletedAt || group.class.crecheId !== crecheId) {
        throw new AppError(t('group.not_found'), 404)
    }

    const newTeacher = await prisma.employee.findUnique({ where: { id: employeeId } })

    if (!newTeacher || newTeacher.deletedAt || newTeacher.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const result = await prisma.$transaction(async (tx) => {
        const oldAssignment = await tx.teacherAssignment.findFirst({
            where: { groupId, endedAt: null, employeeId: { not: employeeId } },
            include: { employee: { include: { creche: true } } }
        })

        if (oldAssignment) {
            await tx.teacherAssignment.update({
                where: { id: oldAssignment.id },
                data: { endedAt: new Date() }
            })

            const oldTeacherUser = await tx.user.findFirst({
                where: { email: oldAssignment.employee.email }
            })

            if (oldTeacherUser) {
                await tx.user.update({
                    where: { id: oldTeacherUser.id },
                    data: { isActive: false }
                })

                await tx.refreshToken.deleteMany({
                    where: { userId: oldTeacherUser.id }
                })
            }
        }

        const newAssignment = await tx.teacherAssignment.create({
            data: { employeeId, groupId }
        })

        const newTeacherUser = await tx.user.findFirst({
            where: { email: newTeacher.email }
        })

        if (newTeacherUser) {
            await tx.user.update({
                where: { id: newTeacherUser.id },
                data: { isActive: true }
            })
        }

        return newAssignment
    })

    return result
}

module.exports = {
    getGroupById,
    createGroup,
    updateGroup,
    assignChild,
    removeChild,
    changeTeacher
}