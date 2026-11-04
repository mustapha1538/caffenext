import { Schema, model, type InferSchemaType } from 'mongoose';

export const userSchema = new Schema({
  name: { type: String, required: true, trim: true, maxlength: 100 },
  email: { type: String, required: true, trim: true, lowercase: true, maxlength: 254,
    match: /^[^\s@]+@[^\s@]+\.[^\s@]+$/ },
  // Authentication services must hash using bcrypt before assigning this field.
  passwordHash: { type: String, required: true, select: false,
    match: /^\$2[aby]\$(?:1[0-6])\$[./A-Za-z0-9]{53}$/ },
  role: { type: String, enum: ['customer', 'admin'], default: 'customer' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true, strict: 'throw' });

function hidePassword(_doc: unknown, result: Record<string, unknown>) {
  delete result.passwordHash;
  return result;
}
userSchema.set('toJSON', { transform: hidePassword });
userSchema.set('toObject', { transform: hidePassword });
userSchema.index({ email: 1 }, { unique: true });

export type UserData = InferSchemaType<typeof userSchema>;
export const User = model('User', userSchema);
