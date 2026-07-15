const express = require('express')
const router = express.Router()
const {
    getDashboard,
    getPaymentsByChild,
    createPaymentSchedule,
    recordPayment,
    getLatePayments
} = require('./payments.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)
router.use(authorize(ROLES.RESPONSABLE))

router.get('/dashboard', getDashboard)
router.get('/late', getLatePayments)
router.get('/child/:childId', getPaymentsByChild)
router.post('/schedule', createPaymentSchedule)
router.patch('/:id', recordPayment)

module.exports = router