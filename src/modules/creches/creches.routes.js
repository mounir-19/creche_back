const express = require('express')
const router = express.Router()
const {
    getAllCreches,
    getCrecheById,
    createCreche,
    updateCreche,
    activateCreche,
    deactivateCreche,
    assignResponsable,
    restoreResponsable
} = require('./creches.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(authorize(ROLES.ADMIN))

router.get('/', getAllCreches)
router.get('/:id', getCrecheById)
router.post('/', createCreche)
router.patch('/:id', updateCreche)
router.patch('/:id/activate', activateCreche)
router.patch('/:id/deactivate', deactivateCreche)
router.patch('/:id/assign-responsable', assignResponsable)
router.patch('/responsable/:userId/restore', restoreResponsable)

module.exports = router