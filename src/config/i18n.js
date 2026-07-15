const i18next = require('i18next')
const middleware = require('i18next-http-middleware')
const path = require('path')
const fs = require('fs')

const ar = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'locales/ar.json'), 'utf8'))
const fr = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'locales/fr.json'), 'utf8'))

i18next
    .use(middleware.LanguageDetector)
    .init({
        fallbackLng: 'ar',
        supportedLngs: ['ar', 'fr'],
        initImmediate: false,
        resources: {
            ar: { translation: ar },
            fr: { translation: fr }
        },
        detection: {
            order: ['header'],
            lookupHeader: 'accept-language'
        }
    })

module.exports = i18next