import { leaderboard } from './leaderboard.js'
import { replay } from './replay.js'
import { readHorizon } from './archived.mjs'
import xlmSamples from '../proof/arena-xlm.json'
import { createArena } from './arena.js'
import { lobby } from './arena-net.mjs'
import { marketFor, symbols } from './arena-markets.mjs'
import './style.css'
import './hud.css'
import { academy } from './academy.js'
import './academy.css'
import { priceChecks } from './price-checks.js'
import './learning.css'
import { createFriends } from './friends.js'
import './friends.css'
import './profile.css'
import { places, seats } from './district.js'
import {
  createIcons,
  Wallet,
  Compass,
  Menu,
  ArrowUpRight,
  Vault,
  Info,
  Users,
  ArrowLeft,
  Hand,
  X,
  ChevronRight,
  Coins,
  ShieldCheck,
  ArrowRight,
  RefreshCw,
  ArrowLeftRight,
  ExternalLink,
  Copy,
  Camera,
  Maximize,
  CircleHelp,
  Footprints,
  Gamepad2,
  GraduationCap,
  Trophy,
  Zap,
  Mouse,
  Volume2,
  VolumeX,
  UserRound,
} from 'lucide'
import { games, runners, pockets, jockeys, expected, fmt, rate } from './tables.mjs'
import { racer, cover, dieIcon, roulette, portrait } from './art.js'
import deployment from './deployment.json'
import arenaSamples from '../proof/arena.json'
import samples from '../proof/testnet.json'
import { Keypair, Networks, TransactionBuilder, fund, status, invoke, receipt, wait } from './network.mjs'
const $ = (q) => document.querySelector(q),
  dlg = $('#pop'),
  id = deployment.id
const icon = (name) => '<i data-lucide="' + name + '"></i>'
const icons = () =>
  createIcons({
    icons: {
      Wallet,
      Compass,
      Menu,
      ArrowUpRight,
      Vault,
      Info,
      Users,
      ArrowLeft,
      Hand,
      X,
      ChevronRight,
      Coins,
      ShieldCheck,
      ArrowRight,
      RefreshCw,
      ArrowLeftRight,
      ExternalLink,
      Copy,
      Camera,
      Maximize,
      CircleHelp,
      Footprints,
      Gamepad2,
      GraduationCap,
      Trophy,
      Zap,
      Mouse,
      Volume2,
      VolumeX,
      UserRound,
    },
  })
const btn = (a, t, cls = 'outline', disabled = false) =>
  '<button class="' + cls + '" data-do="' + a + '" ' + (disabled ? 'disabled' : '') + '>' + t + '</button>'
const short = (s) => s.slice(0, 6) + '…' + s.slice(-6)
const explorer = (hash, caption = short(hash)) =>
  '<a target="_blank" rel="noopener noreferrer" href="https://stellar.expert/explorer/testnet/tx/' +
  hash +
  '">' +
  caption +
  ' ↗</a>'
const url = 'https://stellar.expert/explorer/testnet/contract/' + id
// Use the vault's existing address for public round queries before a visitor connects.
const guest = id
const memoryKey = 'mirage:' + id
let wallet = null,
  data = null,
  pending = false,
  page = '',
  scene,
  game = 0,
  pick = 0,
  bet = 100,
  last = null,
  buy = false,
  clock = 0,
  toastId,
  after = 'account',
  proofSet = [],
  source = '',
  request = 0
const user = () => wallet?.publicKey() || guest,
  player = () => (wallet ? data?.player : null)
const set = (q, s) => {
  const el = $(q)
  if (el) el.textContent = s
}
const toast = (s) => {
  clearTimeout(toastId)
  $('#toast').hidden = false
  set('#toast', s)
  toastId = setTimeout(() => ($('#toast').hidden = true), 4800)
}
function notice(s, err = false) {
  if (!$('#msg')) return toast(s)
  set('#msg', s)
  $('#msg').classList.toggle('error', err)
}
function errorText(err) {
  console.error(err)
  const s = String(err.message || err)
  if (s.includes('Simulation failed') || s.includes('HostError'))
    return 'Testnet rejected the request. Check your available BAY, XLM and round time, then refresh.'
  return s.slice(0, 260)
}
function top() {
  $('#account').innerHTML =
    icon(wallet ? 'coins' : 'user-round') +
    '<span><small>Stellar Testnet</small><b>' +
    (player() ? fmt(player().balance) + ' BAY' : wallet ? short(user()) : 'Get free credits') +
    '</b></span>'
  icons()
}
function modal(key, title, inner, wide = false) {
  dlg.dataset.page = key
  page = key
  dlg.className = wide ? 'wide' : ''
  dlg.innerHTML =
    '<div class="between"><div class="eyebrow">Mirage Bay · ' +
    (key === 'friends' || key === 'profile' ? 'Friends' : 'Testnet') +
    '</div>' +
    btn('close', icon('x'), 'close') +
    '</div><h2 id="title">' +
    title +
    '</h2>' +
    inner +
    '<div role="status" class="notice" id="msg"></div>'
  $('.close').setAttribute('aria-label', 'Close')
  if (!dlg.open) dlg.showModal()
  dlg.scrollTop = 0
  icons()
}
function close() {
  if (!pending) {
    dlg.close()
    page = ''
  }
}
dlg.oncancel = (e) => {
  if (pending) e.preventDefault()
  else page = ''
}
dlg.onclick = (e) => {
  if (e.target === dlg) {
    const b = dlg.getBoundingClientRect()
    if (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom) close()
  }
}
async function sync() {
  const prev = user(),
    seq = ++request
  const info = await status(id, prev)
  if (prev !== user() || seq !== request) return
  data = info
  clock = Date.now()
  top()
}
function lock(flag) {
  pending = flag
  dlg.querySelectorAll('button,input').forEach((b) => {
    if (flag) {
      b.dataset.lock = b.disabled ? '1' : '0'
      b.disabled = true
    } else if ('lock' in b.dataset) {
      b.disabled = b.dataset.lock === '1'
      delete b.dataset.lock
    }
  })
}
function connect(next = 'account') {
  after = next
  modal(
    'connect',
    'Your Testnet wallet',
    '<p>Claim 10,000 free BAY once per address. Create a fresh Testnet account or connect your own wallet. The Academy and practice games work without one. Friendbot can fund new accounts with free test XLM. Only test assets are used.</p>' +
      btn('guest', icon('wallet') + ' Create a Testnet wallet', 'gold block') +
      btn('freighter', 'Connect Freighter / Varial', 'outline block') +
      '<div class="banner">The built-in wallet signs Testnet actions locally. Its key lives in this tab until you disconnect or close it.</div><p>Public ledger · Test fees apply · No real money. Never enter a recovery phrase here.</p>',
  )
}
async function walletSetup(method) {
  lock(true)
  try {
    notice('Connecting to Stellar Testnet…')
    let candidate
    if (method === 'guest') {
      const key = sessionStorage.getItem(memoryKey)
      candidate = key ? Keypair.fromSecret(key) : Keypair.random()
      sessionStorage.setItem(memoryKey, candidate.secret())
    } else {
      const f = await import('@stellar/freighter-api')
      const a = await f.requestAccess()
      if (!a.address) throw Error('Unlock your Stellar extension, select Testnet and allow this site.')
      const n = await f.getNetwork()
      if (n.networkPassphrase !== Networks.TESTNET)
        throw Error('Switch your wallet to Stellar Testnet first.')
      candidate = {
        publicKey: () => a.address,
        signTx: async (t) => {
          const r = await f.signTransaction(t.toXDR(), {
            address: a.address,
            networkPassphrase: Networks.TESTNET,
          })
          if (!r.signedTxXdr) throw Error('Wallet did not approve the transaction.')
          return TransactionBuilder.fromXDR(r.signedTxXdr, Networks.TESTNET)
        },
      }
    }
    notice('Checking account and requesting test XLM if needed…')
    await fund(candidate.publicKey())
    const info = await status(id, candidate.publicKey())
    wallet = candidate
    source = method
    data = info
    request++
    clock = Date.now()
    if (method === 'freighter') sessionStorage.removeItem(memoryKey)
    top()
    lock(false)
    if (!player()) account()
    else if (after === 'table') table()
    else if (after === 'cash') cashier()
    else account()
  } catch (e) {
    lock(false)
    notice(errorText(e), true)
  }
}
function account() {
  if (!wallet) return connect(after)
  modal(
    'account',
    'My wallet',
    '<div class="between"><div><div class="fine">Available chips</div><div class="amount">' +
      fmt(player()?.balance || 0) +
      ' BAY</div></div><div><div class="fine">Network balance</div><div class="amount">' +
      fmt(data?.xlm || 0) +
      ' XLM</div></div></div>' +
      '<p>' +
      (source === 'guest' ? 'Temporary Testnet account' : 'Extension account') +
      '</p><div class="mono">' +
      user() +
      '</div>' +
      btn('copy', icon('copy') + ' Copy address', 'link textlink') +
      '<hr>' +
      (player()
        ? btn('cash', 'Open cashier', 'gold block')
        : '<p>One free allocation per address. BAY is a public contract balance associated with this address.</p>' +
          btn('mint', icon('coins') + ' Claim 10,000 BAY', 'gold block')) +
      (player()?.ticket ? btn('resume0', 'Return to Derby ticket', 'outline block') : '') +
      (player()?.hand ? btn('resume1', 'Finish poker hand · 100 BAY reserved', 'outline block') : '') +
      '<div id="arenaSeats"></div>' +
      btn('refresh', 'Refresh balances', 'outline block') +
      btn('disconnect', 'Disconnect', 'outline block') +
      '<p>Test XLM and BAY have no cash value. Testnet may reset.</p>',
  )
  const seats = $('#arenaSeats')
  if (player())
    for (const symbol of symbols)
      for (const i of [7, 8])
        lobby(user(), i, symbol)
          .then((r) => {
            if (r.joined && seats?.isConnected)
              seats.insertAdjacentHTML(
                'beforeend',
                btn(
                  'resume' + i + '-' + symbol,
                  'Return to ' + games[i][0] + ' · ' + symbol + '/USD',
                  'outline block',
                ),
              )
          })
          .catch(() => {})
}
const logKey = () => memoryKey + ':receipts:' + user()
function history() {
  try {
    return JSON.parse(localStorage.getItem(logKey()) || '[]')
      .filter((v) => typeof v.hash === 'string' && /^[a-f0-9]{64}$/.test(v.hash))
      .slice(0, 24)
  } catch {
    return []
  }
}
function remember(row) {
  try {
    localStorage.setItem(
      logKey(),
      JSON.stringify([row, ...history().filter((v) => v.hash !== row.hash)].slice(0, 24)),
    )
  } catch {}
}
async function transact(method, args = []) {
  if (!wallet) return connect()
  if (pending) return
  lock(true)
  try {
    notice('Preparing ' + method + ' on Testnet…')
    if (method === 'play') $('.table')?.classList.add('spinning')
    const r = await invoke(id, wallet, method, args, (hash) => {
      remember({ hash, method })
      notice('Confirming ' + short(hash) + ' on Stellar…')
    })
    remember({ ...r, method })
    let fresh = true
    try {
      await sync()
    } catch {
      fresh = false
    }
    lock(false)
    if (!fresh) {
      account()
      notice('Transaction confirmed. Refresh to get the latest balance. ' + r.hash)
      return
    }
    if (method === 'claim') {
      if (after === 'table') table()
      else if (after === 'cash') cashier()
      else {
        close()
        toast('10,000 BAY claimed on Testnet · View your receipt in Proof Center')
      }
    } else if (method === 'exchange') {
      cashier()
      $('#msg').innerHTML = 'Settled ' + fmt(Math.abs(args[0])) + ' BAY · ' + explorer(r.hash)
    } else {
      last = r.value?.draw ? r : null
      table()
      if (last) animate(r.value)
      else
        $('#msg').innerHTML =
          (method === 'enter' ? 'Ticket confirmed' : 'Card dealt') + ' · ' + explorer(r.hash)
    }
  } catch (err) {
    $('.table')?.classList.remove('spinning')
    lock(false)
    notice(errorText(err), true)
  }
}
function cashier() {
  if (!player()) {
    after = 'cash'
    return account()
  }
  modal(
    'cash',
    'Cashier',
    '<div class="between"><div><div class="fine">Chips</div><div class="amount">' +
      fmt(player().balance) +
      ' BAY</div></div><div><div class="fine">Testnet wallet</div><div class="amount">' +
      fmt(data.xlm) +
      ' XLM</div></div></div><hr>' +
      '<div class="group">' +
      btn('sell', 'BAY → XLM', 'pick ' + (!buy ? 'on' : '')) +
      btn('buy', 'XLM → BAY', 'pick ' + (buy ? 'on' : '')) +
      '</div>' +
      '<p><label for="quantity">Send ' +
      (buy ? 'test XLM' : 'BAY') +
      '</label></p><input id="quantity" type="number" min="' +
      (buy ? 0.001 : 1) +
      '" step="' +
      (buy ? 0.001 : 1) +
      '" value="' +
      (buy ? 1 : Math.min(1000, player().balance)) +
      '">' +
      '<div class="banner between"><span>You receive</span><strong id="estimate"></strong></div>' +
      '<p>1 test XLM = 1,000 BAY. Network fees apply. The vault transfers test XLM to the same wallet on redemption.</p>' +
      btn('swap', icon('arrow-left-right') + ' Confirm exchange', 'gold block') +
      '<hr><div class="between fine"><span>Vault reserve</span><span>' +
      fmt(data.vault) +
      ' test XLM</span></div><div class="between fine"><span>Chips and maximum open payouts</span><span>' +
      fmt(data.owed) +
      ' BAY</span></div>' +
      btn('proof', 'View Testnet receipts →', 'textlink block'),
  )
  $('#quantity').oninput = quote
  quote()
}
function quote() {
  const raw = $('#quantity').valueAsNumber * (buy ? rate : 1),
    units = Math.round(raw)
  let error = ''
  if (!Number.isSafeInteger(units) || units <= 0 || Math.abs(raw - units) > 0.00001)
    error = 'Use a positive whole number of BAY.'
  else if (buy && (units > 1000000 || units / rate >= data.xlm - 1))
    error = 'Keep a reserve for fees. Maximum 1,000 test XLM per exchange.'
  else if (!buy && units > player().balance) error = 'Insufficient BAY.'
  set('#estimate', error ? '—' : fmt(buy ? units : units / rate) + (buy ? ' BAY' : ' test XLM'))
  notice(error, true)
  $('[data-do=swap]').disabled = !!error || pending
  return error ? 0 : buy ? units : -units
}
function openAcademy() {
  academy({ modal, openPractice: () => openGame(7, 'XLM'), openReplay })
}
function openReplay() {
  replay({
    modal,
    btn,
    short,
    verifyRow(row) {
      proofSet = [row]
      verify(0)
    },
  })
}
function proof() {
  const own = wallet ? history() : []
  proofSet = [
    ...own,
    ...(xlmSamples.id === marketFor('XLM').id ? xlmSamples.calls.filter((r) => r.method === 'collect') : []),
    ...(arenaSamples.id === marketFor('BTC').id
      ? arenaSamples.calls.filter((r) => r.method === 'collect')
      : []),
    ...(samples.id === id ? samples.calls : []).filter(
      (v) => v.value?.draw || v.method === 'claim' || v.method === 'exchange',
    ),
  ]
  modal(
    'proof',
    'Proof Center',
    btn('replay', '▶ Replay a settled XLM match', 'gold block') +
      btn('prices', 'Inspect live prices & signatures', 'outline block') +
      '<p>Check the wallet, action and payout against Stellar Testnet. Each arena has a separate contract. Shared BAY vault · <a href="' +
      url +
      '" class="mono" target="_blank" rel="noreferrer">' +
      short(id) +
      ' ↗</a></p>' +
      '<div class="list">' +
      proofSet
        .map((x, j) => {
          const name =
            games[x.value?.game]?.[0] ||
            (x.method === 'join' || x.method === 'collect'
              ? games[x.game]?.[0] +
                ' · ' +
                (symbols.includes(x.symbol) ? x.symbol : 'BTC') +
                '/USD · ' +
                x.method
              : '') ||
            {
              claim: 'Welcome claim',
              exchange: 'Cashier',
              deal: 'Poker deal',
              enter: 'Derby ticket',
              play: 'Game',
              settle: 'Derby',
              showdown: 'Poker',
            }[x.method] ||
            'Receipt'
          return (
            (j === own.length
              ? '<h3>Recorded Testnet plays</h3>'
              : j === 0
                ? '<h3>Your transactions</h3>'
                : '') +
            btn(
              'verify' + j,
              '<strong>' + name + '</strong> <span>' + short(x.hash) + ' · Check ↗</span>',
              '',
            )
          )
        })
        .join('') +
      '</div><p>RPC history is limited. These checks verify execution and payout arithmetic. They cannot certify randomness or confidentiality.</p>',
  )
}
async function verify(j) {
  const row = proofSet[j]
  modal(
    'detail',
    'Check receipt',
    '<div class="mono">' +
      explorer(row.hash, row.hash) +
      '</div><div id="verification" class="banner">Reading Stellar Testnet…</div>' +
      (['join', 'collect'].includes(row.method)
        ? btn(row.symbol === 'XLM' ? 'prices' : 'pricesBTC', 'Inspect the live price feed', 'outline block')
        : '') +
      btn('proof', 'All receipts', 'outline block'),
  )
  const node = $('#verification')
  try {
    const live = await receipt(row.hash).catch((err) => {
      if (!row.ledger || err.message?.startsWith('Transaction failed')) throw err
      return null
    })
    const checked = live ?? (row.ledger ? await readHorizon(row) : null)
    if (!checked && samples.id === id && samples.calls.includes(row) && row.value?.draw) {
      if (expected(row.value) !== row.value.paid) throw Error('Payout mismatch in saved sample.')
      node.innerHTML =
        '<strong>Archived example · No live confirmation</strong><p>This receipt is unavailable from the RPC. Arithmetic was checked using the saved result only.</p><p>' +
        games[row.value.game][0] +
        ' · ' +
        fmt(row.value.bet) +
        ' BAY staked · ' +
        fmt(row.value.paid) +
        ' BAY returned</p><b>Payout matches the saved draw.</b>'
      return
    }
    if (!checked)
      throw Error('Pending or outside the RPC retention window. Check the explorer for archival evidence.')
    const result = checked.value
    const arena = ['join', 'collect'].includes(row.method)
    if (
      checked.contract !== (arena ? marketFor(row.symbol ?? 'BTC').id : id) ||
      checked.method !== row.method
    )
      throw Error('Contract or action mismatch.')
    if (
      arenaSamples.calls.includes(row) || xlmSamples.calls.includes(row)
        ? checked.args[0] !== row.who
        : checked.args[0] !== user() && checked.args[0] !== samples.address
    )
      throw Error('Unexpected wallet.')
    if (arena && (checked.args[1] !== row.game || checked.args[2] !== row.start))
      throw Error('Arena round mismatch.')
    if (result?.draw && expected(result) !== result.paid) throw Error('Payout mismatch.')
    if (row.ledger && (row.ledger !== checked.ledger || JSON.stringify(result) !== JSON.stringify(row.value)))
      throw Error('Recorded values differ from the ledger.')
    node.innerHTML =
      '<strong class="verified">✓ Contract call confirmed</strong><p>' +
      (live ? 'Stellar RPC' : 'Horizon archive') +
      ' · Ledger ' +
      checked.ledger +
      ' · ' +
      checked.method +
      ' · ' +
      short(checked.args[0]) +
      '</p>' +
      (result?.draw
        ? '<p>' +
          games[result.game][0] +
          ' · Draw ' +
          result.draw.join(' / ') +
          '</p><p>Stake ' +
          fmt(result.bet) +
          ' BAY · Gross payout ' +
          fmt(result.paid) +
          ' BAY</p><strong class="verified">✓ Payout matches the game rules</strong>'
        : arena
          ? games[row.game][0] +
            ' · ' +
            (row.symbol ?? 'BTC') +
            '/USD' +
            ' · ' +
            fmt(result) +
            (row.method === 'join' ? ' BAY locked' : ' BAY returned')
          : 'Returned value · ' + fmt(result)) +
      (arena
        ? '<p>Stellar confirms the contract result. One operator signs Kraken prices. Coinbase checks only the close. The receipt cannot confirm the exchange data.</p>'
        : '<p>Public Testnet execution. Randomness is outside this check.</p>')
  } catch (e) {
    node.textContent = errorText(e)
  }
}

const rank = ['', 'J', 'Q', 'K'],
  reelSymbols = ['7', '♠', '♦', '♣']
function card(n, red = false) {
  return n === undefined
    ? '<div class="face back">✦</div>'
    : '<div class="face ' + (red ? 'heart' : '') + '">' + n + '<span>' + (red ? '♥' : '♠') + '</span></div>'
}
function board() {
  const v = last?.value?.draw || []
  const [a, b, c] = v
  let body = ''
  if (game === 0)
    return (
      '<div class="race">' +
      runners.map((n, i) => '<div class="lane">' + racer(i) + '</div>').join('') +
      '</div>'
    )
  if (game === 1)
    body =
      '<div>' +
      card(rank[player()?.hand || a]) +
      'You</div><div>' +
      card(c ? undefined : rank[b], true) +
      'House</div>'
  if (game === 2)
    body = [0, 1, 2]
      .map(
        (j) =>
          '<div class="reel" style="color:' +
          ['#bb1633', '#111c34', '#cd234b', '#117960'][v[j] ?? j] +
          '">' +
          reelSymbols[v[j] ?? j] +
          '</div>',
      )
      .join('')
  if (game === 3) body = '<div class="wheel">' + roulette() + '</div>'
  if (game === 4) body = card(10) + card(6, true) + card(a)
  if (game === 5) body = '<div class="dice">' + dieIcon(a || 4) + dieIcon(b || 3) + '</div>'
  if (game === 6) body = '<div>' + card(a, true) + 'Player</div><div>' + card(b) + 'Banker</div>'
  return '<div class="table game' + game + '"><div class="faces">' + body + '</div></div>'
}
function resultText() {
  if (!last) return ''
  const {
    bet: played,
    paid,
    draw: [a, b, c],
  } = last.value
  const desc = [
    runners[a] + ' wins',
    c ? 'House folds' : rank[a] + ' vs ' + rank[b],
    paid === played ? 'Pair' : paid ? 'Triple' : 'No match',
    'Pocket ' + a,
    'Dealer ' + (16 + a),
    'Total ' + (a + b),
    a + ' vs ' + b,
  ][game]
  return (
    '<div class="result">' +
    desc +
    ' · ' +
    (paid > played ? '+' : '') +
    fmt(paid - played) +
    ' BAY &nbsp; ' +
    explorer(last.hash, 'Receipt') +
    '</div>'
  )
}
function raceClock() {
  if (game !== 0 || page !== 'table' || !data) return
  const p = player(),
    ts = data.time + Math.floor((Date.now() - clock) / 1000)
  const remaining = Math.max(0, (data.round + 1) * 60 - ts)
  const action = $('[data-do=submit]')
  set(
    '#round',
    'Round ' +
      data.round +
      ' · ' +
      data.race.count +
      '/20 tickets · ' +
      (remaining ? remaining + 's to close' : 'Closed'),
  )
  if (!action || pending || !p) return
  action.disabled = p.ticket ? remaining > 0 : remaining < 9 || data.race.count >= 20 || bet > p.balance
  if (p.ticket) action.textContent = remaining ? 'Ticket locked · ' + remaining + 's' : 'Settle & watch race'
  else if (remaining < 9) action.textContent = 'Next round opening…'
  else if (data.race.count >= 20) action.textContent = 'Round full'
  else action.textContent = 'Enter race · ' + bet + ' BAY'
}
const showArena = createArena({
  user,
  wallet: () => wallet,
  player,
  modal,
  notice,
  lock,
  busy: () => pending,
  remember,
  sync,
  errorText,
  explorer,
  short,
})
function table() {
  if (game >= 7) return showArena(game)
  const p = player(),
    [name, sub, rule, choices, action] = games[game],
    ticket = game === 0 && p?.ticket,
    hand = game === 1 && p?.hand
  const size = game === 1 ? 100 : bet
  const low = p && p.balance < size && !hand && !ticket
  const nav =
    '<div class="tabs">' +
    [
      [0, 'Derby'],
      [2, 'Slots'],
      [1, 'Cipher Poker'],
      [7, 'Trading Arena'],
    ]
      .map(
        ([i, t]) =>
          '<button class="' + (i === game ? 'active' : '') + '" data-game="' + i + '">' + t + '</button>',
      )
      .join('') +
    btn('games', 'Tables', '') +
    (game === 0 ? '<button data-do="friends" data-mode="0">Play with friends</button>' : '') +
    btn('proof', 'Proof Center', '') +
    '</div>'
  let stage =
    game === 0
      ? '<div class="derbyHead"><div><small>ROYAL DERBY</small><h3>Midnight Derby</h3><p id="round">Loading round…</p></div>' +
        racer(0) +
        '</div>'
      : '<h3>' + name + '</h3>'
  if (game !== 0 || last || ticket) stage += board()
  stage += resultText()
  if (!ticket && choices.length) {
    stage +=
      '<div class="' +
      (game === 0 ? 'runners' : 'group choice') +
      '">' +
      choices
        .map((label, i) =>
          btn(
            'pick' + i,
            game === 0
              ? '<span style="--runner:' +
                  jockeys[i] +
                  '"><small>0' +
                  (i + 1) +
                  '</small>' +
                  portrait(i) +
                  '<strong>' +
                  label +
                  '</strong><em>' +
                  [37.5, 31.25, 18.75, 12.5][i] +
                  '% chance</em></span>'
              : label,
            'pick ' + (i === pick ? 'on' : ''),
          ),
        )
        .join('') +
      '</div>'
  }
  stage += '<p>' + rule + '</p>'
  let controls =
    '<div class="eyebrow">Balance</div>' +
    btn('account', icon('coins') + (p ? fmt(p.balance) + ' BAY' : 'Connect wallet'), 'walletLink') +
    '<hr>'
  if (ticket) controls += '<div class="banner">Ticket · ' + runners[p.runner] + ' · ' + p.bet + ' BAY</div>'
  if (game !== 1 && !ticket)
    controls +=
      '<div class="between"><b>Stake</b><span class="fine">BAY</span></div><div class="stakes">' +
      [10, 25, 50, 100, 250, 500]
        .map((n) => btn('stake' + n, fmt(n), 'pick ' + (n === bet ? 'on' : '')))
        .join('') +
      '</div>'
  else if (hand) controls += '<p>100 BAY reserved for this hand.</p>'
  controls += !p
    ? btn('join', 'Claim 10,000 BAY to play', 'gold block')
    : low
      ? btn('cash', 'Visit cashier', 'gold block')
      : hand
        ? '<div class="group">' +
          btn('check', 'Check · 50 BAY') +
          btn('raise', 'Raise to 100 BAY', 'gold') +
          '</div>'
        : btn('submit', action + ' · ' + size + ' BAY', 'gold block')
  controls +=
    '<div class="between" style="margin-top:15px">' +
    btn('games', '‹ All games', 'textlink') +
    btn('proof', 'Proof Center ↗', 'textlink') +
    '</div>'
  modal(
    'table',
    'Stellar Lounge',
    nav + '<div class="lounge"><div>' + stage + '</div><aside>' + controls + '</aside></div>',
    true,
  )
  raceClock()
}
function animate({ draw: [a] }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  if (game === 3) {
    const turn = 1800 - (pockets.indexOf(a) * 360) / 37
    const wheel = $('.wheel svg')
    wheel.style.transform = 'rotate(' + turn + 'deg)'
    if (!reduced)
      wheel.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(' + turn + 'deg)' }], {
        duration: 2150,
        easing: 'cubic-bezier(.13,.54,.16,1)',
      })
  }
  if (game === 0) {
    document.querySelectorAll('.lane svg').forEach((runner, i) => {
      const end = (i === a ? 100 : 73 + ((i * 7) % 19)) + '%'
      runner.style.left = end
      if (reduced) return
      runner.animate(
        [
          { left: '0%' },
          { left: 17 + i * 3 + '%' },
          { left: 53 - i * 3 + '%' },
          { left: 68 + i * 1.5 + '%' },
          { left: end },
        ],
        3400,
      )
      runner.querySelectorAll('.leg').forEach((leg, j) =>
        leg.animate([{ transform: 'rotate(-34deg)' }, { transform: 'rotate(31deg)' }], {
          duration: 147,
          iterations: 23,
          direction: j ? 'alternate-reverse' : 'alternate',
        }),
      )
      runner.animate([{ transform: 'translateY(3px)' }, { transform: 'translateY(-2px)' }], {
        duration: 147,
        iterations: 23,
        direction: 'alternate',
      })
    })
  }
  if (!reduced && $('.result'))
    $('.result').animate(
      [{ opacity: 0 }, { opacity: 0, offset: 0.9 }, { opacity: 1 }],
      game === 0 ? 3510 : game === 3 ? 2240 : 670,
    )
}
function openGame(i, market) {
  game = i
  pick = 0
  last = null
  after = 'table'
  if (i >= 7) return showArena(i, market)
  table()
  if (i === 0) void tick()
}
let polling = false
async function tick() {
  if (polling || pending || page !== 'table' || game !== 0) return
  polling = true
  try {
    await sync()
    raceClock()
  } catch (e) {
    notice(errorText(e), true)
  } finally {
    polling = false
  }
}
setInterval(tick, 7500)
setInterval(raceClock, 500)
// Keep contract and walking IDs stable when featuring games in the menu.
const featuredGames = [7, 8]
const menuOrder = [...featuredGames, ...[...games.keys()].filter((id) => !featuredGames.includes(id))]
function list() {
  const cards = menuOrder.map((i) => {
    const [name, sub] = games[i]
    return (
      '<div class="cardwrap"><button class="tile" data-game="' +
      i +
      '">' +
      cover(i) +
      '<span><strong>' +
      name +
      '</strong><small>' +
      sub +
      '</small></span></button><button class="walk" data-walk="' +
      i +
      '" title="Walk to ' +
      name +
      '" aria-label="Walk to ' +
      name +
      '">' +
      icon('footprints') +
      '</button></div>'
    )
  })
  modal(
    'games',
    'Learn & play',
    '<div id="picker"><div class="gameGroup"><h3>Trading Arena</h3>' +
      btn('prices', 'Price checks ↗', 'textlink') +
      '</div>' +
      '<div class="mainGames">' +
      cards.slice(0, 2).join('') +
      '<div class="learnMenu">' +
      btn('academy', icon('graduation-cap') + 'Trading Academy', 'gold') +
      btn('friends', icon('users') + 'Play with friends') +
      btn('replay', '▶ XLM replay') +
      btn('leaders', 'Leaderboard') +
      '</div></div><div class="gameGroup"><h3>Leisure Arcade</h3><span class="fine">Free Testnet credits</span></div>' +
      cards.slice(2).join('') +
      '<button class="tile cashierTile" data-do="cash">' +
      icon('vault') +
      '<span><strong>Cashier</strong><small>BAY ⇄ Test XLM</small></span></button></div><p>Pick a game to play here, or select the footsteps to walk there.</p>',
    true,
  )
}
function resortMap() {
  if (!scene) return toast('The 3D resort is unavailable.')
  modal(
    'map',
    'Resort map',
    '<div class="guide"><canvas id="atlas" width="600" height="600"></canvas><div class="list">' +
      places
        .map(
          ([name], i) =>
            '<button data-place="' +
            i +
            '"><b>' +
            (i + 1) +
            '　' +
            name +
            '</b>' +
            icon('footprints') +
            '</button>',
        )
        .join('') +
      '</div></div><p>Choose a destination to walk there. Move manually or press Esc to cancel.</p>',
    true,
  )
  scene.map($('#atlas').getContext('2d'), 600, 600)
}
let audio
function chime() {
  if (!audio) return
  const o = audio.createOscillator(),
    g = audio.createGain()
  o.connect(g)
  g.connect(audio.destination)
  o.frequency.value = 740
  g.gain.value = 0.04
  g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + 0.14)
  o.start()
  o.stop(audio.currentTime + 0.15)
}
document.addEventListener('keydown', (e) => {
  if (dlg.open || e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
  const action = { r: () => openGame(7, 'XLM'), g: list, m: resortMap, h: info, f: () => friends.open() }[
    e.key.toLowerCase()
  ]
  if (action) action()
})
function info() {
  modal(
    'info',
    'How it works',
    '<p><a href="/demo.html" target="_blank" rel="noopener noreferrer">Watch the 90-second walkthrough ↗</a></p><p><button class="textlink" data-do="academy">Open Trading Academy →</button> · Guest progress stays on this device. Link a player profile in Friends to sync your Academy progress. Testnet credits are separate.</p><p>Walk with WASD or tap a path. Drag to turn, hold Shift to sprint, and press Space to jump. C changes the camera. M opens the map, G opens games, and E joins a nearby table.</p><p>Mirage Bay is a free-play, public Stellar Testnet prototype. BAY has no real-world value. Use one balance across all nine games.</p><h3>Trading Arena</h3><p>Liquidation Royale and Bull vs Bear offer separate XLM/USD and BTC/USD pools. Return to each market to collect your result. Practice runs locally with bots and uses no BAY.</p><h3>Wallet & cashier</h3><p>Claim once per address. The vault converts 1 test XLM to 1,000 BAY and back. BAY stays in contract storage. Other wallets do not display it as an asset. Test XLM pays network fees. Testnet can reset.</p><h3>What is public</h3><p>All balances, ticket choices, hands and payouts are public. The proof viewer checks settlement math, not random entropy. Random draws use the ledger PRNG. This prototype is unaudited and unsuitable for real stakes.</p><h3>Playing together</h3><p>Open Friends to invite up to 19 people to a private practice round and plaza. Room codes are for your group. Keep your profile sync code private. Public Testnet rounds stay open to all players. Derby entrants share one winner per minute. Race motion is illustrative. Cipher Poker plays against the house. Blackjack, baccarat, craps and roulette use simplified rules.</p>' +
      btn('proof', 'Open Proof Center', 'gold block'),
  )
}
document.addEventListener('click', async (e) => {
  const b = e.target.closest('button')
  if (!b || pending || b.disabled) return
  if (b.dataset.do !== 'sound') chime()
  if (b.dataset.walk !== undefined || b.dataset.place !== undefined) {
    if (!scene) return notice('Walking needs WebGL. You can still open any game here.')
    const i = Number(b.dataset.walk ?? b.dataset.place)
    const [title, ...pos] = b.dataset.walk !== undefined ? [games[i][0], ...seats[i]] : places[i]
    close()
    scene.go(pos, title)
    return
  }
  if (b.dataset.game !== undefined) return openGame(Number(b.dataset.game))
  const a = b.dataset.do
  if (!a) return
  if (a === 'verifyReplay') return
  if (a.startsWith('verify')) return verify(Number(a.slice(6)))
  if (a.startsWith('resume')) {
    const [index, market] = a.slice(6).split('-')
    return openGame(Number(index), market)
  }
  if (a.startsWith('stake') || a.startsWith('pick')) {
    if (a.startsWith('stake')) bet = Number(a.slice(5))
    else pick = Number(a.slice(4))
    last = null
    return table()
  }
  switch (a) {
    case 'friends':
      friends.open({ game: Number(b.dataset.mode), symbol: b.dataset.market })
      break
    case 'academy':
      openAcademy()
      break
    case 'prices':
    case 'pricesBTC':
      priceChecks({ modal, btn, initial: a === 'pricesBTC' ? 'BTC' : 'XLM' })
      break
    case 'royale':
      openGame(7, 'XLM')
      break
    case 'leaders':
      leaderboard({ modal, user })
      break
    case 'replay':
      openReplay()
      break
    case 'map':
      resortMap()
      break
    case 'jump':
      scene?.jump()
      break
    case 'stop':
      scene?.stop()
      break
    case 'view':
      scene?.view()
      break
    case 'wave':
      scene?.wave()
      friends.wave()
      break
    case 'full':
      try {
        if (document.fullscreenElement) await document.exitFullscreen()
        else await document.documentElement.requestFullscreen()
      } catch {
        toast('Fullscreen is unavailable in this browser.')
      }
      break
    case 'sound':
      if (audio) {
        await audio.close()
        audio = null
      } else {
        audio = new AudioContext()
        chime()
      }
      b.innerHTML = icon(audio ? 'volume-2' : 'volume-x')
      b.setAttribute('aria-label', audio ? 'Mute sounds' : 'Enable sounds')
      icons()
      break
    case 'close':
      close()
      break
    case 'account':
    case 'claim':
      after = 'account'
      account()
      break
    case 'join':
      after = 'table'
      account()
      break
    case 'guest':
    case 'freighter':
      await walletSetup(a)
      break
    case 'disconnect':
      if (source === 'guest' && page !== 'forget')
        return modal(
          'forget',
          'Forget this wallet?',
          '<p>This removes the temporary Testnet key. You will lose access to this account, its BAY and any open hands in this tab.</p>' +
            btn('disconnect', 'Forget temporary wallet', 'gold block') +
            btn('account', 'Keep wallet', 'outline block'),
        )
      sessionStorage.removeItem(memoryKey)
      wallet = null
      data = null
      source = ''
      request++
      close()
      top()
      break
    case 'refresh':
      try {
        await sync()
        account()
      } catch (err) {
        notice(errorText(err), true)
      }
      break
    case 'copy':
      try {
        await navigator.clipboard.writeText(user())
        notice('Address copied')
      } catch {
        notice('Select and copy the address above.')
      }
      break
    case 'mint':
      await transact('claim')
      break
    case 'games':
      list()
      break
    case 'cash':
      cashier()
      break
    case 'buy':
    case 'sell':
      buy = a === 'buy'
      cashier()
      break
    case 'swap': {
      let value = quote()
      if (value) await transact('exchange', [value])
      break
    }
    case 'proof':
      proof()
      break
    case 'info':
      info()
      break
    case 'check':
    case 'raise':
      await transact('showdown', [a === 'raise'])
      break
    case 'submit':
      if (game === 0)
        await (player().ticket ? transact('settle') : transact('enter', [data.round, pick, bet]))
      else if (game === 1) await transact('deal')
      else await transact('play', [game, pick, bet])
      break
    case 'menu':
      modal(
        'menu',
        'Mirage Bay',
        '<div class="list">' +
          [
            ['home', 'Resort'],
            ['games', 'Games'],
            ['cash', 'Cashier'],
            ['proof', 'Proof Center'],
            ['info', 'How it works'],
          ]
            .map(([a, t]) => btn(a, t + icon('chevron-right'), ''))
            .join('') +
          '</div>',
      )
      break
  }
})

const friends = createFriends({ modal, toast })
top()
try {
  const stored = sessionStorage.getItem(memoryKey)
  if (stored) wallet = Keypair.fromSecret(stored)
} catch {
  toast('Session storage is unavailable. Practice and replay still work.')
}
if (wallet) {
  source = 'guest'
  sync().catch(() => {
    wallet = null
    top()
    toast('Reconnect your test wallet to refresh the balance.')
  })
}
function openLink() {
  if (pending) return
  if (location.hash.startsWith('#invite=')) friends.open({ invite: location.hash.slice(8) })
  else if (location.hash === '#friends') friends.open()
  else if (location.hash === '#royale') openGame(7, 'XLM')
  else if (location.hash === '#academy') openAcademy()
  else if (location.hash === '#prices') priceChecks({ modal, btn, initial: 'XLM' })
  else if (location.hash === '#replay') openReplay()
  else if (location.hash === '#proof') proof()
  else if (location.hash === '#leaders') leaderboard({ modal, user })
}
window.addEventListener('hashchange', openLink)
openLink()
function enterPlaza() {
  import('./plaza.js')
    .then(({ plaza }) => {
      scene = plaza($('#island'), openGame, toast)
      friends.attach(scene)
    })
    .catch((err) => {
      console.error(err)
      $('#arrival').hidden = true
      $('#island').classList.add('fallback')
      if (!dlg.open) list()
    })
}
// A direct invite opens the room without allocating an unused WebGL context.
if (page === 'friends') {
  $('#arrival').hidden = true
  $('#island').classList.add('fallback')
  dlg.addEventListener('close', enterPlaza, { once: true })
} else enterPlaza()
