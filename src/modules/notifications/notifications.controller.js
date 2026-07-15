const notificationsService = require('./notifications.service')
const { createNotificationSchema } = require('./notifications.validation')
const { AppError } = require('../../common/errors/AppError')

const getNotifications = async (req, res, next) => {
    try {
        const result = await notificationsService.getNotifications(req.user.id, req.query)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            ...result
        })
    } catch (err) {
        next(err)
    }
}

const markAsRead = async (req, res, next) => {
    try {
        const notification = await notificationsService.markAsRead(req.params.id, req.user.id, req.t)

        res.status(200).json({
            success: true,
            message: req.t('notification.marked_read'),
            data: notification
        })
    } catch (err) {
        next(err)
    }
}

const markAllAsRead = async (req, res, next) => {
    try {
        await notificationsService.markAllAsRead(req.user.id)

        res.status(200).json({
            success: true,
            message: req.t('notification.marked_read')
        })
    } catch (err) {
        next(err)
    }
}

const createNotification = async (req, res, next) => {
    try {
        const { error } = createNotificationSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const notification = await notificationsService.createNotification(req.body)

        res.status(201).json({
            success: true,
            message: req.t('general.fetched'),
            data: notification
        })
    } catch (err) {
        next(err)
    }
}

const deleteNotification = async (req, res, next) => {
    try {
        await notificationsService.deleteNotification(req.params.id, req.user.id, req.t)

        res.status(200).json({
            success: true,
            message: req.t('general.deleted')
        })
    } catch (err) {
        next(err)
    }
}

module.exports = {
    getNotifications,
    markAsRead,
    markAllAsRead,
    createNotification,
    deleteNotification
}