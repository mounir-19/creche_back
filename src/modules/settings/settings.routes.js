const express = require('express')
const router = express.Router()
const { getSettings, updateSettings } = require('./settings.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)
router.use(authorize(ROLES.RESPONSABLE))

router.get('/', getSettings)
router.patch('/', updateSettings)

module.exports = router