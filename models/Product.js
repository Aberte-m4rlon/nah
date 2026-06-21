import { DataTypes } from "sequelize";
import { sequelize } from "./db.js";

const Product = sequelize.define("Product", {
  name: DataTypes.STRING,
  description: DataTypes.TEXT,
  price: DataTypes.FLOAT,
  image: DataTypes.STRING
});

export default Product;
