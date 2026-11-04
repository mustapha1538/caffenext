// Money is stored as integer centimes: 12990 means MAD 129.90.
export const nonNegativeInteger = {
  type: Number,
  min: 0,
  validate: { validator: Number.isSafeInteger, message: 'Must be a safe whole number.' },
} as const;

export const slugField = {
  type: String, required: true, trim: true, lowercase: true, maxlength: 160,
  match: /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
} as const;

export const imageUrlField = {
  type: String, trim: true, maxlength: 2048,
  validate: {
    validator: (value: string) => {
      if (/^\/uploads\/[a-f0-9-]{36}\.webp$/.test(value)) return true;
      try { const url = new URL(value); return url.protocol === 'https:' && !url.username && !url.password; }
      catch { return false; }
    },
    message: 'Use a local uploaded image or an HTTPS image URL without credentials.',
  },
} as const;
