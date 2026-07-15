const { emitToUser } = require('../../config/socket')

const generatePdfAsync = async (userId, type, generatorFn) => {
    setImmediate(async () => {
        try {
            const { url } = await generatorFn()
            emitToUser(userId, 'pdf:ready', { type, fileUrl: url })
        } catch (err) {
            emitToUser(userId, 'pdf:error', { type, message: err.message })
        }
    })
}

module.exports = { generatePdfAsync }