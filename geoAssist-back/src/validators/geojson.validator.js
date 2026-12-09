const Joi = require('joi');

/**
 * GeoJSON Point: { type: "Point", coordinates: [longitude, latitude] }
 * Checks the geometry type, the number of coordinates and their bounds.
 */
const pointSchema = Joi.object({
  type: Joi.string().valid('Point').required(),
  coordinates: Joi.array()
    .ordered(
      Joi.number().min(-180).max(180).required().label('longitude'),
      Joi.number().min(-90).max(90).required().label('latitude')
    )
    .required()
    .messages({ 'array.orderedLength': 'coordinates must be exactly [longitude, latitude]' }),
}).label('location');

module.exports = { pointSchema };