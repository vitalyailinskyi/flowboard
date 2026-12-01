import { generateKeyBetween } from 'fractional-indexing';
import { AppError } from './AppError';

// The library throws on malformed keys, so it doubles as a validator
export function assertValidPosition(position: string) {
  try {
    generateKeyBetween(position, null);
  } catch {
    throw new AppError(400, 'Invalid position');
  }
}
