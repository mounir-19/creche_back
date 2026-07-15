const express = require('express')
const router = express.Router()
const {
    getGroupById,
    createGroup,
    updateGroup,
    assignChild,
    removeChild,
    changeTeacher
} = require('./groups.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)

router.get('/:id', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getGroupById)
router.post('/', authorize(ROLES.RESPONSABLE), createGroup)
router.patch('/:id', authorize(ROLES.RESPONSABLE), updateGroup)
router.patch('/:id/assign', assignChild)
router.delete('/:id/children/:childId', authorize(ROLES.RESPONSABLE), removeChild)
router.patch('/:id/teacher', authorize(ROLES.RESPONSABLE), changeTeacher)

module.exports = router