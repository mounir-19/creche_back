const authService = require('./auth.service')
const { loginSchema, refreshSchema, changePasswordSchema, resetPasswordSchema } = require('./auth.validation')
const { AppError } = require('../../common/errors/AppError')

const login = async (req, res, next) => {
    try {
        const { error } = loginSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { email, password } = req.body
        const result = await authService.login(email, password, req.t)

        res.status(200).json({
            success: true,
            message: req.t('auth.login_success'),
            data: result
        })
    } catch (err) {
        next(err)
    }
}

const refresh = async (req, res, next) => {
    try {
        const { error } = refreshSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { refreshToken } = req.body
        const result = await authService.refresh(refreshToken, req.t)

        res.status(200).json({
            success: true,
            data: result
        })
    } catch (err) {
        next(err)
    }
}

const logout = async (req, res, next) => {
    try {
        const { error } = refreshSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const { refreshToken } = req.body
        await authService.logout(refreshToken, req.t)

        res.status(200).json({
            success: true,
            message: req.t('auth.logout_success')
        })
    } catch (err) {
        next(err)
    }
}

const getMe = async (req, res, next) => {
    try {
        const user = await authService.getMe(req.user.id)

        res.status(200).json({
            success: true,
            data: user
        })
    } catch (err) {
        next(err)
    }
}

const changePassword = async (req, res, next) => {
    try {
        const { error } = changePasswordSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        await authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword, req.t)

        res.status(200).json({
            success: true,
            message: req.t('auth.password_changed')
        })
    } catch (err) {
        next(err)
    }
}

const resetPassword = async (req, res, next) => {
    try {
        const { error } = resetPasswordSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        await authService.resetPassword(req.body.userId, req.body.newPassword, req.user, req.t)

        res.status(200).json({
            success: true,
            message: req.t('auth.password_changed')
        })
    } catch (err) {
        next(err)
    }
}

module.exports = { login, refresh, logout, getMe, changePassword, resetPassword }