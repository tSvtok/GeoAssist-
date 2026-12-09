const { Schema, model } = require('mongoose');
const bcrypt = require('bcryptjs');
const ROLES = require('../constants/roles');
const pointSchema = require('./schemas/point.schema');

const userSchema = new Schema(
  {
    nom: { type: String, required: [true, 'nom is required'], trim: true },
    // normalized: trimmed + lowercase, unique
    email: {
      type: String,
      required: [true, 'email is required'],
      unique: true,
      trim: true,
      lowercase: true,
      match: [/^\S+@\S+\.\S+$/, 'email is invalid'],
    },
    // hashed password, never returned by default
    motDePasse: { type: String, required: [true, 'motDePasse is required'], select: false },
    role: {
      type: String,
      enum: { values: Object.values(ROLES), message: 'role must be CLIENT or TECHNICIEN' },
      required: [true, 'role is required'],
    },

    // ---- technician only ----
    disponible: { type: Boolean, default: false }, // a technician starts unavailable
    location: pointSchema,                          // last known position (GeoJSON)
    positionUpdatedAt: Date,                        // set together with location
  },
  { timestamps: true }
);

// Optional extra geo index (sparse by default: users without location are ignored)
userSchema.index({ location: '2dsphere' });

// disponible / location only make sense for technicians
userSchema.pre('validate', function () {
  if (this.role === ROLES.CLIENT) {
    if (this.disponible) this.invalidate('disponible', 'only a technician can be available');
    if (this.location) this.invalidate('location', 'only a technician has a position');
  }
  // position and its timestamp are always stored together
  if (this.location && !this.positionUpdatedAt) this.positionUpdatedAt = new Date();
});

// hash the password only when it was set or changed
userSchema.pre('save', async function () {
  if (this.isModified('motDePasse')) {
    this.motDePasse = await bcrypt.hash(this.motDePasse, 10);
  }
});

userSchema.methods.comparePassword = function (plain) {
  return bcrypt.compare(plain, this.motDePasse); // requires .select('+motDePasse')
};

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.motDePasse;
    delete ret.__v;
    return ret;
  },
});

module.exports = model('User', userSchema);