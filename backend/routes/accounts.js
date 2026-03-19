import express from 'express'
import prisma from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'

const router = express.Router()

// GET /api/accounts
router.get('/', authenticate, async (req, res) => {
  try {
    const accounts = await prisma.account.findMany({
      where: { userId: req.user.id, isActive: true },
      orderBy: { createdAt: 'asc' }
    })
    res.json(accounts)
  } catch (error) {
    res.status(500).json({ error: 'Данс татахад алдаа гарлаа' })
  }
})

// POST /api/accounts/create  — self-service new account
router.post('/create', authenticate, async (req, res) => {
  try {
    const { accountType, accountNumber } = req.body

    const allowed = ['CHECKING', 'SAVINGS', 'CREDIT']
    if (!accountType || !allowed.includes(accountType)) {
      return res.status(400).json({ error: 'Дансны төрөл буруу байна' })
    }

    // Limit: max 5 accounts per user
    const count = await prisma.account.count({ where: { userId: req.user.id, isActive: true } })
    if (count >= 5) {
      return res.status(400).json({ error: 'Нэг хэрэглэгч хамгийн ихдээ 5 данстай байж болно' })
    }

    // Ensure account number is unique
    let accNum = accountNumber
    if (!accNum) {
      accNum = 'BNK' + Math.floor(Math.random() * 9000000000 + 1000000000)
    }
    const existing = await prisma.account.findUnique({ where: { accountNumber: accNum } })
    if (existing) {
      accNum = 'BNK' + Math.floor(Math.random() * 9000000000 + 1000000000)
    }

    const account = await prisma.account.create({
      data: {
        accountNumber: accNum,
        accountType,
        balance: 0.00,
        currency: 'MNT',
        userId: req.user.id,
      }
    })

    res.status(201).json({ message: 'Данс амжилттай нээгдлээ', account })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Данс нээхэд алдаа гарлаа' })
  }
})

// GET /api/accounts/:id
router.get('/:id', authenticate, async (req, res) => {
  try {
    const account = await prisma.account.findFirst({
      where: { id: req.params.id, userId: req.user.id }
    })
    if (!account) return res.status(404).json({ error: 'Данс олдсонгүй' })
    res.json(account)
  } catch (error) {
    res.status(500).json({ error: 'Данс татахад алдаа гарлаа' })
  }
})

export default router
