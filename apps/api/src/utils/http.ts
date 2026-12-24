
import type { Request, Response, NextFunction, RequestHandler } from 'express';

export class HttpError extends Error {
  constructor(
    public status: number,
    message: string,
    public code = 'REQUEST_ERROR'
  ) {
    super(message);
  }
}

export function asyncHandler(
  fn: (req: any, res: Response, next: NextFunction) => any
): RequestHandler {
  return (req, res, next) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}

export function haversineKm(
  aLat: number,
  aLng: number,
  bLat: number,
  bLng: number
) {
  const r = 6371;
  const rad = (n: number) => n * Math.PI / 180;

  const dLat = rad(bLat - aLat);
  const dLng = rad(bLng - aLng);

  const x =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(aLat)) *
    Math.cos(rad(bLat)) *
    Math.sin(dLng / 2) ** 2;

  return 2 * r * Math.asin(Math.sqrt(x));
}
