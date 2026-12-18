// src/models/sample.model.js
'use strict';

const mongoose = require('mongoose');

const measurementSchema = new mongoose.Schema({
  timestamp: {
    type: Date,
    required: true
  },
  consumption: {
    type: Number,
    required: true
  }
}, {
  _id: false
});

const sampleSchema = new mongoose.Schema({
  source: {
    type: String,
    default: 'KUNNA',
    required: true
  },
  deviceId: {
    type: String,
    required: true
  },
  magnitude: {
    type: String,
    required: true
  },
  metric: {
    type: String,
    required: true
  },
  timeStart: {
    type: Date,
    required: true
  },
  timeEnd: {
    type: Date,
    required: true
  },
  predictionDate: {
    type: Date,
    required: true
  },
  measurements: {
    type: [measurementSchema],
    required: true,
    validate: {
      validator: (values) => values.length === 3,
      message: 'Expected three measurements'
    }
  },
  features: {
    type: [Number],
    required: true,
    validate: {
      validator: (values) => values.length === 7 && values.every(Number.isFinite),
      message: 'Expected seven finite numeric features'
    }
  },
  featureCount: {
    type: Number,
    required: true,
    enum: [7]
  }
}, {
  timestamps: true,
  collection: 'prepared_samples'
});

module.exports = mongoose.model('Sample', sampleSchema);