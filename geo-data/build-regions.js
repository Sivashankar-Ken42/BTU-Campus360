const fs = require("fs");
const raw = JSON.parse(fs.readFileSync(process.argv[2], "utf8"));
const features = raw.features || [];

function extractRings(geom) {
const rings = [];
if (!geom) return rings;
if (geom.type === "Polygon") {
    geom.coordinates.forEach((r) => rings.push(r));
} else if (geom.type === "MultiPolygon") {
    geom.coordinates.forEach((poly) => poly.forEach((r) => rings.push(r)));
}
return rings;
}

let minLon = Infinity, maxLon = -Infinity, minLat = Infinity, maxLat = -Infinity;
const parsed = [];
for (const f of features) {
const props = f.properties || {};
const name = String(props.ST_NM || props.st_nm || props.NAME_1 || props.name || "").trim();
const rings = extractRings(f.geometry);
if (!name || rings.length === 0) continue;
for (const ring of rings) {
    for (const coord of ring) {
        if (Array.isArray(coord) && typeof coord[0] === "number" && typeof coord[1] === "number") {
            const [lon, lat] = coord;
            if (lon < minLon) minLon = lon;
            if (lon > maxLon) maxLon = lon;
            if (lat < minLat) minLat = lat;
            if (lat > maxLat) maxLat = lat;
        }
    }
}
parsed.push({ name, rings });
}

const pad = 14, w = 360 - pad * 2, h = 400 - pad * 2;
const sx = (lon) => (pad + ((lon - minLon) / (maxLon - minLon || 1)) * w).toFixed(1);
const sy = (lat) => (pad + ((maxLat - lat) / (maxLat - minLat || 1)) * h).toFixed(1);

const out = parsed.map(({ name, rings }) => {
let sumX = 0, sumY = 0, pts = 0;
const cmdsAll = [];
for (const ring of rings) {
    const step = Math.max(1, Math.floor(ring.length / 100));
    const cmds = [];
    for (let i = 0; i < ring.length; i += step) {
        const coord = ring[i];
        if (Array.isArray(coord) && typeof coord[0] === "number" && typeof coord[1] === "number") {
            const x = Number(sx(coord[0]));
            const y = Number(sy(coord[1]));
            sumX += x;
            sumY += y;
            pts++;
            cmds.push(`${i === 0 ? "M" : "L"} ${x} ${y}`);
        }
    }
    if (ring.length > 0) {
        const last = ring[ring.length - 1];
        if (Array.isArray(last) && typeof last[0] === "number" && typeof last[1] === "number") {
            cmds.push(`L ${sx(last[0])} ${sy(last[1])} Z`);
        }
    }
    if (cmds.length > 1) cmdsAll.push(cmds.join(" "));
}
const labelX = pts ? (sumX / pts).toFixed(1) : "180";
const labelY = pts ? (sumY / pts).toFixed(1) : "200";
const shortCode = name.split(/\s+/).map((wrd) => wrd[0] || "").join("").slice(0, 3).toUpperCase();
const safeName = name.replace(/'/g, "\\'");
const safePath = cmdsAll.join(" ").replace(/'/g, "\\'");
return `    { name: '${safeName}', shortCode: '${shortCode}', labelX: ${labelX}, labelY: ${labelY}, pathData: '${safePath}' }`;
});

process.stdout.write("const REGIONS = [\n" + out.join(",\n") + "\n];");