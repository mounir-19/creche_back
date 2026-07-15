const documentsService = require('./documents.service')
const {
    enrollmentCertificateSchema,
    payslipPdfSchema,
    contractPdfSchema,
    reportCardSchema,
    workCertificateSchema
} = require('./documents.validation')
const { AppError } = require('../../common/errors/AppError')

const generateEnrollmentCertificate = async (req, res, next) => {
    try {
        const { error } = enrollmentCertificateSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')

        generatePdfAsync(req.user.id, 'enrollment-certificate', () =>
            documentsService.generateEnrollmentCertificate(
                req.body.childId,
                req.crecheId,
                req.t
            )
        )

        res.status(200).json({
            success: true,
            message: req.t('document.generated')
        })
    } catch (err) {
        next(err)
    }
}

const generatePayslipPdf = async (req, res, next) => {
    try {
        const { error } = payslipPdfSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')

        generatePdfAsync(req.user.id, 'payslip', () =>
            documentsService.generatePayslipPdf(
                req.body.payslipId,
                req.crecheId,
                req.t
            )
        )

        res.status(200).json({
            success: true,
            message: req.t('document.generated')
        })
    } catch (err) {
        next(err)
    }
}

const generateContractPdf = async (req, res, next) => {
    try {
        const { error } = contractPdfSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')

        generatePdfAsync(req.user.id, 'contract', () =>
            documentsService.generateContractPdf(
                req.body.contractId,
                req.crecheId,
                req.t
            )
        )

        res.status(200).json({
            success: true,
            message: req.t('document.generated')
        })
    } catch (err) {
        next(err)
    }
}

const generateReportCard = async (req, res, next) => {
    try {
        const { error } = reportCardSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')

        generatePdfAsync(req.user.id, 'report-card', () =>
            documentsService.generateReportCard(
                req.body.childId,
                req.body.period,
                req.crecheId,
                req.t
            )
        )

        res.status(200).json({
            success: true,
            message: req.t('document.generated')
        })
    } catch (err) {
        next(err)
    }
}

const generateWorkCertificate = async (req, res, next) => {
    try {
        const { error } = workCertificateSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { generatePdfAsync } = require('../../common/helpers/pdfQueue')

        generatePdfAsync(req.user.id, 'work-certificate', () =>
            documentsService.generateWorkCertificate(
                req.body.employeeId,
                req.crecheId,
                req.t
            )
        )

        res.status(200).json({
            success: true,
            message: req.t('document.generated')
        })
    } catch (err) {
        next(err)
    }
}

const uploadDocument = async (req, res, next) => {
    try {
        const result = await documentsService.uploadDocument(
            req.file,
            req.params.folder || 'general',
            req.t
        )

        res.status(200).json({
            success: true,
            message: req.t('document.generated'),
            data: result
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    generateEnrollmentCertificate,
    generatePayslipPdf,
    generateContractPdf,
    generateReportCard,
    generateWorkCertificate,
    uploadDocument
}