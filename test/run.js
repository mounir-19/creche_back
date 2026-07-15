const fetch = (...args) => import('node-fetch').then(({ default: f }) => f(...args))

const BASE_URL = process.env.BASE_URL || 'https://creche-backend-latest.onrender.com/api'
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@creche.dz'
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123'
const RESPONSABLE_EMAIL = process.env.RESPONSABLE_EMAIL || 'ahmed@creche.dz'
const RESPONSABLE_PASSWORD = process.env.RESPONSABLE_PASSWORD || 'secret123'

let adminToken = ''
let responsableToken = ''
let refreshToken = ''
let crecheId = ''
let newCrecheId = ''
let classId = ''
let groupId = ''
let newGroupId = ''
let childId = ''
let employeeId = ''
let contractId = ''
let paymentId = ''
let payslipId = ''
let notificationId = ''
let chargeId = ''
let evaluationId = ''
let absenceId = ''
let documentId = ''

let passed = 0
let failed = 0
const failures = []
const timings = []

const test = async (name, fn) => {
    const start = Date.now()
    try {
        await fn()
        const ms = Date.now() - start
        timings.push({ name, ms, status: 'pass' })
        console.log(`✅ ${name} — ${ms}ms`)
        passed++
    } catch (err) {
        const ms = Date.now() - start
        timings.push({ name, ms, status: 'fail' })
        console.log(`❌ ${name} — ${ms}ms — ${err.message}`)
        failed++
        failures.push({ name, error: err.message })
    }
}

const request = async (method, path, body, token, lang = 'ar') => {
    const res = await fetch(`${BASE_URL}${path}`, {
        method,
        headers: {
            'Content-Type': 'application/json',
            'Accept-Language': lang,
            ...(token && { Authorization: `Bearer ${token}` })
        },
        body: body ? JSON.stringify(body) : undefined
    })
    const data = await res.json()
    return { status: res.status, data }
}

const expect = (condition, message) => {
    if (!condition) throw new Error(message)
}

const run = async () => {
    console.log('\n🚀 Starting automated tests...\n')

    // ─── AUTH ───────────────────────────────────────────────

    await test('POST /auth/login (Admin)', async () => {
        const { status, data } = await request('POST', '/auth/login', {
            email: ADMIN_EMAIL,
            password: ADMIN_PASSWORD
        })
        expect(status === 200, `Expected 200 got ${status}`)
        adminToken = data.data.accessToken
        refreshToken = data.data.refreshToken
    })

    await test('POST /auth/refresh', async () => {
        const { status, data } = await request('POST', '/auth/refresh', { refreshToken })
        expect(status === 200, `Expected 200 got ${status}`)
        adminToken = data.data.accessToken
        refreshToken = data.data.refreshToken
    })

    await test('GET /auth/me (Admin)', async () => {
        const { status, data } = await request('GET', '/auth/me', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
        expect(data.data.role === 'ADMIN', 'Expected role ADMIN')
    })

    // ─── CRECHES ───────────────────────────────────────────

    await test('GET /creches', async () => {
        const { status, data } = await request('GET', '/creches', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
        crecheId = data.data[0]?.id || crecheId
    })

    await test('POST /creches', async () => {
        const { status, data } = await request('POST', '/creches', {
            name: 'Creche Test Auto',
            address: 'Oran, Algerie',
            phone: '0550000099',
            responsable: {
                name: 'Test Responsable',
                email: `test.resp.${Date.now()}@creche.dz`,
                password: 'secret123',
                phone: '0550000088'
            }
        }, adminToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        newCrecheId = data.data.creche.id
    })

    await test('GET /creches/:id', async () => {
        const { status } = await request('GET', `/creches/${crecheId}`, null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /creches/:id', async () => {
        const { status } = await request('PATCH', `/creches/${newCrecheId}`, {
            name: 'Creche Test Updated'
        }, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /creches/:id/deactivate', async () => {
        const { status } = await request('PATCH', `/creches/${newCrecheId}/deactivate`, null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /creches/:id/activate', async () => {
        const { status } = await request('PATCH', `/creches/${newCrecheId}/activate`, null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── LOGIN AS RESPONSABLE ──────────────────────────────

    await test('POST /auth/login (Responsable)', async () => {
        const { status, data } = await request('POST', '/auth/login', {
            email: RESPONSABLE_EMAIL,
            password: RESPONSABLE_PASSWORD
        })
        expect(status === 200, `Expected 200 got ${status}`)
        responsableToken = data.data.accessToken
    })

    await test('GET /auth/me (Responsable)', async () => {
        const { status, data } = await request('GET', '/auth/me', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
        expect(data.data.role === 'RESPONSABLE', 'Expected role RESPONSABLE')
    })

    // ─── SETTINGS ──────────────────────────────────────────

    await test('GET /settings', async () => {
        const { status } = await request('GET', '/settings', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /settings', async () => {
        const { status } = await request('PATCH', '/settings', {
            absenceThreshold: 10,
            paymentReminderDays: 3,
            groupSizeThreshold: 20,
            monthlyFee: 5000,
            registrationFee: 2000
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── CLASSES ───────────────────────────────────────────

    await test('GET /classes', async () => {
        const { status, data } = await request('GET', '/classes', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
        if (data.data && data.data.length > 0) {
            classId = data.data[0].id
            groupId = data.data[0].groups?.[0]?.id || groupId
        }
    })

    await test('POST /classes (ensure classId)', async () => {
        if (classId) return
        const { status, data } = await request('POST', '/classes', {
            name: 'Classe Setup',
            minAge: 3,
            maxAge: 4,
            maxCapacity: 20
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}`)
        classId = data.data?.id
        groupId = data.data?.groups?.[0]?.id
    })

    await test('POST /classes', async () => {
        const { status, data } = await request('POST', '/classes', {
            name: 'Classe Auto Test',
            minAge: 3,
            maxAge: 4,
            maxCapacity: 20
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
    })

    await test('GET /classes/:id', async () => {
        const { status } = await request('GET', `/classes/${classId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /classes/:id', async () => {
        const { status } = await request('PATCH', `/classes/${classId}`, {
            name: 'Classe Updated'
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /classes/:id/split', async () => {
        const { status } = await request('POST', `/classes/${classId}/split`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── GROUPS ────────────────────────────────────────────

    await test('GET /groups/:id', async () => {
        const { status } = await request('GET', `/groups/${groupId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /groups', async () => {
        const { status, data } = await request('POST', '/groups', {
            name: 'Groupe Auto Test',
            maxCapacity: 15,
            classId
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        newGroupId = data.data?.id
    })

    await test('PATCH /groups/:id', async () => {
        const { status } = await request('PATCH', `/groups/${newGroupId}`, {
            name: 'Groupe Updated'
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── EMPLOYEES ─────────────────────────────────────────

    await test('GET /employees', async () => {
        const { status, data } = await request('GET', '/employees', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
        if (data.data && data.data.length > 0) {
            employeeId = data.data[0].id
            contractId = data.data[0].contracts?.[0]?.id || contractId
        }
    })

    let enseignanteToken = ''
    let enseignanteEmail = ''
    let enseignantePassword = 'secret123'

    await test('POST /employees (with auto group assignment)', async () => {
        enseignanteEmail = `auto.test.${Date.now()}@creche.dz`
        const { status, data } = await request('POST', '/employees', {
            firstName: 'Auto',
            lastName: 'Test',
            phone: '0550000077',
            email: enseignanteEmail,
            password: enseignantePassword,
            specialty: 'Pédagogie',
            groupId,
            contract: {
                type: 'CDI',
                position: 'Enseignante',
                baseSalary: 45000,
                startDate: '2026-01-01'
            }
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        employeeId = data.data?.id || employeeId
        contractId = data.data?.contracts[0]?.id || contractId
    })

    await test('GET /employees/:id', async () => {
        const { status } = await request('GET', `/employees/${employeeId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /employees/:id', async () => {
        const { status } = await request('PATCH', `/employees/${employeeId}`, {
            specialty: 'Updated Specialty'
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /employees/:id/contracts?pdf=true (async)', async () => {
        const { status, data } = await request('POST', `/employees/${employeeId}/contracts?pdf=true`, {
            type: 'CDD',
            position: 'Enseignante Remplacante',
            baseSalary: 40000,
            startDate: '2026-07-01',
            endDate: '2026-12-31'
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
    })

    await test('POST /employees/:id/absences', async () => {
        const { status } = await request('POST', `/employees/${employeeId}/absences`, {
            type: 'MALADIE',
            startDate: '2026-07-01',
            endDate: '2026-07-03',
            justification: 'Certificat médical'
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}`)
    })

    await test('POST /employees/:id/payslips?pdf=true (async)', async () => {
        const { status, data } = await request('POST', `/employees/${employeeId}/payslips?pdf=true`, {
            period: '2026-06',
            bonuses: 0
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        payslipId = data.data?.id
    })

await test('PATCH /employees/:id/assign-group', async () => {
        const { status } = await request('PATCH', `/employees/${employeeId}/assign-group`, {
            groupId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /employees/:id/unassign-group', async () => {
        const { status } = await request('PATCH', `/employees/${employeeId}/unassign-group`, {
            groupId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── CHILDREN ──────────────────────────────────────────

    await test('GET /children', async () => {
        const { status, data } = await request('GET', '/children', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
        if (data.data && data.data.length > 0) {
            childId = data.data[0].id
        }
    })

    await test('POST /children (with auto payment schedule)', async () => {
        const { status, data } = await request('POST', '/children', {
            firstName: 'Auto',
            lastName: 'Child',
            dateOfBirth: '2021-01-01',
            gender: 'MALE',
            lunchOption: 'HOME',
            groupId,
            startMonth: '2026-09',
            months: 3,
            parents: [{ name: 'Parent Auto', phone: '0550000066' }],
            documents: [
                { type: 'Acte de naissance', isProvided: true },
                { type: 'Carnet de vaccination', isProvided: false }
            ]
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        const newChildId = data.data?.id
        documentId = data.data?.documents[0]?.id
        if (newChildId) childId = newChildId
    })

    await test('GET /children/:id', async () => {
        const { status } = await request('GET', `/children/${childId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /children?pdf=true (async certificate)', async () => {
        const { status, data } = await request('POST', '/children?pdf=true', {
            firstName: 'PDF',
            lastName: 'Child',
            dateOfBirth: '2021-06-01',
            gender: 'FEMALE',
            lunchOption: 'CRECHE',
            groupId,
            parents: [{ name: 'Parent PDF', phone: '0550000044' }]
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
    })

    await test('PATCH /children/:id', async () => {
        const { status } = await request('PATCH', `/children/${childId}`, {
            lunchOption: 'CRECHE'
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /children/:id/documents/:documentId', async () => {
        const { status } = await request('PATCH', `/children/${childId}/documents/${documentId}`, {
            isProvided: true
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /groups/:id/assign (child to group)', async () => {
        const { status } = await request('PATCH', `/groups/${groupId}/assign`, {
            childId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── PAYMENTS ──────────────────────────────────────────

    await test('GET /payments/dashboard', async () => {
        const { status } = await request('GET', '/payments/dashboard', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('GET /payments/late', async () => {
        const { status } = await request('GET', '/payments/late', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /payments/schedule (manual)', async () => {
        const { status, data } = await request('POST', '/payments/schedule', {
            childId,
            months: [
                { dueDate: '2026-12-01', amountDue: 5000 },
                { dueDate: '2027-01-01', amountDue: 5000 }
            ]
        }, responsableToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        paymentId = data.data[0]?.id
    })

    await test('GET /payments/child/:childId', async () => {
        const { status } = await request('GET', `/payments/child/${childId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /payments/:id (record payment)', async () => {
        const { status } = await request('PATCH', `/payments/${paymentId}`, {
            amountPaid: 5000,
            mode: 'ESPECES'
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /payments/:id (with discount)', async () => {
        const { status } = await request('PATCH', `/payments/${paymentId}`, {
            amountPaid: 4500,
            mode: 'CIB',
            discount: {
                type: 'FIXED',
                value: 500,
                reason: 'Remise famille nombreuse'
            }
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── EVALUATIONS ───────────────────────────────────────

    await test('POST /auth/login (Enseignante)', async () => {
        const { status, data } = await request('POST', '/auth/login', {
            email: enseignanteEmail,
            password: enseignantePassword
        })
        expect(status === 200, `Expected 200 got ${status}: ${JSON.stringify(data)}`)
        enseignanteToken = data.data.accessToken
    })

    await test('GET /evaluations/child/:childId', async () => {
        const { status } = await request('GET', `/evaluations/child/${childId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('GET /evaluations/group/:groupId', async () => {
        const { status } = await request('GET', `/evaluations/group/${groupId}?period=T1-2026`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /evaluations', async () => {
        const { status, data } = await request('POST', '/evaluations', {
            childId,
            period: 'T1-2026',
            criteria: 'Comportement',
            score: 'Bien',
            comment: 'Bon comportement en classe'
        }, enseignanteToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        evaluationId = data.data?.id
    })

    await test('PATCH /evaluations/:id', async () => {
        const { status } = await request('PATCH', `/evaluations/${evaluationId}`, {
            score: 'Très bien',
            comment: 'Excellent comportement'
        }, enseignanteToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('DELETE /evaluations/:id', async () => {
        const { status } = await request('DELETE', `/evaluations/${evaluationId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── ABSENCES ──────────────────────────────────────────

    await test('GET /absences/child/:childId', async () => {
        const { status } = await request('GET', `/absences/child/${childId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /absences', async () => {
        const { status, data } = await request('POST', '/absences', {
            childId,
            date: '2026-07-01'
        }, enseignanteToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        absenceId = data.data?.id
    })

    await test('POST /absences/bulk', async () => {
        const { status } = await request('POST', '/absences/bulk', {
            groupId,
            date: '2026-07-02',
            absentChildIds: [childId]
        }, enseignanteToken)
        expect(status === 201, `Expected 201 got ${status}`)
    })

    await test('DELETE /absences/:id', async () => {
        const { status } = await request('DELETE', `/absences/${absenceId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── ADMIN ─────────────────────────────────────────────

    await test('GET /admin/dashboard', async () => {
        const { status } = await request('GET', '/admin/dashboard', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('GET /admin/financial', async () => {
        const { status } = await request('GET', '/admin/financial', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('GET /admin/reports', async () => {
        const { status } = await request('GET', '/admin/reports', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('GET /admin/charges', async () => {
        const { status, data } = await request('GET', '/admin/charges', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
        chargeId = data.data[0]?.id
    })

    await test('POST /admin/charges', async () => {
        const { status, data } = await request('POST', '/admin/charges', {
            crecheId,
            type: 'MONTHLY',
            category: 'Loyer',
            amount: 50000,
            date: new Date().toISOString().split('T')[0],
            paymentMode: 'ESPECES',
            isRecurring: false
        }, adminToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        chargeId = data.data?.id || chargeId
    })

    await test('PATCH /admin/charges/:id', async () => {
        const { status } = await request('PATCH', `/admin/charges/${chargeId}`, {
            amount: 55000
        }, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('GET /admin/children', async () => {
        const { status } = await request('GET', '/admin/children', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('GET /admin/employees', async () => {
        const { status } = await request('GET', '/admin/employees', null, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /admin/bonus', async () => {
        const { status } = await request('POST', '/admin/bonus', {
            employeeId,
            amount: 5000,
            reason: 'Prime de performance',
            period: '2026-06'
        }, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── NOTIFICATIONS ─────────────────────────────────────

    let responsableUserId = ''

    await test('GET /auth/me (get responsable userId)', async () => {
        const { status, data } = await request('GET', '/auth/me', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
        responsableUserId = data.data.id
    })

    await test('POST /notifications (Admin)', async () => {
        const { status, data } = await request('POST', '/notifications', {
            userId: responsableUserId,
            type: 'GENERAL',
            title: 'Test Notification',
            message: 'This is a test notification'
        }, adminToken)
        expect(status === 201, `Expected 201 got ${status}: ${JSON.stringify(data)}`)
        notificationId = data.data?.id
    })

    await test('GET /notifications', async () => {
        const { status, data } = await request('GET', '/notifications', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /notifications/:id/read', async () => {
        if (!notificationId) return console.log('⚠️  Skip — no notificationId')
        const { status } = await request('PATCH', `/notifications/${notificationId}/read`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /notifications/read-all', async () => {
        const { status } = await request('PATCH', '/notifications/read-all', null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('DELETE /notifications/:id', async () => {
        if (!notificationId) return console.log('⚠️  Skip — no notificationId')
        const { status } = await request('DELETE', `/notifications/${notificationId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── DOCUMENTS ─────────────────────────────────────────

    await test('POST /documents/enrollment-certificate', async () => {
        const { status } = await request('POST', '/documents/enrollment-certificate', {
            childId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /documents/payslip', async () => {
        const { status } = await request('POST', '/documents/payslip', {
            payslipId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /documents/contract', async () => {
        const { status } = await request('POST', '/documents/contract', {
            contractId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /documents/report-card', async () => {
        const { status } = await request('POST', '/documents/report-card', {
            childId,
            period: 'T1-2026'
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /documents/work-certificate', async () => {
        const { status } = await request('POST', '/documents/work-certificate', {
            employeeId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── CHILDREN EXIT (last to not break other tests) ─────

    await test('PATCH /children/:id/exit', async () => {
        const { status } = await request('PATCH', `/children/${childId}/exit`, {
            exitReason: 'ABANDON'
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    // ─── AUTH LOGOUT (last) ────────────────────────────────

    await test('DELETE /classes/:id (with children - should fail)', async () => {
        const { status } = await request('DELETE', `/classes/${classId}`, null, responsableToken)
        expect(status === 400, `Expected 400 got ${status}`)
    })

    await test('DELETE /employees/:id', async () => {
        const { status } = await request('DELETE', `/employees/${employeeId}`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /employees/:id/restore', async () => {
        const { status } = await request('PATCH', `/employees/${employeeId}/restore`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /children/:id/restore', async () => {
        const { status } = await request('PATCH', `/children/${childId}/restore`, null, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('PATCH /creches/responsable/:userId/restore (Admin)', async () => {
        const newCrecheRes = await request('POST', '/creches', {
            name: 'Creche Temp Restore',
            address: 'Test',
            phone: '0550000099',
            responsable: {
                name: 'Temp Resp Restore',
                email: `temp.restore.${Date.now()}@creche.dz`,
                password: 'secret123',
                phone: '0550000097'
            }
        }, adminToken)

        const tempResponsableId = newCrecheRes.data.data?.responsable?.id
        const tempCrecheId = newCrecheRes.data.data?.creche?.id
        if (!tempResponsableId) return console.log('⚠️  Skip — could not get temp responsable')

        const newCrecheRes2 = await request('POST', '/creches', {
            name: 'Creche Temp Restore 2',
            address: 'Test 2',
            phone: '0550000096',
            responsable: {
                name: 'Temp Resp Restore 2',
                email: `temp.restore2.${Date.now()}@creche.dz`,
                password: 'secret123',
                phone: '0550000095'
            }
        }, adminToken)

        const tempCrecheId2 = newCrecheRes2.data.data?.creche?.id

        await request('PATCH', `/creches/${tempCrecheId2}/assign-responsable`, {
            userId: tempResponsableId
        }, adminToken)

        const { status, data } = await request('PATCH', `/creches/responsable/${tempResponsableId}/restore`, null, adminToken)
        expect(status === 200, `Expected 200 got ${status}: ${JSON.stringify(data)}`)
    })

    await test('POST /auth/change-password', async () => {
        const { status } = await request('POST', '/auth/change-password', {
            currentPassword: 'admin123',
            newPassword: 'admin1234'
        }, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /auth/login (Admin with new password)', async () => {
        const { status, data } = await request('POST', '/auth/login', {
            email: ADMIN_EMAIL,
            password: 'admin1234'
        })
        expect(status === 200, `Expected 200 got ${status}`)
        adminToken = data.data.accessToken
        refreshToken = data.data.refreshToken
    })

    await test('POST /auth/reset-password (Admin)', async () => {
        const meRes = await request('GET', '/auth/me', null, responsableToken)
        const responsableUserId = meRes.data.data.id
        const { status } = await request('POST', '/auth/reset-password', {
            userId: responsableUserId,
            newPassword: 'newSecret123'
        }, adminToken)
        expect(status === 200, `Expected 200 got ${status}`)

        const restore = await request('POST', '/auth/reset-password', {
            userId: responsableUserId,
            newPassword: RESPONSABLE_PASSWORD
        }, adminToken)
        expect(restore.status === 200, `Expected 200 got ${restore.status}`)
    })

    await test('PATCH /groups/:id/teacher', async () => {
        const { status } = await request('PATCH', `/groups/${groupId}/teacher`, {
            employeeId
        }, responsableToken)
        expect(status === 200, `Expected 200 got ${status}`)
    })

    await test('POST /auth/logout', async () => {
        const { status, data } = await request('POST', '/auth/logout', {
            refreshToken
        })
        expect(status === 200, `Expected 200 got ${status}: ${JSON.stringify(data)}`)
    })

    // ─── I18N TESTS ────────────────────────────────────────

    await test('POST /auth/reset-password (restore admin password)', async () => {
        const { status, data } = await request('POST', '/auth/login', {
            email: ADMIN_EMAIL,
            password: 'admin1234'
        })
        if (status === 200) {
            const freshAdminToken = data.data.accessToken
            const meRes = await request('GET', '/auth/me', null, freshAdminToken)
            const adminUserId = meRes.data.data.id
            const res = await request('POST', '/auth/reset-password', {
                userId: adminUserId,
                newPassword: 'admin123'
            }, freshAdminToken)
            expect(res.status === 200, `Expected 200 got ${res.status}`)
        } else {
            console.log('  ⚠️  Admin password already restored')
        }
    })

    await test('i18n Arabic response', async () => {
        const { data } = await request('POST', '/auth/login', {
            email: 'wrong@email.com',
            password: 'wrongpassword'
        }, null, 'ar')
        expect(data.message === 'البريد الإلكتروني أو كلمة المرور غير صحيحة', `Got: ${data.message}`)
    })

    await test('i18n French response', async () => {
        const { data } = await request('POST', '/auth/login', {
            email: 'wrong@email.com',
            password: 'wrongpassword'
        }, null, 'fr')
        expect(data.message === 'Email ou mot de passe incorrect', `Got: ${data.message}`)
    })

    // ─── SUMMARY ───────────────────────────────────────────

    const totalTime = timings.reduce((acc, t) => acc + t.ms, 0)
    const avgTime = Math.round(totalTime / timings.length)
    const slowest = [...timings].sort((a, b) => b.ms - a.ms).slice(0, 5)

    console.log('\n─────────────────────────────────')
    console.log(`✅ Passed: ${passed}`)
    console.log(`❌ Failed: ${failed}`)
    console.log(`📊 Total:  ${passed + failed}`)
    console.log(`⏱  Avg:    ${avgTime}ms`)
    console.log(`⏱  Total:  ${totalTime}ms`)

    console.log('\n🐢 Slowest endpoints:')
    slowest.forEach(t => console.log(`  ${t.status === 'pass' ? '✅' : '❌'} ${t.name} — ${t.ms}ms`))

    if (failures.length > 0) {
        console.log('\nFailed tests:')
        failures.forEach(f => console.log(`  ❌ ${f.name}: ${f.error}`))
    }

    console.log('─────────────────────────────────\n')
}

run().catch(console.error)