const express = require('express')
const router = express.Router()
const {
    getAbsencesByChild,
    recordAbsence,
    bulkRecordAbsence,
    deleteAbsence
} = require('./absences.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)

router.get('/child/:childId', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getAbsencesByChild)
router.post('/', authorize(ROLES.ENSEIGNANTE), recordAbsence)
router.post('/bulk', authorize(ROLES.ENSEIGNANTE), bulkRecordAbsence)
router.delete('/:id', authorize(ROLES.RESPONSABLE), deleteAbsence)

module.exports = router