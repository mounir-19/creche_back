const express = require('express')
const router = express.Router()
const {
    getNotifications,
    markAsRead,
    markAllAsRead,
    createNotification,
    deleteNotification
} = require('./notifications.controller')
const { authenticate } = require('../../middlewares/auth.middleware')
const { authorize } = require('../../middlewares/role.middleware')
const { ROLES } = require('../../common/constants/roles')

router.use(authenticate)

router.get('/', getNotifications)
router.patch('/read-all', markAllAsRead)
router.patch('/:id/read', markAsRead)
router.delete('/:id', deleteNotification)
router.post('/', authorize(ROLES.ADMIN), createNotification)

module.exports = router