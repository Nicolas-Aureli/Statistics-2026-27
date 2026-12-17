
const $ = id => document.getElementById(id);

const colors = [
    "#65d8d0",
    "#ffb86b",
    "#9d8cff",
    "#f47fa5",
    "#9ed36a",
    "#66a8ff",
    "#e7d36b",
    "#d18cff"
];

function randn() {
    let u = 0;
    let v = 0;

    while (!u) {
        u = Math.random();
    }

    while (!v) {
        v = Math.random();
    }

    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

function setup(canvas) {
    const rect = canvas.getBoundingClientRect();
    const d = devicePixelRatio || 1;

    canvas.width = Math.max(300, rect.width * d);
    canvas.height = (+canvas.getAttribute("height") || 300) * d;

    const x = canvas.getContext("2d");

    x.setTransform(d, 0, 0, d, 0, 0);

    return {
        x,
        w: canvas.width / d,
        h: canvas.height / d
    };
}

function plotPaths(canvas, paths) {
    const { x, w, h } = setup(canvas);

    const p = {
        l: 48,
        r: 12,
        t: 16,
        b: 30
    };

    const a = paths.flat();

    let lo = Math.min(...a);
    let hi = Math.max(...a);

    if (lo === hi) {
        lo--;
        hi++;
    }

    const m = (hi - lo) * 0.08;

    lo -= m;
    hi += m;

    const pw = w - p.l - p.r;
    const ph = h - p.t - p.b;

    x.clearRect(0, 0, w, h);

    x.font = "11px sans-serif";
    x.fillStyle = "#9ba9b9";
    x.strokeStyle = "rgba(180,195,210,.16)";

    for (let i = 0; i <= 5; i++) {
        const y = p.t + ph * i / 5;

        x.beginPath();
        x.moveTo(p.l, y);
        x.lineTo(w - p.r, y);
        x.stroke();

        x.fillText(
            (hi - (hi - lo) * i / 5).toFixed(1),
            4,
            y + 4
        );
    }

    paths.forEach((v, n) => {
        x.strokeStyle = colors[n % colors.length];
        x.lineWidth = 1.6;

        x.beginPath();

        v.forEach((z, i) => {
            const xx = p.l + pw * i / (v.length - 1);
            const yy = p.t + ph * (hi - z) / (hi - lo);

            if (i) {
                x.lineTo(xx, yy);
            } else {
                x.moveTo(xx, yy);
            }
        });

        x.stroke();
    });

    x.fillStyle = "#9ba9b9";
    x.textAlign = "center";
    x.fillText("Time", p.l + pw / 2, h - 7);
    x.textAlign = "left";
}

function simulateProcesses() {
    const s0 = +$("initialValue").value;
    const mu = +$("gbmMu").value;
    const theta = +$("ouTheta").value;
    const k = Math.max(0.001, +$("ouKappa").value);
    const sig = Math.max(0, +$("volatility").value);
    const T = Math.max(0.1, +$("horizon").value);
    const steps = +$("steps").value;
    const count = +$("paths").value;

    const dt = T / steps;

    const gs = [];
    const os = [];

    let gmean = 0;
    let omean = 0;

    for (let p = 0; p < count; p++) {
        let s = Math.max(0.0001, s0);
        let o = s0;

        const g = [s];
        const q = [o];

        for (let i = 0; i < steps; i++) {
            s *= Math.exp(
                (mu - sig * sig / 2) * dt +
                sig * Math.sqrt(dt) * randn()
            );

            o += k * (theta - o) * dt +
                sig * Math.sqrt(dt) * randn();

            g.push(s);
            q.push(o);
        }

        gs.push(g);
        os.push(q);

        gmean += s;
        omean += o;
    }

    plotPaths($("gbmCanvas"), gs);
    plotPaths($("ouCanvas"), os);

    $("processSummary").textContent =
        `For ${count} paths, mean final GBM value = ` +
        `${(gmean / count).toFixed(2)} and mean final OU value = ` +
        `${(omean / count).toFixed(2)}. GBM evolves multiplicatively ` +
        `without mean reversion; OU has a restoring drift toward ` +
        `θ = ${theta} (κ = ${k}).`;
}

function lf(n) {
    let s = 0;

    for (let i = 2; i <= n; i++) {
        s += Math.log(i);
    }

    return s;
}

function pois(k, l) {
    return Math.exp(-l + k * Math.log(l) - lf(k));
}

function binom(k, n, p) {
    if (k > n) {
        return 0;
    }

    if (p === 0) {
        return k === 0 ? 1 : 0;
    }

    return Math.exp(
        lf(n) - lf(k) - lf(n - k) +
        k * Math.log(p) +
        (n - k) * Math.log(1 - p)
    );
}

function drawLimit() {
    const l = Math.max(0.1, +$("limitLambda").value);

    const n = Math.max(
        Math.ceil(l),
        +$("limitN").value
    );

    const runs = +$("limitRuns").value;
    const p = l / n;

    const max = Math.min(
        n,
        Math.max(10, Math.ceil(l + 4 * Math.sqrt(l + 1)))
    );

    const e = [];
    const b = [];

    let emp = Array(max + 1).fill(0);

    $("limitN").value = n;

    for (let k = 0; k <= max; k++) {
        e.push(pois(k, l));
        b.push(binom(k, n, p));
    }

    for (let r = 0; r < runs; r++) {
        let k = 0;

        for (let j = 0; j < n; j++) {
            if (Math.random() < p) {
                k++;
            }
        }

        if (k <= max) {
            emp[k]++;
        }
    }

    emp = emp.map(z => z / runs);

    const { x, w, h } = setup($("limitCanvas"));

    const pad = {
        l: 45,
        r: 12,
        t: 25,
        b: 30
    };

    const pw = w - pad.l - pad.r;
    const ph = h - pad.t - pad.b;

    const m = Math.max(...e, ...b, ...emp) * 1.12;
    const slot = pw / (max + 1);

    x.clearRect(0, 0, w, h);

    x.font = "11px sans-serif";
    x.fillStyle = "#9ba9b9";
    x.strokeStyle = "rgba(180,195,210,.16)";

    for (let i = 0; i <= 5; i++) {
        const y = pad.t + ph * i / 5;

        x.beginPath();
        x.moveTo(pad.l, y);
        x.lineTo(w - pad.r, y);
        x.stroke();

        x.fillText(
            (m * (1 - i / 5)).toFixed(2),
            3,
            y + 4
        );
    }

    for (let k = 0; k <= max; k++) {
        const xx = pad.l + slot * k + slot / 2;

        x.fillStyle = "rgba(255,184,107,.65)";

        x.fillRect(
            xx - slot * 0.12,
            pad.t + ph * (1 - emp[k] / m),
            slot * 0.24,
            ph * emp[k] / m
        );
    }

    function line(a, c) {
        x.strokeStyle = c;
        x.lineWidth = 2;

        x.beginPath();

        a.forEach((z, k) => {
            const xx = pad.l + slot * k + slot / 2;
            const yy = pad.t + ph * (1 - z / m);

            if (k) {
                x.lineTo(xx, yy);
            } else {
                x.moveTo(xx, yy);
            }
        });

        x.stroke();
    }

    line(b, "#66a8ff");
    line(e, "#65d8d0");

    x.fillStyle = "#ffb86b";
    x.fillText("Empirical", pad.l + 5, 14);

    x.fillStyle = "#66a8ff";
    x.fillText("Binomial", pad.l + 90, 14);

    x.fillStyle = "#65d8d0";
    x.fillText("Poisson", pad.l + 170, 14);

    $("limitSummary").textContent =
        `λ = ${l}, n = ${n}, p = λ/n = ${p.toFixed(5)}; ` +
        `therefore np = λ remains fixed. The exact Binomial ` +
        `probabilities approach the Poisson probabilities as n increases. ` +
        `Simulation gives an empirical illustration; the limit is proved above.`;
}

function erfTail(z) {
    const t = 1 / (1 + 0.2316419 * Math.abs(z));
    const d = 0.3989423 * Math.exp(-z * z / 2);

    const q = d * t * (
        0.3193815 +
        t * (
            -0.3565638 +
            t * (
                1.781478 +
                t * (
                    -1.821256 +
                    t * 1.330274
                )
            )
        )
    );

    return 2 * (z >= 0 ? q : 1 - q);
}

function inequalities() {
    const d = $("ineqDistribution").value;
    const e = Math.max(0.001, +$("ineqEpsilon").value);

    let mean = 0;
    let varn = 1;
    let actual;
    let markov;

    if (d === "normal") {
        actual = erfTail(e);
        markov = Math.min(1, Math.sqrt(2 / Math.PI) / e);

    } else if (d === "exponential") {
        mean = 1;

        actual = e < 1
            ? Math.exp(-(1 + e)) + 1 - Math.exp(-(1 - e))
            : Math.exp(-(1 + e));

        markov = Math.min(1, 1 / e);

    } else {
        const a = Math.sqrt(3);

        actual = e >= a
            ? 0
            : (a - e) / a;

        markov = Math.min(1, a / (2 * e));
    }

    const cheb = Math.min(1, varn / (e * e));

    $("inequalityResults").innerHTML = `
        <div class="result-card">
            <span>Markov bound on P(|X−μ| ≥ ε)</span>
            <strong>${markov.toFixed(4)}</strong>
        </div>

        <div class="result-card">
            <span>Chebyshev bound</span>
            <strong>${cheb.toFixed(4)}</strong>
        </div>

        <div class="result-card">
            <span>Actual two-sided tail</span>
            <strong>${actual.toFixed(4)}</strong>
        </div>
    `;
}

$("simulateProcesses").addEventListener(
    "click",
    simulateProcesses
);

$("simulateLimit").addEventListener(
    "click",
    drawLimit
);

$("checkInequalities").addEventListener(
    "click",
    inequalities
);

simulateProcesses();
drawLimit();
inequalities();
