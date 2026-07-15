const { prisma } = require('../../prisma/client')

const getSettings = async (crecheId) => {
    let settings = await prisma.crecheSettings.findUnique({
        where: { crecheId }
    })

    if (!settings) {
        settings = await prisma.crecheSettings.create({
            data: { crecheId }
        })
    }

    return settings
}

const updateSettings = async (crecheId, data) => {
    const settings = await prisma.crecheSettings.upsert({
        where: { crecheId },
        update: data,
        create: { crecheId, ...data }
    })

    return settings
}

module.exports = { getSettings, updateSettings }