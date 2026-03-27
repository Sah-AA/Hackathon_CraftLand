const express = require("express");
const Router = express.Router();
const {getProductList,
    getProductById
} = require("../Controllers/apiController/product.controller")

Router.get("/productList", getProductList);
Router.get("/ProductByIdApi/:id" , getProductById)
module.exports = Router;