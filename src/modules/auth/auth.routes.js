const express = require('express')
const router = express.Router()
const { login, refresh, logout, getMe, changePassword, resetPassword } = require('./auth.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { ROLES } = require('../../common/constants/roles')

// const authLimiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 10 })

router.post('/login',/* authLimiter, */ login)
router.post('/refresh', /* authLimiter, */ refresh)
router.post('/logout', logout)
router.get('/me', authenticate, getMe)
router.post('/change-password', authenticate, changePassword)
router.post('/reset-password', authenticate, authorize(ROLES.ADMIN, ROLES.RESPONSABLE), resetPassword)
 
module.exports = router