const PDFDocument = require('pdfkit')
const { prisma } = require('../../prisma/client')
const { AppError } = require('../../common/errors/AppError')
const { uploadFile } = require('../../config/storage')
const { v4: uuidv4 } = require('uuid')

const generatePdfBuffer = (buildFn) => {
    return new Promise((resolve, reject) => {
        const doc = new PDFDocument({ margin: 50 })
        const chunks = []

        doc.on('data', chunk => chunks.push(chunk))
        doc.on('end', () => resolve(Buffer.concat(chunks)))
        doc.on('error', reject)

        buildFn(doc)
        doc.end()
    })
}

const generateEnrollmentCertificate = async (childId, crecheId, t) => {
    const child = await prisma.child.findUnique({
        where: { id: childId },
        include: {
            creche: true,
            parents: true
        }
    })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const buffer = await generatePdfBuffer((doc) => {
        doc.fontSize(18).font('Helvetica-Bold').text(child.creche.name, { align: 'center' })
        doc.moveDown()
        doc.fontSize(14).font('Helvetica-Bold').text('ATTESTATION D\'INSCRIPTION', { align: 'center' })
        doc.moveDown()
        doc.fontSize(11).font('Helvetica')
        doc.text(`Nous attestons que l'enfant :`)
        doc.moveDown(0.5)
        doc.font('Helvetica-Bold').text(`${child.firstName} ${child.lastName}`)
        doc.font('Helvetica').text(`Date de naissance : ${new Date(child.dateOfBirth).toLocaleDateString('fr-DZ')}`)
        doc.moveDown()
        doc.text(`Est régulièrement inscrit(e) à ${child.creche.name} depuis le ${new Date(child.createdAt).toLocaleDateString('fr-DZ')}.`)
        doc.moveDown(2)
        doc.text(`Fait à ${child.creche.address}, le ${new Date().toLocaleDateString('fr-DZ')}`)
        doc.moveDown(3)
        doc.text('Signature et cachet de la crèche :', { align: 'right' })
    })

    const filename = `certificates/enrollment_${childId}_${uuidv4()}.pdf`
    const url = await uploadFile(buffer, filename, 'application/pdf')

    return { url, filename }
}

const generatePayslipPdf = async (payslipId, crecheId, t) => {
    const payslip = await prisma.payslip.findUnique({
        where: { id: payslipId },
        include: {
            employee: {
                include: {
                    creche: true,
                    contracts: { orderBy: { startDate: 'desc' }, take: 1 }
                }
            }
        }
    })

    if (!payslip || payslip.employee.crecheId !== crecheId) {
        throw new AppError(t('document.not_found'), 404)
    }

    const { employee } = payslip
    const contract = employee.contracts[0]

    const buffer = await generatePdfBuffer((doc) => {
        doc.fontSize(18).font('Helvetica-Bold').text(employee.creche.name, { align: 'center' })
        doc.moveDown()
        doc.fontSize(14).font('Helvetica-Bold').text('FICHE DE PAIE', { align: 'center' })
        doc.moveDown()
        doc.fontSize(11).font('Helvetica')
        doc.text(`Employé : ${employee.firstName} ${employee.lastName}`)
        doc.text(`Poste : ${contract?.position || 'N/A'}`)
        doc.text(`Période : ${payslip.period}`)
        doc.moveDown()
        doc.font('Helvetica-Bold').text('Détails du salaire :')
        doc.font('Helvetica')
        doc.text(`Salaire brut : ${payslip.grossSalary.toFixed(2)} DA`)
        doc.text(`Déductions (absences) : -${payslip.deductions.toFixed(2)} DA`)
        doc.text(`Primes : +${payslip.bonuses.toFixed(2)} DA`)
        doc.moveDown(0.5)
        doc.font('Helvetica-Bold').text(`Salaire net : ${payslip.netSalary.toFixed(2)} DA`)
        doc.moveDown(2)
        doc.font('Helvetica').text(`Fait le ${new Date().toLocaleDateString('fr-DZ')}`)
        doc.moveDown(3)
        doc.text('Signature du responsable :', { align: 'right' })
    })

    const filename = `payslips/payslip_${payslipId}_${uuidv4()}.pdf`
    const url = await uploadFile(buffer, filename, 'application/pdf')

    await prisma.payslip.update({
        where: { id: payslipId },
        data: { fileUrl: url }
    })

    return { url, filename }
}

const generateContractPdf = async (contractId, crecheId, t) => {
    const contract = await prisma.contract.findUnique({
        where: { id: contractId },
        include: {
            employee: {
                include: { creche: true }
            }
        }
    })

    if (!contract || contract.employee.crecheId !== crecheId) {
        throw new AppError(t('document.not_found'), 404)
    }

    const { employee } = contract

    const buffer = await generatePdfBuffer((doc) => {
        doc.fontSize(18).font('Helvetica-Bold').text(employee.creche.name, { align: 'center' })
        doc.moveDown()
        doc.fontSize(14).font('Helvetica-Bold').text('CONTRAT DE TRAVAIL', { align: 'center' })
        doc.moveDown()
        doc.fontSize(11).font('Helvetica')
        doc.text(`Entre : ${employee.creche.name}, sise à ${employee.creche.address}`)
        doc.text(`Et : ${employee.firstName} ${employee.lastName}`)
        doc.moveDown()
        doc.font('Helvetica-Bold').text('Conditions du contrat :')
        doc.font('Helvetica')
        doc.text(`Type : ${contract.type}`)
        doc.text(`Poste : ${contract.position}`)
        doc.text(`Salaire de base : ${contract.baseSalary.toFixed(2)} DA`)
        doc.text(`Date de début : ${new Date(contract.startDate).toLocaleDateString('fr-DZ')}`)
        if (contract.endDate) {
            doc.text(`Date de fin : ${new Date(contract.endDate).toLocaleDateString('fr-DZ')}`)
        }
        if (contract.clauses) {
            doc.moveDown()
            doc.font('Helvetica-Bold').text('Clauses spécifiques :')
            doc.font('Helvetica').text(contract.clauses)
        }
        doc.moveDown(3)
        doc.text('Signature employé :', { continued: true }).text('Signature employeur :', { align: 'right' })
    })

    const filename = `contracts/contract_${contractId}_${uuidv4()}.pdf`
    const url = await uploadFile(buffer, filename, 'application/pdf')

    await prisma.contract.update({
        where: { id: contractId },
        data: { fileUrl: url }
    })

    return { url, filename }
}

const generateReportCard = async (childId, period, crecheId, t) => {
    const child = await prisma.child.findUnique({
        where: { id: childId },
        include: {
            creche: true,
            evaluations: {
                where: { period, crecheId }
            }
        }
    })

    if (!child || child.deletedAt || child.crecheId !== crecheId) {
        throw new AppError(t('child.not_found'), 404)
    }

    const buffer = await generatePdfBuffer((doc) => {
        doc.fontSize(18).font('Helvetica-Bold').text(child.creche.name, { align: 'center' })
        doc.moveDown()
        doc.fontSize(14).font('Helvetica-Bold').text('BULLETIN D\'ÉVALUATION', { align: 'center' })
        doc.moveDown()
        doc.fontSize(11).font('Helvetica')
        doc.text(`Enfant : ${child.firstName} ${child.lastName}`)
        doc.text(`Période : ${period}`)
        doc.moveDown()
        doc.font('Helvetica-Bold').text('Évaluations :')
        doc.moveDown(0.5)

        if (child.evaluations.length === 0) {
            doc.font('Helvetica').text('Aucune évaluation pour cette période.')
        } else {
            child.evaluations.forEach(ev => {
                doc.font('Helvetica-Bold').text(`${ev.criteria} :`, { continued: true })
                doc.font('Helvetica').text(` ${ev.score || 'N/A'}`)
                if (ev.comment) {
                    doc.text(`   → ${ev.comment}`)
                }
                doc.moveDown(0.3)
            })
        }

        doc.moveDown(2)
        doc.text(`Fait le ${new Date().toLocaleDateString('fr-DZ')}`)
        doc.moveDown(3)
        doc.text('Signature du responsable :', { align: 'right' })
    })

    const filename = `reportcards/reportcard_${childId}_${period}_${uuidv4()}.pdf`
    const url = await uploadFile(buffer, filename, 'application/pdf')

    return { url, filename }
}

const generateWorkCertificate = async (employeeId, crecheId, t) => {
    const employee = await prisma.employee.findUnique({
        where: { id: employeeId },
        include: {
            creche: true,
            contracts: { orderBy: { startDate: 'desc' }, take: 1 }
        }
    })

    if (!employee || employee.deletedAt || employee.crecheId !== crecheId) {
        throw new AppError(t('employee.not_found'), 404)
    }

    const contract = employee.contracts[0]

    const buffer = await generatePdfBuffer((doc) => {
        doc.fontSize(18).font('Helvetica-Bold').text(employee.creche.name, { align: 'center' })
        doc.moveDown()
        doc.fontSize(14).font('Helvetica-Bold').text('ATTESTATION DE TRAVAIL', { align: 'center' })
        doc.moveDown()
        doc.fontSize(11).font('Helvetica')
        doc.text(`Nous attestons que :`)
        doc.moveDown(0.5)
        doc.font('Helvetica-Bold').text(`${employee.firstName} ${employee.lastName}`)
        doc.font('Helvetica')
        doc.text(`Occupe le poste de : ${contract?.position || 'N/A'}`)
        doc.text(`Au sein de ${employee.creche.name} depuis le ${new Date(contract?.startDate).toLocaleDateString('fr-DZ')}.`)
        doc.moveDown(2)
        doc.text(`Fait à ${employee.creche.address}, le ${new Date().toLocaleDateString('fr-DZ')}`)
        doc.moveDown(3)
        doc.text('Signature et cachet de la crèche :', { align: 'right' })
    })

    const filename = `certificates/work_${employeeId}_${uuidv4()}.pdf`
    const url = await uploadFile(buffer, filename, 'application/pdf')

    return { url, filename }
}

const uploadDocument = async (file, folder, t) => {
    if (!file) {
        throw new AppError(t('document.not_found'), 400)
    }

    const filename = `${folder}/${uuidv4()}_${file.originalname}`
    const url = await uploadFile(file.buffer, filename, file.mimetype)

    return { url, filename }
}

module.exports = {
    generateEnrollmentCertificate,
    generatePayslipPdf,
    generateContractPdf,
    generateReportCard,
    generateWorkCertificate,
    uploadDocument
}