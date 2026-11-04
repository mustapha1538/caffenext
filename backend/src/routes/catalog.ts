import { Router } from 'express';
import { listProducts } from '../services/catalog.js';
import { productDetails } from '../services/public-products.js';
export const catalogRouter = Router();
catalogRouter.get('/products', async (req, res) => { res.json(await listProducts(req.query)); });
catalogRouter.get('/products/:slug',async(req,res)=>{res.json(await productDetails(req.params.slug));});
