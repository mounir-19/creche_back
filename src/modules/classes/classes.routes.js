const express = require('express')
const router = express.Router()
const {
    getAllClasses,
    getClassById,
    createClass,
    updateClass,
    checkAndSplitGroup,
    deleteClass
} = require('./classes.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)

router.get('/', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getAllClasses)
router.get('/:id', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getClassById)
router.post('/', authorize(ROLES.RESPONSABLE), createClass)
router.patch('/:id', authorize(ROLES.RESPONSABLE), updateClass)
router.post('/:id/split', authorize(ROLES.RESPONSABLE), checkAndSplitGroup)
router.delete('/:id', authorize(ROLES.RESPONSABLE), deleteClass)

module.exports = router