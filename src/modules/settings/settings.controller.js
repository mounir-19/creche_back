const settingsService = require('./settings.service')
const { updateSettingsSchema } = require('./settings.validation')
const { AppError } = require('../../common/errors/AppError')

const getSettings = async (req, res, next) => {
    try {
        const settings = await settingsService.getSettings(req.crecheId)

        res.status(200).json({
            success: true,
            message: req.t('general.fetched'),
            data: settings
        })
    } catch (err) {
        next(err)
    }
}

const updateSettings = async (req, res, next) => {
    try {
        const { error } = updateSettingsSchema.validate(req.body)
        if (error) throw new AppError(error.details[0].message, 422)

        const settings = await settingsService.updateSettings(req.crecheId, req.body)

        res.status(200).json({
            success: true,
            message: req.t('settings.updated'),
            data: settings
        })
    } catch (err) {
        next(err)
    }
}

module.exports = { getSettings, updateSettings }