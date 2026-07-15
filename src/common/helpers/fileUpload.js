const multer = require('multer')
const { AppError } = require('../errors/AppError')

const ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/png',
    'application/pdf'
]

const MAX_FILE_SIZE = 5 * 1024 * 1024

const storage = multer.memoryStorage()

const fileFilter = (req, file, cb) => {
    if (ALLOWED_MIME_TYPES.includes(file.mimetype)) {
        cb(null, true)
    } else {
        cb(new AppError('Invalid file type. Only JPEG, PNG and PDF are allowed.', 400), false)
    }
}

const upload = multer({
    storage,
    fileFilter,
    limits: { fileSize: MAX_FILE_SIZE }
})

module.exports = { upload }