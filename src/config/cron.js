const cron = require('node-cron')
const { triggerPaymentReminders, triggerContractEndReminders } = require('../modules/notifications/notifications.service')
const { processRecurringCharges } = require('../modules/admin/admin.service')
const { checkAndUpdateContractStatus } = require('../modules/employees/employees.service')

const initCronJobs = () => {
    cron.schedule('0 8 * * *', async () => {
        console.log('Running payment reminders...')
        await triggerPaymentReminders()
    })

    cron.schedule('0 9 * * *', async () => {
        console.log('Running contract end reminders...')
        await triggerContractEndReminders()
    })

    cron.schedule('0 0 1 * *', async () => {
        console.log('Processing recurring charges...')
        await processRecurringCharges()
    })

    cron.schedule('0 1 * * *', async () => {
        console.log('Checking CDD contract statuses...')
        await checkAndUpdateContractStatus()
    })

    console.log('Cron jobs initialized')
}

module.exports = { initCronJobs }