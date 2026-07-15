const isExpired = (date) => {
    return new Date(date) < new Date()
}

const addDays = (date, days) => {
    const result = new Date(date)
    result.setDate(result.getDate() + days)
    return result
}

const startOfDay = (date = new Date()) => {
    const d = new Date(date)
    d.setHours(0, 0, 0, 0)
    return d
}

const endOfDay = (date = new Date()) => {
    const d = new Date(date)
    d.setHours(23, 59, 59, 999)
    return d
}

const startOfMonth = (date = new Date()) => {
    return new Date(date.getFullYear(), date.getMonth(), 1)
}

const endOfMonth = (date = new Date()) => {
    return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999)
}

const diffInDays = (date1, date2) => {
    const d1 = new Date(date1)
    const d2 = new Date(date2)
    const diff = Math.abs(d2 - d1)
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
}

module.exports = {
    isExpired,
    addDays,
    startOfDay,
    endOfDay,
    startOfMonth,
    endOfMonth,
    diffInDays
}