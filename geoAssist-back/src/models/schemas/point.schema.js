const { Schema } = require('mongoose');


const pointSchema = new Schema(
  {
    type: {
      type: String,
      enum: { values: ['Point'], message: 'location.type must be "Point"' },
      required: [true, 'location.type is required'],
    },
    coordinates: {
      type: [Number],
      required: [true, 'location.coordinates is required'],
      validate: [
        {
          validator: (c) => Array.isArray(c) && c.length === 2,
          message: 'location.coordinates must contain exactly [longitude, latitude]',
        },
        {
          validator: (c) => c.length !== 2 || (c[0] >= -180 && c[0] <= 180),
          message: 'longitude must be between -180 and 180',
        },
        {
          validator: (c) => c.length !== 2 || (c[1] >= -90 && c[1] <= 90),
          message: 'latitude must be between -90 and 90',
        },
      ],
    },
  },
  { _id: false }
);

module.exports = pointSchema;