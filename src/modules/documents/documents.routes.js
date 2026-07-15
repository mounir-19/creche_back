const express = require('express')
const router = express.Router()
const {
    generateEnrollmentCertificate,
    generatePayslipPdf,
    generateContractPdf,
    generateReportCard,
    generateWorkCertificate,
    uploadDocument
} = require('./documents.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { upload } = require('../../common/helpers/fileUpload')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)
router.use(authorize(ROLES.RESPONSABLE))

router.post('/enrollment-certificate', generateEnrollmentCertificate)
router.post('/payslip', generatePayslipPdf)
router.post('/contract', generateContractPdf)
router.post('/report-card', generateReportCard)
router.post('/work-certificate', generateWorkCertificate)
router.post('/upload/:folder', upload.single('file'), uploadDocument)

module.exports = router