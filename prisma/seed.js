require('dotenv').config()
const { PrismaClient } = require('@prisma/client')
const bcrypt = require('bcryptjs')

const prisma = new PrismaClient()

const seed = async () => {
    console.log('Seeding test data...')

    // ─── ADMIN ───────────────────────────────────────────────
    const existingAdmin = await prisma.user.findUnique({ where: { email: 'admin@creche.dz' } })
    if (!existingAdmin) {
        await prisma.user.create({
            data: {
                name: 'Super Admin',
                email: 'admin@creche.dz',
                password: await bcrypt.hash('admin123', 12),
                role: 'ADMIN',
                phone: '0550000000'
            }
        })
        console.log('✅ Admin created')
    } else {
        console.log('⚠️  Admin already exists')
    }

    // ─── CRECHE ───────────────────────────────────────────────
    let creche = await prisma.creche.findFirst({ where: { name: 'Crèche Les Roses' } })

    if (!creche) {
        creche = await prisma.creche.create({
            data: {
                name: 'Crèche Les Roses',
                address: 'Rue des Fleurs, Mostaganem',
                phone: '0450000001'
            }
        })
        console.log('✅ Creche created')
    } else {
        console.log('⚠️  Creche already exists')
    }

    // ─── RESPONSABLE ─────────────────────────────────────────
    let responsable = await prisma.user.findUnique({ where: { email: 'responsable@creche.dz' } })

    if (!responsable) {
        responsable = await prisma.user.create({
            data: {
                name: 'Amina Benali',
                email: 'responsable@creche.dz',
                password: await bcrypt.hash('resp123', 12),
                role: 'RESPONSABLE',
                phone: '0550000001',
                crecheId: creche.id
            }
        })
        console.log('✅ Responsable created')
    } else {
        console.log('⚠️  Responsable already exists')
    }

    // ─── SETTINGS ────────────────────────────────────────────
    await prisma.crecheSettings.upsert({
        where: { crecheId: creche.id },
        update: {},
        create: {
            crecheId: creche.id,
            registrationFee: 2000,
            monthlyFee: 5000,
            groupSizeThreshold: 20,
            absenceThreshold: 12,
            paymentReminderDays: 5,
            evalPeriodType: 'TRIMESTRE'
        }
    })
    console.log('✅ Settings created')

    // ─── CLASS + GROUP ────────────────────────────────────────
    let cls = await prisma.class.findFirst({ where: { crecheId: creche.id, name: 'Classe 3-4 ans' } })

    if (!cls) {
        cls = await prisma.class.create({
            data: {
                crecheId: creche.id,
                name: 'Classe 3-4 ans',
                minAge: 3,
                maxAge: 4,
                maxCapacity: 20
            }
        })
        console.log('✅ Class created')
    }

    let group = await prisma.group.findFirst({ where: { classId: cls.id, name: 'Groupe A' } })

    if (!group) {
        group = await prisma.group.create({
            data: {
                classId: cls.id,
                name: 'Groupe A',
                maxCapacity: 20
            }
        })
        console.log('✅ Group created')
    }

    // ─── EMPLOYEE (ENSEIGNANTE) ───────────────────────────────
    const existingEmployee = await prisma.employee.findFirst({ where: { email: 'fatima@creche.dz' } })

    if (!existingEmployee) {
        const employee = await prisma.employee.create({
            data: {
                crecheId: creche.id,
                firstName: 'Fatima',
                lastName: 'Zahra',
                phone: '0550000002',
                email: 'fatima@creche.dz',
                specialty: 'Pédagogie'
            }
        })

        await prisma.user.create({
            data: {
                name: 'Fatima Zahra',
                email: 'fatima@creche.dz',
                password: await bcrypt.hash('teacher123', 12),
                role: 'ENSEIGNANTE',
                phone: '0550000002',
                crecheId: creche.id
            }
        })

        await prisma.contract.create({
            data: {
                employeeId: employee.id,
                type: 'CDI',
                position: 'Enseignante',
                baseSalary: 45000,
                startDate: new Date('2026-01-01')
            }
        })

        await prisma.teacherAssignment.create({
            data: {
                employeeId: employee.id,
                groupId: group.id
            }
        })

        console.log('✅ Enseignante created')
    } else {
        console.log('⚠️  Enseignante already exists')
    }

    // ─── CHILDREN ─────────────────────────────────────────────
    const children = [
        { firstName: 'Mohamed', lastName: 'Bensalem', dateOfBirth: '2021-03-10', gender: 'MALE' },
        { firstName: 'Yasmine', lastName: 'Tlemcani', dateOfBirth: '2021-07-22', gender: 'FEMALE' },
        { firstName: 'Amine', lastName: 'Kaci', dateOfBirth: '2021-01-15', gender: 'MALE' }
    ]

    for (const child of children) {
        const existing = await prisma.child.findFirst({
            where: { firstName: child.firstName, lastName: child.lastName, crecheId: creche.id }
        })

        if (!existing) {
            const newChild = await prisma.child.create({
                data: {
                    crecheId: creche.id,
                    firstName: child.firstName,
                    lastName: child.lastName,
                    dateOfBirth: new Date(child.dateOfBirth),
                    gender: child.gender,
                    lunchOption: 'HOME',
                    dossierStatus: 'COMPLET',
                    parents: {
                        create: [{ name: `Parent de ${child.firstName}`, phone: '0550000099' }]
                    },
                    documents: {
                        create: [
                            { type: 'Acte de naissance', isProvided: true },
                            { type: 'Carnet de vaccination', isProvided: true }
                        ]
                    }
                }
            })

            await prisma.groupAssignment.create({
                data: { childId: newChild.id, groupId: group.id }
            })

            await prisma.payment.createMany({
                data: [
                    {
                        childId: newChild.id,
                        crecheId: creche.id,
                        amountDue: 2000,
                        amountPaid: 2000,
                        dueDate: new Date('2026-07-01'),
                        paidAt: new Date('2026-07-01'),
                        mode: 'ESPECES',
                        isPaid: true
                    },
                    {
                        childId: newChild.id,
                        crecheId: creche.id,
                        amountDue: 5000,
                        amountPaid: 5000,
                        dueDate: new Date('2026-07-15'),
                        paidAt: new Date('2026-07-15'),
                        mode: 'ESPECES',
                        isPaid: true
                    },
                    {
                        childId: newChild.id,
                        crecheId: creche.id,
                        amountDue: 5000,
                        dueDate: new Date('2026-08-01'),
                        isPaid: false
                    }
                ]
            })

            console.log(`✅ Child ${child.firstName} ${child.lastName} created`)
        } else {
            console.log(`⚠️  Child ${child.firstName} already exists`)
        }
    }

    // ─── CHARGES ─────────────────────────────────────────────
    const existingCharge = await prisma.charge.findFirst({ where: { crecheId: creche.id } })

    if (!existingCharge) {
        await prisma.charge.createMany({
            data: [
                {
                    crecheId: creche.id,
                    type: 'MONTHLY',
                    category: 'Loyer',
                    amount: 50000,
                    date: new Date('2026-07-01'),
                    paymentMode: 'CHEQUE',
                    isRecurring: true,
                    frequency: 'MONTHLY',
                    nextDueDate: new Date('2026-08-01')
                },
                {
                    crecheId: creche.id,
                    type: 'MONTHLY',
                    category: 'Électricité',
                    amount: 8000,
                    date: new Date('2026-07-05'),
                    paymentMode: 'ESPECES',
                    isRecurring: false
                },
                {
                    crecheId: creche.id,
                    type: 'MONTHLY',
                    category: 'Fournitures',
                    amount: 12000,
                    date: new Date('2026-07-10'),
                    paymentMode: 'ESPECES',
                    isRecurring: false
                }
            ]
        })
        console.log('✅ Charges created')
    } else {
        console.log('⚠️  Charges already exist')
    }

    console.log('\n─────────────────────────────────')
    console.log('Seed complete! Credentials:')
    console.log('Admin:       admin@creche.dz / admin123')
    console.log('Responsable: responsable@creche.dz / resp123')
    console.log('Enseignante: fatima@creche.dz / teacher123')
    console.log('─────────────────────────────────')

    await prisma.$disconnect()
}

seed().catch(async (err) => {
    console.error('Seed failed:', err)
    await prisma.$disconnect()
    process.exit(1)
})