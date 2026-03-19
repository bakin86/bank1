import { PrismaClient } from '@prisma/client'
import bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

// ── Helpers ──────────────────────────────────────────────────────────────────
const genVaultAcc  = () => 'BNK' + Math.floor(Math.random() * 9_000_000_000 + 1_000_000_000)
const genExtAcc    = (pfx) => pfx + Math.floor(Math.random() * 90_000_000 + 10_000_000)
const genRef       = () => { const c='ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'; let r='TXN'; for(let i=0;i<10;i++) r+=c[Math.floor(Math.random()*c.length)]; return r }
const rnd          = (min, max) => parseFloat((Math.random()*(max-min)+min).toFixed(2))
const daysAgo      = (n) => { const d=new Date(); d.setDate(d.getDate()-n); return d }
const randDaysAgo  = (a,b) => daysAgo(Math.floor(Math.random()*(b-a)+a))
const pick         = (arr) => arr[Math.floor(Math.random()*arr.length)]

// ── Mongolian banks ───────────────────────────────────────────────────────────
const BANKS = {
  KHAN:     { name: 'Хаан Банк',       code: 'KHAN'   },
  GOLOMT:   { name: 'Голомт Банк',     code: 'GOLOMT' },
  TDB:      { name: 'ТД Банк',          code: 'TDB'    },
  XAC:      { name: 'ХАС Банк',         code: 'XAC'    },
  STATE:    { name: 'Төрийн Банк',      code: 'STATE'  },
  ARD:      { name: 'Ард Банк',          code: 'ARD'    },
  CAPITRON: { name: 'Капитрон Банк',    code: 'CAP'    },
  BOGD:     { name: 'Богд Банк',         code: 'BOGD'   },
}

// ── Users ────────────────────────────────────────────────────────────────────
const USERS = [
  { email: 'bold.gantulga@example.mn',       password: 'password123', firstName: 'Болд',        lastName: 'Гантулга',   phone: '+976 9911 2233', role: 'CUSTOMER' },
  { email: 'oyunaa.davaasuren@example.mn',   password: 'password123', firstName: 'Оюунаа',      lastName: 'Давааcүрэн', phone: '+976 9922 3344', role: 'CUSTOMER' },
  { email: 'munkh.erdene@example.mn',        password: 'password123', firstName: 'Мөнх',        lastName: 'Эрдэнэ',     phone: '+976 9933 4455', role: 'CUSTOMER' },
  { email: 'nominchimeg.bat@example.mn',     password: 'password123', firstName: 'Номинчимэг',  lastName: 'Бат',        phone: '+976 9944 5566', role: 'CUSTOMER' },
  { email: 'gantsogt.sukhbaatar@example.mn', password: 'password123', firstName: 'Гантсогт',    lastName: 'Сүхбаатар',  phone: '+976 9955 6677', role: 'CUSTOMER' },
  { email: 'enkhjin.otgon@example.mn',       password: 'password123', firstName: 'Энхжин',      lastName: 'Отгон',      phone: '+976 9966 7788', role: 'CUSTOMER' },
  { email: 'tsolmon.dorj@example.mn',        password: 'password123', firstName: 'Цолмон',      lastName: 'Дорж',       phone: '+976 9977 8899', role: 'CUSTOMER' },
  { email: 'admin@vault.mn',                 password: 'admin1234',   firstName: 'Админ',       lastName: 'Vault',      phone: '+976 7700 0001', role: 'ADMIN'    },
  { email: 'teller@vault.mn',                password: 'teller123',   firstName: 'Кассир',      lastName: 'Vault',      phone: '+976 7700 0002', role: 'TELLER'   },
]

// Vault internal accounts per user
const VAULT_ACCOUNTS = {
  'bold.gantulga@example.mn':       [{ type: 'CHECKING', balance: 4_250_000 }, { type: 'SAVINGS', balance: 15_800_000 }],
  'oyunaa.davaasuren@example.mn':   [{ type: 'CHECKING', balance: 2_100_000 }, { type: 'SAVINGS', balance: 9_500_000 }, { type: 'CREDIT', balance: 750_000 }],
  'munkh.erdene@example.mn':        [{ type: 'CHECKING', balance: 680_000  }, { type: 'SAVINGS', balance: 2_400_000 }],
  'nominchimeg.bat@example.mn':     [{ type: 'CHECKING', balance: 8_900_000 }, { type: 'SAVINGS', balance: 32_000_000 }],
  'gantsogt.sukhbaatar@example.mn': [{ type: 'CHECKING', balance: 1_350_000 }],
  'enkhjin.otgon@example.mn':       [{ type: 'CHECKING', balance: 3_600_000 }, { type: 'SAVINGS', balance: 7_200_000 }],
  'tsolmon.dorj@example.mn':        [{ type: 'CHECKING', balance: 920_000  }],
  'admin@vault.mn':                 [{ type: 'CHECKING', balance: 0 }],
  'teller@vault.mn':                [{ type: 'CHECKING', balance: 0 }],
}

// External bank accounts — realistic Mongolian bank accounts per user
const EXTERNAL_ACCOUNTS = {
  'bold.gantulga@example.mn': [
    { bank: 'KHAN',   type: 'CHECKING', holder: 'BOLD GANTULGA',        note: 'Цалингийн данс'       },
    { bank: 'GOLOMT', type: 'SAVINGS',  holder: 'BOLD GANTULGA',        note: 'Хуримтлалын данс'     },
  ],
  'oyunaa.davaasuren@example.mn': [
    { bank: 'TDB',    type: 'CHECKING', holder: 'OYUNAA DAVAASUREN',     note: 'Ажлын данс'           },
    { bank: 'XAC',    type: 'CREDIT',   holder: 'OYUNAA DAVAASUREN',     note: 'Зээлийн карт'         },
  ],
  'munkh.erdene@example.mn': [
    { bank: 'STATE',  type: 'CHECKING', holder: 'MUNKH ERDENE',          note: 'Тэтгэврийн данс'      },
  ],
  'nominchimeg.bat@example.mn': [
    { bank: 'KHAN',   type: 'CHECKING', holder: 'NOMINCHIMEG BAT',       note: 'Бизнесийн данс'       },
    { bank: 'GOLOMT', type: 'SAVINGS',  holder: 'NOMINCHIMEG BAT',       note: 'Хөрөнгө оруулалт'    },
    { bank: 'TDB',    type: 'CHECKING', holder: 'NOMINCHIMEG BAT',       note: 'Гадаад валютын данс'  },
  ],
  'gantsogt.sukhbaatar@example.mn': [
    { bank: 'ARD',    type: 'CHECKING', holder: 'GANTSOGT SUKHBAATAR',   note: 'Хувийн данс'          },
  ],
  'enkhjin.otgon@example.mn': [
    { bank: 'CAPITRON',type:'CHECKING', holder: 'ENKHJIN OTGON',         note: 'Үндсэн данс'          },
    { bank: 'BOGD',   type: 'SAVINGS',  holder: 'ENKHJIN OTGON',         note: 'Хадгаламж'            },
  ],
  'tsolmon.dorj@example.mn': [
    { bank: 'KHAN',   type: 'CHECKING', holder: 'TSOLMON DORJ',          note: 'Цалингийн данс'       },
    { bank: 'STATE',  type: 'SAVINGS',  holder: 'TSOLMON DORJ',          note: 'Нийгмийн даатгал'     },
  ],
}

// Shimtgel (fee) descriptions
const SHIMTGEL_DESC = [
  'Шилжүүлгийн шимтгэл — Хаан Банк',
  'Гүйлгээний шимтгэл',
  'Карт үйлчилгээний хөлс',
  'Данс хөтлөлтийн шимтгэл',
  'Гадаад шилжүүлгийн шимтгэл',
  'SMS мэдэгдлийн шимтгэл',
  'ATM ашиглалтын шимтгэл',
  'Интернет банкны шимтгэл',
  'Голомт Банк шилжүүлгийн хөлс',
  'ТД Банк гүйлгээний шимтгэл',
]

const WITHDRAWAL_DESC = [
  'ATM зарлага — Сүхбаатар талбай', 'ATM зарлага — Нисэх буудал',
  'Бэлэн мөнгө авах', 'Төлбөр — нийтийн үйлчилгээ',
  'Төлбөр — интернет', 'Дэлгүүрийн худалдан авалт',
  'Шатахуун', 'Эмийн сан', 'Онлайн худалдан авалт',
  'Захиалгын үйлчилгээ', 'Ресторан', 'Кофе', 'Унааны зардал',
]

// ── Main ─────────────────────────────────────────────────────────────────────
async function main() {
  console.log('🌱 Монгол өгөгдөл ачаалж байна...\n')

  console.log('  Одоо байгаа өгөгдлийг устгаж байна...')
  await prisma.transaction.deleteMany()
  await prisma.externalAccount.deleteMany()
  await prisma.account.deleteMany()
  await prisma.user.deleteMany()
  console.log('  Дууслаа.\n')

  // ── Create users + vault accounts ──────────────────────────────────────────
  console.log('  Хэрэглэгч болон дансуудыг үүсгэж байна...')
  const createdUsers = {}

  for (const u of USERS) {
    const hashed = await bcrypt.hash(u.password, 12)
    const configs = VAULT_ACCOUNTS[u.email] || []

    const user = await prisma.user.create({
      data: {
        email: u.email, password: hashed,
        firstName: u.firstName, lastName: u.lastName,
        phone: u.phone, role: u.role,
        accounts: {
          create: configs.map(c => ({
            accountNumber: genVaultAcc(),
            accountType: c.type,
            balance: c.balance,
            currency: 'MNT',
          }))
        }
      },
      include: { accounts: true }
    })

    createdUsers[u.email] = user
    console.log(`    [${u.role.padEnd(8)}] ${u.firstName} ${u.lastName} — ${user.accounts.length} Vault данс`)
  }

  // ── Create external bank accounts ──────────────────────────────────────────
  console.log('\n  Гадаад банкны дансуудыг үүсгэж байна...')
  const extAccountsByUser = {}

  for (const [email, extList] of Object.entries(EXTERNAL_ACCOUNTS)) {
    const user = createdUsers[email]
    if (!user) continue

    const created = []
    for (const ext of extList) {
      const bank = BANKS[ext.bank]
      const accNum = genExtAcc(bank.code.slice(0,3).toUpperCase())
      const ea = await prisma.externalAccount.create({
        data: {
          bankName:      bank.name,
          bankCode:      bank.code,
          accountNumber: accNum,
          accountHolder: ext.holder,
          accountType:   ext.type,
          currency:      'MNT',
          note:          ext.note,
          userId:        user.id,
        }
      })
      created.push(ea)
      console.log(`    ${user.firstName} ${user.lastName} → ${bank.name} ${accNum} (${ext.note})`)
    }
    extAccountsByUser[email] = created
  }

  // ── Transaction helpers ─────────────────────────────────────────────────────
  const txData = []

  const addDeposit = (acc, amount, desc, createdAt) => {
    const before = parseFloat(acc.balance)
    txData.push({ amount, type: 'DEPOSIT', status: 'COMPLETED', description: desc,
      reference: genRef(), toAccountId: acc.id, fromAccountId: null,
      userId: acc.userId, balanceBefore: before, balanceAfter: before + amount, createdAt })
  }

  const addWithdrawal = (acc, amount, desc, createdAt) => {
    const before = parseFloat(acc.balance)
    txData.push({ amount, type: 'WITHDRAWAL', status: 'COMPLETED', description: desc,
      reference: genRef(), fromAccountId: acc.id, toAccountId: null,
      userId: acc.userId, balanceBefore: before, balanceAfter: Math.max(0, before - amount), createdAt })
  }

  // Internal Vault-to-Vault transfer (both sides recorded)
  const addTransfer = (from, to, amount, desc, createdAt) => {
    const fb = parseFloat(from.balance), tb = parseFloat(to.balance)
    txData.push({ amount, type: 'TRANSFER', status: 'COMPLETED', description: desc,
      reference: genRef(), fromAccountId: from.id, toAccountId: to.id,
      userId: from.userId, balanceBefore: fb, balanceAfter: fb - amount, createdAt })
    txData.push({ amount, type: 'TRANSFER', status: 'COMPLETED', description: desc,
      reference: genRef(), fromAccountId: from.id, toAccountId: to.id,
      userId: to.userId, balanceBefore: tb, balanceAfter: tb + amount, createdAt })
  }

  // External transfer out (recorded as WITHDRAWAL with bank name in desc)
  const addExternalOut = (acc, amount, extAcc, desc, createdAt) => {
    const before = parseFloat(acc.balance)
    txData.push({ amount, type: 'WITHDRAWAL', status: 'COMPLETED',
      description: `${extAcc.bankName} → ${extAcc.accountNumber} · ${desc}`,
      reference: genRef(), fromAccountId: acc.id, toAccountId: null,
      userId: acc.userId, balanceBefore: before, balanceAfter: Math.max(0, before - amount), createdAt })
  }

  // Shimtgel / fee (PAYMENT type)
  const addShimtgel = (acc, amount, desc, createdAt) => {
    const before = parseFloat(acc.balance)
    txData.push({ amount, type: 'PAYMENT', status: 'COMPLETED', description: desc,
      reference: genRef(), fromAccountId: acc.id, toAccountId: null,
      userId: acc.userId, balanceBefore: before, balanceAfter: Math.max(0, before - amount), createdAt })
  }

  console.log('\n  Гүйлгээний түүх үүсгэж байна...')

  // ── Болд Гантулга ─────────────────────────────────────────────────────────
  const bold         = createdUsers['bold.gantulga@example.mn']
  const boldCheck    = bold.accounts.find(a => a.accountType === 'CHECKING')
  const boldSave     = bold.accounts.find(a => a.accountType === 'SAVINGS')
  const boldExt      = extAccountsByUser['bold.gantulga@example.mn'] || []

  for (let m = 6; m >= 1; m--) {
    const d = new Date(); d.setMonth(d.getMonth() - m); d.setDate(1)
    addDeposit(boldCheck, 2_200_000, 'Цалингийн шилжүүлэг — Монголын Алт ХХК', d)
  }
  for (let i = 0; i < 6; i++) {
    addWithdrawal(boldCheck, 600_000, 'Түрээсийн төлбөр', randDaysAgo(i*30, i*30+5))
    addWithdrawal(boldCheck, rnd(40_000,90_000), 'Төлбөр — нийтийн үйлчилгээ', randDaysAgo(i*30+3, i*30+7))
    addShimtgel(boldCheck, rnd(1_000, 3_000), 'Данс хөтлөлтийн шимтгэл', randDaysAgo(i*30+1, i*30+2))
  }
  addTransfer(boldCheck, boldSave, 500_000, 'Сарын хадгаламж', daysAgo(5))
  addTransfer(boldCheck, boldSave, 300_000, 'Яаралтай сан', daysAgo(35))
  addTransfer(boldCheck, boldSave, 500_000, 'Сарын хадгаламж', daysAgo(65))
  if (boldExt[0]) addExternalOut(boldCheck, 800_000, boldExt[0], 'Түрээс — Хаан Банк данс руу', daysAgo(20))
  if (boldExt[1]) addExternalOut(boldSave, 1_000_000, boldExt[1], 'Голомт хуримтлал', daysAgo(50))
  addShimtgel(boldCheck, 2_500, 'Шилжүүлгийн шимтгэл — Хаан Банк', daysAgo(20))
  addShimtgel(boldCheck, 5_000, 'Гадаад шилжүүлгийн шимтгэл', daysAgo(50))
  addShimtgel(boldCheck, 1_000, 'SMS мэдэгдлийн шимтгэл', daysAgo(30))
  for (let i = 0; i < 15; i++)
    addWithdrawal(boldCheck, rnd(5_000, 50_000), pick(WITHDRAWAL_DESC), randDaysAgo(1, 90))

  // ── Оюунаа Давааcүрэн ────────────────────────────────────────────────────
  const oyunaa      = createdUsers['oyunaa.davaasuren@example.mn']
  const oyunaaCheck = oyunaa.accounts.find(a => a.accountType === 'CHECKING')
  const oyunaaSave  = oyunaa.accounts.find(a => a.accountType === 'SAVINGS')
  const oyunaaCredit= oyunaa.accounts.find(a => a.accountType === 'CREDIT')
  const oyunaaExt   = extAccountsByUser['oyunaa.davaasuren@example.mn'] || []

  for (let m = 4; m >= 1; m--) {
    const d = new Date(); d.setMonth(d.getMonth()-m); d.setDate(15)
    addDeposit(oyunaaCheck, 1_800_000, 'Шууд шилжүүлэг — цалин', d)
  }
  for (let i = 0; i < 12; i++)
    addWithdrawal(oyunaaCheck, rnd(10_000, 120_000), pick(WITHDRAWAL_DESC), randDaysAgo(1, 60))
  addTransfer(oyunaaCheck, oyunaaSave, 300_000, 'Хадгаламж', daysAgo(10))
  addTransfer(oyunaaCheck, oyunaaSave, 200_000, 'Аяллын сан', daysAgo(40))
  addDeposit(oyunaaCredit, 1_000_000, 'Кредит эх үүсвэр', daysAgo(20))
  addWithdrawal(oyunaaCredit, 250_000, 'Онлайн худалдан авалт', daysAgo(15))
  if (oyunaaExt[0]) addExternalOut(oyunaaCheck, 500_000, oyunaaExt[0], 'ТД ажлын данс руу', daysAgo(14))
  addShimtgel(oyunaaCheck, 3_500, 'Гүйлгээний шимтгэл', daysAgo(10))
  addShimtgel(oyunaaCheck, 2_000, 'Карт үйлчилгээний хөлс', daysAgo(25))
  addShimtgel(oyunaaCheck, 1_500, 'Интернет банкны шимтгэл', daysAgo(40))
  addShimtgel(oyunaaCredit, 8_000, 'Зээлийн карт жилийн хөлс', daysAgo(15))

  // ── Мөнх Эрдэнэ ──────────────────────────────────────────────────────────
  const munkh      = createdUsers['munkh.erdene@example.mn']
  const munkhCheck = munkh.accounts.find(a => a.accountType === 'CHECKING')
  const munkhSave  = munkh.accounts.find(a => a.accountType === 'SAVINGS')
  const munkhExt   = extAccountsByUser['munkh.erdene@example.mn'] || []

  addDeposit(munkhCheck, 1_100_000, 'Шууд шилжүүлэг — цалин', daysAgo(5))
  addDeposit(munkhCheck, 1_100_000, 'Шууд шилжүүлэг — цалин', daysAgo(35))
  addDeposit(munkhCheck, 1_100_000, 'Шууд шилжүүлэг — цалин', daysAgo(65))
  for (let i = 0; i < 8; i++)
    addWithdrawal(munkhCheck, rnd(10_000, 80_000), pick(WITHDRAWAL_DESC), randDaysAgo(1, 60))
  addTransfer(munkhCheck, munkhSave, 150_000, 'Хадгаламж', daysAgo(30))
  if (munkhExt[0]) addExternalOut(munkhCheck, 200_000, munkhExt[0], 'Тэтгэвэр данс нөхөх', daysAgo(35))
  addShimtgel(munkhCheck, 1_500, 'Данс хөтлөлтийн шимтгэл', daysAgo(35))
  addShimtgel(munkhCheck, 2_000, 'ATM ашиглалтын шимтгэл', daysAgo(20))

  // ── Номинчимэг Бат ────────────────────────────────────────────────────────
  const nomin      = createdUsers['nominchimeg.bat@example.mn']
  const nominCheck = nomin.accounts.find(a => a.accountType === 'CHECKING')
  const nominSave  = nomin.accounts.find(a => a.accountType === 'SAVINGS')
  const nominExt   = extAccountsByUser['nominchimeg.bat@example.mn'] || []

  addDeposit(nominCheck, 5_000_000, 'Зөвлөхийн гэрээний орлого', daysAgo(3))
  addDeposit(nominCheck, 3_500_000, 'Нэхэмжлэлийн төлбөр — Альфа төсөл', daysAgo(18))
  addDeposit(nominCheck, 2_000_000, 'Хөрөнгө оруулалтын ногдол ашиг', daysAgo(32))
  addDeposit(nominSave, 10_000_000, 'Брокерийн хадгаламж шилжүүлэг', daysAgo(45))
  addDeposit(nominSave,  7_000_000, 'Бонус орлого', daysAgo(90))
  addTransfer(nominCheck, nominSave, 2_000_000, 'Сарын хадгаламж', daysAgo(7))
  addTransfer(nominCheck, nominSave, 1_500_000, 'Яаралтай нөөц', daysAgo(37))
  if (nominExt[0]) addExternalOut(nominCheck, 2_000_000, nominExt[0], 'Бизнесийн данс нөхөх', daysAgo(10))
  if (nominExt[1]) addExternalOut(nominSave,  3_000_000, nominExt[1], 'Голомт хөрөнгө оруулалт', daysAgo(46))
  if (nominExt[2]) addExternalOut(nominCheck, 1_500_000, nominExt[2], 'Валютын данс шилжүүлэг', daysAgo(25))
  addShimtgel(nominCheck, 10_000, 'Гадаад шилжүүлгийн шимтгэл', daysAgo(10))
  addShimtgel(nominCheck,  5_000, 'Шилжүүлгийн шимтгэл — Голомт Банк', daysAgo(46))
  addShimtgel(nominCheck,  3_000, 'ТД Банк гүйлгээний шимтгэл', daysAgo(25))
  addShimtgel(nominCheck,  2_000, 'SMS мэдэгдлийн шимтгэл', daysAgo(30))
  for (let i = 0; i < 10; i++)
    addWithdrawal(nominCheck, rnd(50_000, 400_000), pick(WITHDRAWAL_DESC), randDaysAgo(1, 45))

  // ── Гантсогт Сүхбаатар ───────────────────────────────────────────────────
  const gantsogt      = createdUsers['gantsogt.sukhbaatar@example.mn']
  const gantsogtCheck = gantsogt.accounts.find(a => a.accountType === 'CHECKING')
  const gantsogtExt   = extAccountsByUser['gantsogt.sukhbaatar@example.mn'] || []

  addDeposit(gantsogtCheck, 1_500_000, 'Анхны орлого', daysAgo(10))
  addDeposit(gantsogtCheck,   800_000, 'Нэмэлт орлого', daysAgo(5))
  for (let i = 0; i < 4; i++)
    addWithdrawal(gantsogtCheck, rnd(20_000, 100_000), pick(WITHDRAWAL_DESC), randDaysAgo(1, 10))
  if (gantsogtExt[0]) addExternalOut(gantsogtCheck, 300_000, gantsogtExt[0], 'Ард Банк данс руу', daysAgo(6))
  addShimtgel(gantsogtCheck, 1_500, 'Гүйлгээний шимтгэл', daysAgo(6))

  // ── Энхжин Отгон ─────────────────────────────────────────────────────────
  const enkhjin      = createdUsers['enkhjin.otgon@example.mn']
  const enkhjinCheck = enkhjin.accounts.find(a => a.accountType === 'CHECKING')
  const enkhjinSave  = enkhjin.accounts.find(a => a.accountType === 'SAVINGS')
  const enkhjinExt   = extAccountsByUser['enkhjin.otgon@example.mn'] || []

  for (let m = 5; m >= 1; m--) {
    const d = new Date(); d.setMonth(d.getMonth()-m); d.setDate(5)
    addDeposit(enkhjinCheck, 1_500_000, 'Цалингийн шилжүүлэг — ЭнэржиМон ХХК', d)
  }
  addTransfer(enkhjinCheck, enkhjinSave, 400_000, 'Сарын хадгаламж', daysAgo(8))
  addTransfer(enkhjinCheck, enkhjinSave, 250_000, 'Нэмэлт хадгаламж', daysAgo(38))
  if (enkhjinExt[0]) addExternalOut(enkhjinCheck, 600_000, enkhjinExt[0], 'Капитрон үндсэн данс', daysAgo(15))
  if (enkhjinExt[1]) addExternalOut(enkhjinSave,  500_000, enkhjinExt[1], 'Богд хадгаламж', daysAgo(38))
  for (let i = 0; i < 8; i++)
    addWithdrawal(enkhjinCheck, rnd(15_000, 90_000), pick(WITHDRAWAL_DESC), randDaysAgo(1, 50))
  addShimtgel(enkhjinCheck, 2_500, 'Шилжүүлгийн шимтгэл — Капитрон Банк', daysAgo(15))
  addShimtgel(enkhjinCheck, 2_500, 'Шилжүүлгийн шимтгэл — Богд Банк', daysAgo(38))
  addShimtgel(enkhjinCheck, 1_000, 'Карт үйлчилгээний хөлс', daysAgo(5))

  // ── Цолмон Дорж ──────────────────────────────────────────────────────────
  const tsolmon      = createdUsers['tsolmon.dorj@example.mn']
  const tsolmonCheck = tsolmon.accounts.find(a => a.accountType === 'CHECKING')
  const tsolmonExt   = extAccountsByUser['tsolmon.dorj@example.mn'] || []

  addDeposit(tsolmonCheck, 900_000, 'Цалингийн шилжүүлэг', daysAgo(7))
  addDeposit(tsolmonCheck, 900_000, 'Цалингийн шилжүүлэг', daysAgo(37))
  for (let i = 0; i < 6; i++)
    addWithdrawal(tsolmonCheck, rnd(10_000, 70_000), pick(WITHDRAWAL_DESC), randDaysAgo(1, 37))
  if (tsolmonExt[0]) addExternalOut(tsolmonCheck, 250_000, tsolmonExt[0], 'Хаан Банк цалингийн данс', daysAgo(8))
  if (tsolmonExt[1]) addExternalOut(tsolmonCheck, 100_000, tsolmonExt[1], 'Нийгмийн даатгал', daysAgo(37))
  addShimtgel(tsolmonCheck, 2_000, 'Шилжүүлгийн шимтгэл — Хаан Банк', daysAgo(8))
  addShimtgel(tsolmonCheck, 1_500, 'ATM ашиглалтын шимтгэл', daysAgo(20))

  // ── Хэрэглэгч хоорондын шилжүүлэг ───────────────────────────────────────
  addTransfer(boldCheck,    oyunaaCheck,    120_000, 'Хамтарсан зооны зардал',      daysAgo(12))
  addTransfer(oyunaaCheck,  munkhCheck,      80_000, 'Хуваалцсан зардал',           daysAgo(8))
  addTransfer(nominCheck,   boldCheck,      500_000, 'Нэхэмжлэлийн төлбөр',        daysAgo(22))
  addTransfer(munkhCheck,   oyunaaCheck,     50_000, 'Өнгөрсөн долоо хоногийн өр', daysAgo(3))
  addTransfer(boldCheck,    gantsogtCheck,  200_000, 'Ах дүүгийн дэмжлэг',         daysAgo(7))
  addTransfer(enkhjinCheck, boldCheck,      150_000, 'Найрын зардал хуваах',        daysAgo(4))
  addTransfer(nominCheck,   enkhjinCheck,   300_000, 'Ажлын урамшуулал',            daysAgo(16))
  addTransfer(tsolmonCheck, munkhCheck,      70_000, 'Хувийн зардал',               daysAgo(9))

  // Insert all
  txData.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt))
  console.log(`\n  ${txData.length} гүйлгээ оруулж байна...`)
  await prisma.transaction.createMany({ data: txData })

  // ── Summary ───────────────────────────────────────────────────────────────
  console.log('\n══════════════════════════════════════════════════════════════════')
  console.log('  Seed амжилттай дууслаа!\n')
  console.log('  Нэвтрэх мэдээлэл:')
  console.log('══════════════════════════════════════════════════════════════════')

  const logins = [
    { role:'CUSTOMER', name:'Болд Гантулга',         email:'bold.gantulga@example.mn',       pw:'password123' },
    { role:'CUSTOMER', name:'Оюунаа Давааcүрэн',     email:'oyunaa.davaasuren@example.mn',   pw:'password123' },
    { role:'CUSTOMER', name:'Мөнх Эрдэнэ',           email:'munkh.erdene@example.mn',        pw:'password123' },
    { role:'CUSTOMER', name:'Номинчимэг Бат',         email:'nominchimeg.bat@example.mn',     pw:'password123' },
    { role:'CUSTOMER', name:'Гантсогт Сүхбаатар',    email:'gantsogt.sukhbaatar@example.mn', pw:'password123' },
    { role:'CUSTOMER', name:'Энхжин Отгон',           email:'enkhjin.otgon@example.mn',       pw:'password123' },
    { role:'CUSTOMER', name:'Цолмон Дорж',            email:'tsolmon.dorj@example.mn',        pw:'password123' },
    { role:'ADMIN',    name:'Админ Vault',             email:'admin@vault.mn',                 pw:'admin1234'   },
    { role:'TELLER',   name:'Кассир Vault',            email:'teller@vault.mn',                pw:'teller123'   },
  ]
  for (const u of logins)
    console.log(`  [${u.role.padEnd(8)}] ${u.name.padEnd(22)} ${u.email.padEnd(38)} / ${u.pw}`)

  console.log('\n  Vault дансны дугаарууд:')
  const typeMap = { CHECKING:'Харилцах', SAVINGS:'Хадгаламж', CREDIT:'Кредит' }
  for (const [email, user] of Object.entries(createdUsers)) {
    for (const acc of user.accounts) {
      const bal = parseFloat(acc.balance).toLocaleString('mn-MN')
      console.log(`    ${acc.accountNumber}  ${(typeMap[acc.accountType]||acc.accountType).padEnd(12)}  ₮${bal.padStart(14)}  (${user.firstName} ${user.lastName})`)
    }
  }

  console.log('\n  Гадаад банкны данснууд:')
  for (const [email, extList] of Object.entries(extAccountsByUser)) {
    const user = createdUsers[email]
    for (const ea of extList)
      console.log(`    ${ea.accountNumber.padEnd(14)}  ${ea.bankName.padEnd(16)}  ${ea.note}  (${user.firstName} ${user.lastName})`)
  }

  const shimtgelCount = txData.filter(t => t.type === 'PAYMENT').length
  const extOutCount   = txData.filter(t => t.type === 'WITHDRAWAL' && t.description?.includes('→')).length
  console.log(`\n  Нийт гүйлгээ: ${txData.length}`)
  console.log(`  Шимтгэл: ${shimtgelCount}`)
  console.log(`  Гадаад шилжүүлэг: ${extOutCount}`)
  console.log('══════════════════════════════════════════════════════════════════\n')
}

main()
  .catch(e => { console.error('Seed амжилтгүй:', e); process.exit(1) })
  .finally(() => prisma.$disconnect())
