import { presence, socialHandler } from '../scripts/presence.mjs'
import { hostedSocial } from '../scripts/social-pg.mjs'

export default process.env.MIRAGE_SOCIAL_URL ? presence : socialHandler(hostedSocial)
