const express = require('express')
const router = express.Router()
const {
    getDashboard,
    getFinancialDashboard,
    getAllCharges,
    createCharge,
    updateCharge,
    getNetworkChildren,
    getNetworkEmployees,
    addBonus,
    getReports
} = require('./admin.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(authorize(ROLES.ADMIN))

router.get('/dashboard', getDashboard)
router.get('/financial', getFinancialDashboard)
router.get('/reports', getReports)
router.get('/charges', getAllCharges)
router.post('/charges', createCharge)
router.patch('/charges/:id', updateCharge)
router.get('/children', getNetworkChildren)
router.get('/employees', getNetworkEmployees)
router.post('/bonus', addBonus)

module.exports = router