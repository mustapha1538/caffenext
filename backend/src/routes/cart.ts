import { Router } from 'express';
import { quoteCart } from '../services/cart.js';
export const cartRouter=Router();
cartRouter.post('/quote',async(req,res)=>{res.json(await quoteCart(req.body));});
