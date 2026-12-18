// src/services/kunna.service.js
'use strict';

function getTimeRange() {
  const now = new Date();
  const target = new Date(Date.UTC(
    now.getFullYear(),
    now.getMonth(),
    now.getDate()
  ));

  if (now.getHours() >= 23) {
    target.setUTCDate(target.getUTCDate() + 1);
  }

  const timeEnd = new Date(target);
  const timeStart = new Date(target);
  timeStart.setUTCDate(timeStart.getUTCDate() - 3);

  return {
    start: timeStart,
    end: timeEnd,
    predictionDate: target
  };
}

async function fetchKunna(timeStart, timeEnd) {
  const url = process.env.KUNNA_URL;
  const token = process.env.TOKEN;
  const alias = process.env.KUNNA_ALIAS;

  if (!url || !token || !alias) {
    throw new Error('Faltan KUNNA_URL, TOKEN o KUNNA_ALIAS en el archivo .env');
  }

  const body = {
    time_range: {
      start: timeStart.toISOString(),
      end: timeEnd.toISOString()
    },
    aggregation: {
      operations: 'sum',
      interval_minutes: 1440,
      group_by: 'device_id'
    },
    filters: [
      { field: 'device_id', values: [alias] },
      { field: 'magnitude', values: ['electricityfacility'] }
    ],
    export_format: 'json'
  };

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-token-open-api': token
    },
    body: JSON.stringify(body)
  });

  if (!response.ok) {
    const errorBody = await response.text();
    console.error('Respuesta error KUNNA:', errorBody);
    throw new Error(`KUNNA_BAD_STATUS:${response.status}`);
  }

  const json = await response.json();
  const records = json?.data?.records;

  if (!Array.isArray(records)) {
    throw new Error('KUNNA_INVALID_RESULT');
  }

  return records;
}

function processMeasurements(records) {
  const measurements = records
    .map((row) => ({
      date: String(row.timestamp).slice(0, 10),
      timestamp: row.timestamp,
      consumption: Number(row.value)
    }))
    .filter((item) => Number.isFinite(item.consumption))
    .sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

  if (measurements.length < 3) {
    throw new Error(
      `Se necesitan 3 medidas diarias y KUNNA devolvió ${measurements.length}`
    );
  }

  return measurements.slice(0, 3);
}

function buildFeatures(measurements, predictionDate) {
  const consumo_t = measurements[0].consumption;
  const consumo_t_1 = measurements[1].consumption;
  const consumo_t_2 = measurements[2].consumption;

  const hora = predictionDate.getUTCHours();               // 0-23
  const dia_semana = (predictionDate.getUTCDay() + 6) % 7; // Lunes=0 .. Domingo=6
  const mes = predictionDate.getUTCMonth() + 1;            // 1-12
  const dia_mes = predictionDate.getUTCDate();             // 1-31

  return [
    consumo_t,
    consumo_t_1,
    consumo_t_2,
    hora,
    dia_semana,
    mes,
    dia_mes
  ];
}

async function acquireSample() {
  const timeRange = getTimeRange();
  console.log('Rango KUNNA:', {
    start: timeRange.start.toISOString(),
    end: timeRange.end.toISOString(),
    predictionDate: timeRange.predictionDate.toISOString()
  });

  const records = await fetchKunna(timeRange.start, timeRange.end);
  const measurements = processMeasurements(records);
  const features = buildFeatures(measurements, timeRange.predictionDate);

  return {
    source: 'KUNNA',
    deviceId: process.env.KUNNA_ALIAS,
    magnitude: 'electricityfacility',
    metric: 'kWh',
    timeStart: timeRange.start,
    timeEnd: timeRange.end,
    predictionDate: timeRange.predictionDate,
    measurements: measurements.map(({ timestamp, consumption }) => ({
      timestamp: new Date(timestamp),
      consumption
    })),
    features,
    featureCount: features.length
  };
}

module.exports = {
  acquireSample
};