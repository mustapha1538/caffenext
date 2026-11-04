import type { Request, Response } from 'express';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { imageDirectory } from '../config/uploads.js';
import { HttpError } from '../utils/http-error.js';

export async function uploadImages(req: Request, res: Response) {
  const files = req.files as Express.Multer.File[] | undefined;
  if (!files?.length) throw new HttpError(400,'Choose at least one JPG, PNG, or WebP image.');
  const prepared: { name: string; buffer: Buffer }[] = [];
  for (const file of files) {
    try {
      const image = sharp(file.buffer, { limitInputPixels: 20_000_000, failOn:'warning' });
      const metadata = await image.metadata();
      if (!['jpeg','png','webp'].includes(metadata.format ?? '') || (metadata.pages ?? 1) > 1) throw new Error('Unsupported image');
      const buffer = await image.rotate().resize({ width:1600,height:1600,fit:'inside',withoutEnlargement:true }).webp({quality:85}).toBuffer();
      prepared.push({name:`${randomUUID()}.webp`,buffer});
    } catch { throw new HttpError(400,'One image could not be read. Use a non-animated JPG, PNG, or WebP under 5 MB and 20 megapixels.'); }
  }
  await mkdir(imageDirectory(), {recursive:true});
  const created: string[] = [];
  try {
    for (const file of prepared) {
      const target = join(imageDirectory(), file.name);
      await writeFile(target,file.buffer,{flag:'wx'}); created.push(target);
    }
  } catch {
    await Promise.allSettled(created.map(path => unlink(path)));
    throw new HttpError(500,'Could not save images on this computer. Check disk space and folder access.');
  }
  res.status(201).json({ images: prepared.map(file => ({url:`/uploads/${file.name}`,alt:''})) });
}
