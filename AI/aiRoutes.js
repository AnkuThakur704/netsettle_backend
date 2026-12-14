import express from 'express'
import middlewre from '../middlewre.js'
import settlemodel from '../db/settlement.js'
import expensemodel from '../db/expenseschema.js'
import tripmodel from '../db/tripmodel.js'
import getexplanation from './explanation.js'

const aiRouter = express.Router()

aiRouter.post('/explaination', middlewre, async (req, res) => {
    if (req.logcheck) {
        const settlement = (await settlemodel.findOne({ tripCode: req.body.tripcode }, { s: { $slice: [req.body.stlmntIdx, 1] } })).s[0]
        // console.log(settlement)
        const payer = settlement.p;
        const receiver = settlement.r
        const transactions = (await expensemodel.findOne({ tripCode: req.body.tripcode }, { transactions: 1 })).transactions
        const members = (await tripmodel.findOne({ tripCode: req.body.tripcode }, { members: 1 }).lean()).members
        // console.log(payer, receiver, transactions)
        console.log("mem: ", members)
        for (let i of transactions) {
            console.log(i)
        }
        for (let m of members) {
            m.balance = 0;
        }
        let balancesTrack = []
        let totalMem = members.length
        for (let t of transactions) {
            let share = t.amount / totalMem
            balancesTrack.push({ transaction: t })
            let obj = {}
            for (var m of members) {
                if (m.uid != t.payerid) m.balance -= share
                obj[m.uid] = m.balance
            }
            balancesTrack[balancesTrack.length - 1].balances = obj

        }
        console.log("members after processing: ", balancesTrack, settlement)

        const explaination = await getexplanation(members, balancesTrack, settlement)
        console.log("explanaition: ", explaination)
        if (!explaination) res.status(500).json({ message: "AI error" })
        else {
    res.status(200).json({explaination: explaination})
        }
    }
    else res.status(401).json({ message: "You have to be logged in to perform this action." })
})

export default aiRouter