const Products = require("../../Models/products.model")
exports.getProductList = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const result = await Products.find({})
            .skip(offset)
            .limit(limit);
        const totalProducts = await Products.countDocuments();
        const totalPages = Math.ceil(totalProducts / limit);

        console.log(`Total products ${totalProducts} \n total pages ${totalPages}`)
        res.status(200).json({
            page,
            totalPages,
            totalProducts,
            data: result
        });


    } catch (err) {
        res.status(500).json({ error: err.message });
    }
};

exports.getProductById = async (req, res) => {
    try {
        const product = await Products.findById({ _id:req.params.id});
        if (!product) {
            return res.status(404).json({ error: "Product not found" });
        }
        res.status(200).json(product);
    } catch (err) {
        res.status(500).json({ error: err.message });
    }
}