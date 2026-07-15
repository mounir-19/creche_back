const fs = require('fs')
const path = require('path')

const UPLOAD_DIR = path.join(process.cwd(), 'uploads')

const ensureUploadDir = () => {
    const folders = ['certificates', 'payslips', 'contracts', 'reportcards', 'general']
    folders.forEach(folder => {
        const dir = path.join(UPLOAD_DIR, folder)
        if (!fs.existsSync(dir)) {
            fs.mkdirSync(dir, { recursive: true })
        }
    })
    console.log('Upload directories ready')
}

const isMinioConfigured = () => {
    return (
        process.env.MINIO_ENDPOINT &&
        process.env.MINIO_ACCESS_KEY &&
        process.env.MINIO_SECRET_KEY
    )
}

const uploadFile = async (buffer, filename, mimetype) => {
    if (isMinioConfigured()) {
        const { uploadFile: minioUpload } = require('./minio')
        return await minioUpload(buffer, filename, mimetype)
    }

    const filepath = path.join(UPLOAD_DIR, filename)
    const dir = path.dirname(filepath)

    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true })
    }

    fs.writeFileSync(filepath, buffer)

    const baseUrl = process.env.BASE_URL || `http://localhost:${process.env.PORT || 3000}`
    return `${baseUrl}/uploads/${filename}`
}

const deleteFile = async (filename) => {
    if (isMinioConfigured()) {
        const { deleteFile: minioDelete } = require('./minio')
        return await minioDelete(filename)
    }

    const filepath = path.join(UPLOAD_DIR, filename)
    if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath)
    }
}

module.exports = { uploadFile, deleteFile, ensureUploadDir, isMinioConfigured }