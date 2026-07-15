const express = require('express')
const router = express.Router()
const {
    getAllEmployees,
    getEmployeeById,
    createEmployee,
    updateEmployee,
    addContract,
    recordAbsence,
    generatePayslip,
    assignToGroup,
    unassignFromGroup,
    deleteEmployee,
    restoreEmployee
} = require('./employees.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { enforceTenant } = require('../../middlewares/tenant.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)
router.use(enforceTenant)
router.use(authorize(ROLES.RESPONSABLE))

router.get('/', getAllEmployees)
router.get('/:id', getEmployeeById)
router.post('/', createEmployee)
router.patch('/:id', updateEmployee)
router.post('/:id/contracts', addContract)
router.post('/:id/absences', recordAbsence)
router.post('/:id/payslips', generatePayslip)
router.patch('/:id/assign-group', assignToGroup)
router.patch('/:id/unassign-group', unassignFromGroup)
router.delete('/:id', deleteEmployee)
router.patch('/:id/restore', restoreEmployee)

module.exports = router