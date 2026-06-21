import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const Order = sequelize.define("Order", {
  total_price: DataTypes.FLOAT,
  status: { type: DataTypes.STRING, defaultValue: "Pending" }
});

export default Order;
