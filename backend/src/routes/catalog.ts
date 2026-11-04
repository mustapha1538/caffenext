import { Router } from 'express';
import { listProducts } from '../services/catalog.js';
export const catalogRouter = Router();
catalogRouter.get('/products', async (req, res) => { res.json(await listProducts(req.query)); });
