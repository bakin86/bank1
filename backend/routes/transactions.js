import express from 'express'
import prisma from '../lib/prisma.js'
import { authenticate } from '../middleware/auth.js'

const router = express.Router()

const generateReference = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let ref = 'TXN'
  for (let i = 0; i < 10; i++) ref += chars[Math.floor(Math.random() * chars.length)]
  return ref
}

// GET /api/transactions
router.get('/', authenticate, async (req, res) => {
  try {
    const { page = 1, limit = 20 } = req.query
    const skip = (parseInt(page) - 1) * parseInt(limit)

    // Get current user's account IDs — used by frontend to classify direction
    const userAccounts = await prisma.account.findMany({
      where: { userId: req.user.id },
      select: { id: true }
    })
    const myAccountIds = userAccounts.map(a => a.id)

    const where = { userId: req.user.id }

    const [transactions, total] = await Promise.all([
      prisma.transaction.findMany({
        where,
        include: {
          fromAccount: { select: { accountNumber: true, accountType: true, userId: true } },
          toAccount:   { select: { accountNumber: true, accountType: true, userId: true } }
        },
        orderBy: { createdAt: 'desc' },
        skip,
        take: parseInt(limit)
      }),
      prisma.transaction.count({ where })
    ])

    res.json({
      transactions,
      myAccountIds,   // <-- frontend uses this to determine direction
      pagination: {
        page: parseInt(page),
        limit: parseInt(limit),
        total,
        pages: Math.ceil(total / parseInt(limit))
      }
    })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Failed to fetch transactions' })
  }
})

// POST /api/transactions/deposit
router.post('/deposit', authenticate, async (req, res) => {
  try {
    const { accountId, amount, description } = req.body
    if (!accountId || !amount || isNaN(amount) || parseFloat(amount) <= 0)
      return res.status(400).json({ error: 'Valid account and amount required' })

    const account = await prisma.account.findFirst({
      where: { id: accountId, userId: req.user.id, isActive: true }
    })
    if (!account) return res.status(404).json({ error: 'Account not found' })

    const depositAmount = parseFloat(amount)
    const balanceBefore = parseFloat(account.balance)
    const balanceAfter  = balanceBefore + depositAmount

    const [updatedAccount, transaction] = await prisma.$transaction([
      prisma.account.update({ where: { id: accountId }, data: { balance: { increment: depositAmount } } }),
      prisma.transaction.create({
        data: {
          amount: depositAmount, type: 'DEPOSIT', status: 'COMPLETED',
          description: description || 'Deposit', reference: generateReference(),
          toAccountId: accountId, userId: req.user.id, balanceBefore, balanceAfter,
        }
      })
    ])

    res.status(201).json({ message: 'Deposit successful', transaction, balance: updatedAccount.balance })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Deposit failed' })
  }
})

// POST /api/transactions/withdraw
router.post('/withdraw', authenticate, async (req, res) => {
  try {
    const { accountId, amount, description } = req.body
    if (!accountId || !amount || isNaN(amount) || parseFloat(amount) <= 0)
      return res.status(400).json({ error: 'Valid account and amount required' })

    const account = await prisma.account.findFirst({
      where: { id: accountId, userId: req.user.id, isActive: true }
    })
    if (!account) return res.status(404).json({ error: 'Account not found' })

    const withdrawAmount = parseFloat(amount)
    const balanceBefore  = parseFloat(account.balance)
    if (balanceBefore < withdrawAmount) return res.status(400).json({ error: 'Insufficient funds' })

    const balanceAfter = balanceBefore - withdrawAmount

    const [updatedAccount, transaction] = await prisma.$transaction([
      prisma.account.update({ where: { id: accountId }, data: { balance: { decrement: withdrawAmount } } }),
      prisma.transaction.create({
        data: {
          amount: withdrawAmount, type: 'WITHDRAWAL', status: 'COMPLETED',
          description: description || 'Withdrawal', reference: generateReference(),
          fromAccountId: accountId, userId: req.user.id, balanceBefore, balanceAfter,
        }
      })
    ])

    res.status(201).json({ message: 'Withdrawal successful', transaction, balance: updatedAccount.balance })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Withdrawal failed' })
  }
})

// POST /api/transactions/transfer
router.post('/transfer', authenticate, async (req, res) => {
  try {
    const { fromAccountId, toAccountNumber, amount, description } = req.body
    if (!fromAccountId || !toAccountNumber || !amount || parseFloat(amount) <= 0)
      return res.status(400).json({ error: 'All fields required' })

    const fromAccount = await prisma.account.findFirst({
      where: { id: fromAccountId, userId: req.user.id, isActive: true }
    })
    if (!fromAccount) return res.status(404).json({ error: 'Source account not found' })

    const transferAmount = parseFloat(amount)
    if (parseFloat(fromAccount.balance) < transferAmount)
      return res.status(400).json({ error: 'Insufficient funds' })

    const toAccount = await prisma.account.findFirst({
      where: { accountNumber: toAccountNumber, isActive: true }
    })
    if (!toAccount) return res.status(404).json({ error: 'Destination account not found' })
    if (fromAccount.id === toAccount.id)
      return res.status(400).json({ error: 'Cannot transfer to the same account' })

    const senderBefore   = parseFloat(fromAccount.balance)
    const receiverBefore = parseFloat(toAccount.balance)
    const reference      = generateReference()

    const results = await prisma.$transaction([
      prisma.account.update({ where: { id: fromAccountId }, data: { balance: { decrement: transferAmount } } }),
      prisma.account.update({ where: { id: toAccount.id }, data: { balance: { increment: transferAmount } } }),
      // Sender record — type TRANSFER, fromAccountId set = outgoing
      prisma.transaction.create({
        data: {
          amount: transferAmount, type: 'TRANSFER', status: 'COMPLETED',
          description: description || `Шилжүүлэг → ${toAccountNumber}`,
          reference,
          fromAccountId: fromAccount.id,
          toAccountId:   toAccount.id,
          userId: req.user.id,
          balanceBefore: senderBefore,
          balanceAfter:  senderBefore - transferAmount,
        },
        include: {
          fromAccount: { select: { accountNumber: true } },
          toAccount:   { select: { accountNumber: true } }
        }
      })
    ])

    // Receiver record — type TRANSFER, toAccountId set = incoming
    if (toAccount.userId !== req.user.id) {
      await prisma.transaction.create({
        data: {
          amount: transferAmount, type: 'TRANSFER', status: 'COMPLETED',
          description: description || `Шилжүүлэг ← ${fromAccount.accountNumber}`,
          reference: generateReference(),
          fromAccountId: fromAccount.id,
          toAccountId:   toAccount.id,
          userId: toAccount.userId,
          balanceBefore: receiverBefore,
          balanceAfter:  receiverBefore + transferAmount,
        }
      })
    }

    res.status(201).json({ message: 'Transfer successful', transaction: results[2] })
  } catch (error) {
    console.error(error)
    res.status(500).json({ error: 'Transfer failed' })
  }
})

export default router
