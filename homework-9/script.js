
"use strict";


const correlationDatasets = {

  linear: [
    [1, 2.1], [2, 3.8], [3, 5.2], [4, 7.1],
    [5, 8.3], [6, 10.2], [7, 11.6], [8, 13.4],
    [9, 15.1], [10, 16.8], [11, 18.5], [12, 20.1],
    [13, 21.7], [14, 23.8], [15, 25.2], [16, 27.1],
    [17, 28.5], [18, 30.3], [19, 32.2], [20, 33.7]
  ],

  parabola: Array.from({ length: 21 }, (_, i) => {
    const x = i - 10;
    return [x, x * x + (Math.sin(i * 2.1) * 2)];
  }),

  ring: Array.from({ length: 48 }, (_, i) => {
    const angle = (2 * Math.PI * i) / 48;
    const radius = 5 + Math.sin(i * 2.4) * 0.35;

    return [
      radius * Math.cos(angle),
      radius * Math.sin(angle)
    ];
  }),

  outlier: [
    [1, 4], [2, 5], [3, 3], [4, 6],
    [5, 4], [6, 5], [7, 3], [8, 6],
    [9, 4], [10, 5], [11, 3], [12, 6],
    [13, 4], [14, 5], [15, 3], [16, 6],
    [17, 4], [18, 5], [19, 3], [20, 6],
    [30, 28]
  ]

};

const regressionDatasets = {

  study: [
    [1, 52],
    [2, 55],
    [2.5, 61],
    [3, 58],
    [4, 64],
    [4.5, 70],
    [5, 67],
    [6, 73],
    [6.5, 71],
    [7, 80],
    [8, 78],
    [9, 88]
  ],

  price: [
    [1, 95],
    [2, 90],
    [3, 85],
    [4, 81],
    [5, 77],
    [6, 70],
    [7, 65],
    [8, 62],
    [9, 55],
    [10, 49],
    [11, 45],
    [12, 40]
  ],

  random: [
    [2, 7],
    [4, 8],
    [5, 11],
    [7, 10],
    [8, 15],
    [10, 13],
    [11, 18],
    [13, 19],
    [15, 20],
    [16, 23],
    [18, 25],
    [20, 26]
  ]

};



function mean(values) {
  return values.reduce((sum, value) => sum + value, 0)
    / values.length;
}

function sum(values) {
  return values.reduce((total, value) => total + value, 0);
}

function formatNumber(value, digits = 4) {

  if (!Number.isFinite(value)) {
    return "Undefined";
  }

  if (Math.abs(value) < 1e-10) {
    value = 0;
  }

  return Number(value.toFixed(digits)).toString();
}

function formatEquation(intercept, slope, variable) {

  const sign = slope >= 0 ? "+" : "−";
  const absSlope = Math.abs(slope);

  return `${variable} = ${formatNumber(intercept, 4)} ${sign} ${formatNumber(absSlope, 4)} ${variable === "y" ? "x" : "y"}`;
}

function sampleCovariance(data, xMean, yMean) {

  const n = data.length;

  if (n < 2) {
    return NaN;
  }

  const crossProducts = data.map(([x, y]) =>
    (x - xMean) * (y - yMean)
  );

  return sum(crossProducts) / (n - 1);
}



function calculateStatistics(data) {

  const n = data.length;

  const xs = data.map(point => point[0]);
  const ys = data.map(point => point[1]);

  const xMean = mean(xs);
  const yMean = mean(ys);

  const Sxx = sum(xs.map(x => (x - xMean) ** 2));
  const Syy = sum(ys.map(y => (y - yMean) ** 2));

  const Sxy = sum(data.map(([x, y]) =>
    (x - xMean) * (y - yMean)
  ));

  const varianceX = Sxx / (n - 1);
  const varianceY = Syy / (n - 1);

  const covariance = sampleCovariance(data, xMean, yMean);

  const sx = Math.sqrt(varianceX);
  const sy = Math.sqrt(varianceY);

  const r = (Sxx > 0 && Syy > 0)
    ? Sxy / Math.sqrt(Sxx * Syy)
    : NaN;

  const bYX = Sxx > 0 ? Sxy / Sxx : NaN;
  const aYX = yMean - bYX * xMean;

  const bXY = Syy > 0 ? Sxy / Syy : NaN;
  const aXY = xMean - bXY * yMean;

  const residuals = data.map(([x, y]) =>
    y - (aYX + bYX * x)
  );

  const SSE = sum(residuals.map(e => e * e));

  const R2 = Syy > 0 ? 1 - SSE / Syy : NaN;

  const product = bYX * bXY;

  const signedGeometricMean =
    product >= 0
      ? Math.sign(Sxy) * Math.sqrt(product)
      : NaN;

  return {
    n,
    xs,
    ys,
    xMean,
    yMean,
    Sxx,
    Syy,
    Sxy,
    varianceX,
    varianceY,
    covariance,
    sx,
    sy,
    r,
    bYX,
    aYX,
    bXY,
    aXY,
    residuals,
    SSE,
    R2,
    product,
    signedGeometricMean
  };
}



const correlationCanvas =
  document.getElementById("correlationCanvas");

const correlationContext =
  correlationCanvas?.getContext("2d");

const correlationValue =
  document.getElementById("correlationValue");

const covarianceValue =
  document.getElementById("covarianceValue");

const correlationN =
  document.getElementById("correlationN");

const correlationMarker =
  document.getElementById("correlationMarker");

const correlationInterpretation =
  document.getElementById("correlationInterpretation");

let activeCorrelationDataset = "linear";


function getCorrelationInterpretation(r) {

  if (!Number.isFinite(r)) {
    return "Correlation cannot be calculated for this dataset.";
  }

  const absR = Math.abs(r);

  if (absR >= 0.95) {
    return r > 0
      ? "Very strong positive linear relationship."
      : "Very strong negative linear relationship.";
  }

  if (absR >= 0.7) {
    return r > 0
      ? "Strong positive linear relationship."
      : "Strong negative linear relationship.";
  }

  if (absR >= 0.4) {
    return r > 0
      ? "Moderate positive linear relationship."
      : "Moderate negative linear relationship.";
  }

  if (absR >= 0.15) {
    return r > 0
      ? "Weak positive linear relationship."
      : "Weak negative linear relationship.";
  }

  return "Little or no linear correlation. A nonlinear relationship may still exist.";
}


function drawScatterPlot(canvas, data, options = {}) {

  if (!canvas || !data.length) {
    return;
  }

  const ctx = canvas.getContext("2d");

  const rect = canvas.getBoundingClientRect();

  const width = Math.max(rect.width, 250);
  const height = Math.max(rect.height, 250);

  const dpr = window.devicePixelRatio || 1;

  canvas.width = width * dpr;
  canvas.height = height * dpr;

  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  const padding = {
    left: 58,
    right: 20,
    top: 22,
    bottom: 45
  };

  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;

  const xs = data.map(p => p[0]);
  const ys = data.map(p => p[1]);

  let minX = Math.min(...xs);
  let maxX = Math.max(...xs);

  let minY = Math.min(...ys);
  let maxY = Math.max(...ys);

  if (options.lines) {

    options.lines.forEach(line => {

      if (line.type === "yx") {

        const values = [
          line.a + line.b * minX,
          line.a + line.b * maxX
        ];

        minY = Math.min(minY, ...values);
        maxY = Math.max(maxY, ...values);

      }

    });

  }

  const rangeX = maxX - minX || 1;
  const rangeY = maxY - minY || 1;

  minX -= rangeX * 0.08;
  maxX += rangeX * 0.08;

  minY -= rangeY * 0.1;
  maxY += rangeY * 0.1;

  const mapX = x =>
    padding.left + ((x - minX) / (maxX - minX)) * plotWidth;

  const mapY = y =>
    height - padding.bottom -
    ((y - minY) / (maxY - minY)) * plotHeight;

  ctx.clearRect(0, 0, width, height);


  ctx.strokeStyle = "rgba(148, 163, 184, 0.12)";
  ctx.lineWidth = 1;

  ctx.fillStyle = "#94a3b8";
  ctx.font = "11px sans-serif";

  const gridCount = 5;

  for (let i = 0; i <= gridCount; i++) {

    const px =
      padding.left + (plotWidth * i) / gridCount;

    const py =
      padding.top + (plotHeight * i) / gridCount;

    ctx.beginPath();
    ctx.moveTo(px, padding.top);
    ctx.lineTo(px, height - padding.bottom);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(padding.left, py);
    ctx.lineTo(width - padding.right, py);
    ctx.stroke();

    const xValue =
      minX + ((maxX - minX) * i) / gridCount;

    const yValue =
      maxY - ((maxY - minY) * i) / gridCount;

    ctx.textAlign = "center";

    ctx.fillText(
      formatNumber(xValue, 2),
      px,
      height - padding.bottom + 18
    );

    ctx.textAlign = "right";

    ctx.fillText(
      formatNumber(yValue, 2),
      padding.left - 10,
      py + 4
    );

  }


  ctx.fillStyle = "#94a3b8";
  ctx.font = "12px sans-serif";

  ctx.textAlign = "center";
  ctx.fillText("X", padding.left + plotWidth / 2, height - 8);

  ctx.save();

  ctx.translate(15, padding.top + plotHeight / 2);
  ctx.rotate(-Math.PI / 2);

  ctx.fillText("Y", 0, 0);

  ctx.restore();


  if (options.lines) {

    options.lines.forEach(line => {

      ctx.save();

      ctx.strokeStyle = line.color;
      ctx.lineWidth = 2.2;
      ctx.setLineDash(line.dash || []);

      ctx.beginPath();

      if (line.type === "yx") {

        ctx.moveTo(
          mapX(minX),
          mapY(line.a + line.b * minX)
        );

        ctx.lineTo(
          mapX(maxX),
          mapY(line.a + line.b * maxX)
        );

      } else if (line.type === "xy") {

        const y1 = minY;
        const y2 = maxY;

        const x1 = line.a + line.b * y1;
        const x2 = line.a + line.b * y2;

        ctx.moveTo(mapX(x1), mapY(y1));
        ctx.lineTo(mapX(x2), mapY(y2));

      }

      ctx.stroke();

      ctx.restore();

    });

  }


  if (options.means) {

    const xMean = options.means.x;
    const yMean = options.means.y;

    ctx.save();

    ctx.strokeStyle = "rgba(148, 163, 184, 0.55)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 5]);

    ctx.beginPath();
    ctx.moveTo(mapX(xMean), padding.top);
    ctx.lineTo(mapX(xMean), height - padding.bottom);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(padding.left, mapY(yMean));
    ctx.lineTo(width - padding.right, mapY(yMean));
    ctx.stroke();

    ctx.restore();

  }


  data.forEach(([x, y]) => {

    const px = mapX(x);
    const py = mapY(y);

    ctx.beginPath();
    ctx.arc(px, py, 4, 0, Math.PI * 2);

    ctx.fillStyle = options.pointColor || "#8ee7cb";
    ctx.fill();

    ctx.strokeStyle = "rgba(2, 6, 23, 0.65)";
    ctx.lineWidth = 1;
    ctx.stroke();

  });

}



function updateCorrelationView(datasetName) {

  activeCorrelationDataset = datasetName;

  const data = correlationDatasets[datasetName];

  const stats = calculateStatistics(data);

  drawScatterPlot(correlationCanvas, data, {
    pointColor: "#8ee7cb"
  });

  if (correlationValue) {
    correlationValue.textContent = formatNumber(stats.r, 4);
  }

  if (covarianceValue) {
    covarianceValue.textContent =
      formatNumber(stats.covariance, 4);
  }

  if (correlationN) {
    correlationN.textContent = stats.n;
  }

  if (correlationInterpretation) {
    correlationInterpretation.textContent =
      getCorrelationInterpretation(stats.r);
  }

  if (correlationMarker) {

    const percentage = ((stats.r + 1) / 2) * 100;

    correlationMarker.style.left =
      `${Math.max(0, Math.min(100, percentage))}%`;

  }

  document
    .querySelectorAll(".preset-button")
    .forEach(button => {

      button.classList.toggle(
        "active",
        button.dataset.preset === datasetName
      );

    });

}



const datasetInput =
  document.getElementById("datasetInput");

const datasetPreset =
  document.getElementById("datasetPreset");

const calculateButton =
  document.getElementById("calculateButton");

const resetDatasetButton =
  document.getElementById("resetDatasetButton");

const inputError =
  document.getElementById("inputError");

const regressionCanvas =
  document.getElementById("regressionCanvas");


function datasetToText(data) {

  return data.map(([x, y]) => `${x}, ${y}`).join("\n");

}


function parseDataset(text) {

  const lines = text.trim().split(/\r?\n/);

  const data = [];

  for (const line of lines) {

    const trimmed = line.trim();

    if (!trimmed) {
      continue;
    }

    const values = trimmed
      .replace(/;/g, ",")
      .replace(/\t/g, ",")
      .split(/[,\s]+/)
      .filter(Boolean);

    if (values.length < 2) {
      continue;
    }

    const x = Number(values[0]);
    const y = Number(values[1]);

    if (Number.isFinite(x) && Number.isFinite(y)) {
      data.push([x, y]);
    }

  }

  return data;

}



function updateRegressionView(data) {

  if (!regressionCanvas || data.length < 2) {
    return;
  }

  const stats = calculateStatistics(data);

  if (
    !Number.isFinite(stats.r) ||
    !Number.isFinite(stats.bYX) ||
    !Number.isFinite(stats.bXY)
  ) {

    if (inputError) {
      inputError.textContent =
        "Both variables must contain different values.";
    }

    return;

  }

  if (inputError) {
    inputError.textContent = "";
  }

  // Plot

  drawScatterPlot(regressionCanvas, data, {

    pointColor: "#8ee7cb",

    means: {
      x: stats.xMean,
      y: stats.yMean
    },

    lines: [

      {
        type: "yx",
        a: stats.aYX,
        b: stats.bYX,
        color: "#5eead4"
      },

      {
        type: "xy",
        a: stats.aXY,
        b: stats.bXY,
        color: "#fb923c",
        dash: [6, 4]
      }

    ]

  });


  document.getElementById("regressionR").textContent =
    formatNumber(stats.r, 5);

  document.getElementById("slopeYX").textContent =
    formatNumber(stats.bYX, 5);

  document.getElementById("slopeXY").textContent =
    formatNumber(stats.bXY, 5);

  document.getElementById("sseValue").textContent =
    formatNumber(stats.SSE, 5);


  document.getElementById("equationYX").textContent =
    `ŷ = ${formatNumber(stats.aYX, 4)} ${stats.bYX >= 0 ? "+" : "−"} ${formatNumber(Math.abs(stats.bYX), 4)}x`;

  document.getElementById("equationXY").textContent =
    `x̂ = ${formatNumber(stats.aXY, 4)} ${stats.bXY >= 0 ? "+" : "−"} ${formatNumber(Math.abs(stats.bXY), 4)}y`;

  // Geometric mean verification

  document.getElementById("slopeProduct").textContent =
    formatNumber(stats.product, 8);

  document.getElementById("geometricMean").textContent =
    formatNumber(stats.signedGeometricMean, 8);

  const difference =
    Math.abs(stats.r - stats.signedGeometricMean);

  document.getElementById("verificationDifference").textContent =
    difference.toExponential(3);

  const status =
    document.getElementById("verificationStatus");

  if (difference < 1e-9) {

    status.textContent =
      "✓ Verified: r equals the signed geometric mean of the two regression slopes.";

  } else {

    status.textContent =
      "The identity could not be verified. Check the dataset.";

  }

}


function loadRegressionPreset(name) {

  if (!regressionDatasets[name]) {
    return;
  }

  if (datasetInput) {
    datasetInput.value =
      datasetToText(regressionDatasets[name]);
  }

  updateRegressionView(regressionDatasets[name]);

}



document
  .querySelectorAll(".preset-button")
  .forEach(button => {

    button.addEventListener("click", () => {

      updateCorrelationView(button.dataset.preset);

    });

  });


if (calculateButton) {

  calculateButton.addEventListener("click", () => {

    const data = parseDataset(datasetInput.value);

    if (data.length < 2) {

      inputError.textContent =
        "Please enter at least two valid data pairs.";

      return;

    }

    updateRegressionView(data);

  });

}


if (datasetPreset) {

  datasetPreset.addEventListener("change", () => {

    loadRegressionPreset(datasetPreset.value);

  });

}


if (resetDatasetButton) {

  resetDatasetButton.addEventListener("click", () => {

    loadRegressionPreset(datasetPreset.value);

  });

}



let resizeTimer = null;

window.addEventListener("resize", () => {

  clearTimeout(resizeTimer);

  resizeTimer = setTimeout(() => {

    updateCorrelationView(activeCorrelationDataset);

    const data = parseDataset(datasetInput.value);

    if (data.length >= 2) {
      updateRegressionView(data);
    }

  }, 100);

});



function initializeHomework() {

  updateCorrelationView("linear");

  loadRegressionPreset("study");

}


initializeHomework();
