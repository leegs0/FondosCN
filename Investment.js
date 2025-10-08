// Investment.js
const mongoose = require("mongoose");

const investmentSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  productName: { type: String, required: true },
  amount: { type: Number, required: true },
  startDate: { type: Date, default: Date.now },
  endDate: { type: Date, required: true },
  dailyProfit: { type: Number, required: true },
  totalProfit: { type: Number, required: true },
  status: { type: String, default: "pendiente" } // pendiente, activa, completada
});

module.exports = mongoose.model("Investment", investmentSchema);
