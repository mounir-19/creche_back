const express = require('express')
const router = express.Router()
const {
    getEvaluationsByChild,
    getEvaluationsByGroup,
    createEvaluation,
    updateEvaluation,
    deleteEvaluation
} = require('./evaluations.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)

router.get('/child/:childId', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getEvaluationsByChild)
router.get('/group/:groupId', authorize(ROLES.RESPONSABLE, ROLES.ENSEIGNANTE), getEvaluationsByGroup)
router.post('/', authorize(ROLES.ENSEIGNANTE), createEvaluation)
router.patch('/:id', authorize(ROLES.ENSEIGNANTE), updateEvaluation)
router.delete('/:id', authorize(ROLES.RESPONSABLE), deleteEvaluation)

module.exports = router