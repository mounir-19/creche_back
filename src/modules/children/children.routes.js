const express = require('express')
const router = express.Router()
const {
    getAllChildren,
    getChildById,
    createChild,
    updateChild,
    exitChild,
    updateDocumentStatus,
    restoreChild
} = require('./children.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)

router.get('/', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getAllChildren)
router.get('/:id', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getChildById)
router.post('/', authorize(ROLES.RESPONSABLE), createChild)
router.patch('/:id', authorize(ROLES.RESPONSABLE), updateChild)
router.patch('/:id/exit', authorize(ROLES.RESPONSABLE), exitChild)
router.patch('/:id/documents/:documentId', authorize(ROLES.RESPONSABLE), updateDocumentStatus)
router.patch('/:id/restore', authorize(ROLES.RESPONSABLE), restoreChild)

module.exports = router