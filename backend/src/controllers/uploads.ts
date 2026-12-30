import type { Request, Response } from 'express';
import sharp from 'sharp';
import { randomUUID } from 'node:crypto';
import { mkdir, writeFile, unlink } from 'node:fs/promises';
import { join } from 'node:path';
import { imageDirectory } from '../config/uploads.js';
import { HttpError } from '../utils/http-error.js';

export async function uploadImages(req: Request, res: Response) {
  const files = req.files as Express.Multer.File[] | undefined;
  if (!files?.length) throw new HttpError(400,'Choisissez au moins une photo JPG, PNG, WebP ou AVIF.');
  // Banners are wide images shown full-width, so they keep more detail than product photos.
  const maxEdge = req.query.purpose === 'banner' ? 2400 : 1600;
  const prepared: { name: string; buffer: Buffer }[] = [];
  for (const file of files) {
    try {
      const image = sharp(file.buffer, { limitInputPixels: 20_000_000, failOn:'warning' });
      const metadata = await image.metadata();
      if (!['jpeg','png','webp','avif','heif'].includes(metadata.format ?? '') || (metadata.pages ?? 1) > 1) throw new Error('Unsupported image');
      const buffer = await image.rotate().resize({ width:maxEdge,height:maxEdge,fit:'inside',withoutEnlargement:true }).webp({quality:85}).toBuffer();
      prepared.push({name:`${randomUUID()}.webp`,buffer});
    } catch { throw new HttpError(400,'Une photo n’a pas pu être lue. Utilisez une photo JPG, PNG, WebP ou AVIF fixe, de moins de 5 Mo et 20 mégapixels.'); }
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
    throw new HttpError(500,'Impossible d’enregistrer les photos sur cet ordinateur. Vérifiez l’espace disque.');
  }
  res.status(201).json({ images: prepared.map(file => ({url:`/uploads/${file.name}`,alt:''})) });
}
