const xmlns = 'http://www.w3.org/2000/svg';
const storageKey = 'vcarve-form-settings';
const outputParent = document.getElementById('output-parent');
const outputParentHidden = document.getElementById('output-parent-hidden');

window.onload = () => {
  try {
    const storedValue = localStorage.getItem(storageKey);

    if (!storedValue) return;

    const json = JSON.parse(storedValue);
    const { d1, d, h1, h, r, units } = json;

    hydrateForm([d1, d, h1, h, r, units]);

    document.getElementById('input-form').requestSubmit();
  } catch (error) {
    console.warn(`Skipping form hydration: ${error?.message}`);
  }
};

function generate(event) {
  event.preventDefault();

  outputParent.innerHTML = '';
  outputParentHidden.innerHTML = '';

  const [d1, d, h1, h, r, units] = processInput(event);

  if (!d || d < 0) {
    return errorFeedback('Invalid value for D');
  }

  if (!r || r < 0) {
    return errorFeedback('Invalid value for R');
  }

  if (!h || h < 0) {
    return errorFeedback('Invalid value for H');
  }

  

  localStorage.setItem(
    storageKey,
    JSON.stringify({
      d1,
      d,
      h1,
      h,
      r,
      units,
    }),
  );

  const svg = document.createElementNS(xmlns, 'svg');
  const viewBox = `0 0 ${d} ${h}`;

  const midX = d * 0.5;
  const rightPoints = [
    { type: 'M', x: d, y: 0 },
    { type: 'L', x: d, y: h1 },
    {
      type: 'A',
      rx: r,
      ry: r,
      sweep: 0,
      x: midX + d1 * 0.5,
      y: h,
    },
  ];

  const leftPoints = [
    { type: 'M', x: 0, y: 0 },
    { type: 'L', x: 0, y: h1 },
    {
      type: 'A',
      rx: r,
      ry: r,
      sweep: 1,
      x: midX - d1 * 0.5,
      y: h,
    },
  ];

  // Add the final point only when d1 greater than 0
  if (d1 > 0) {
    rightPoints.push({ type: 'L', x: midX, y: h });
    leftPoints.push({ type: 'L', x: midX, y: h });
  }

  const rightPath = document.createElementNS(xmlns, 'path');
  rightPath.setAttributeNS(null, 'd', getDescription(rightPoints, r));
  rightPath.setAttributeNS(null, 'stroke', 'red');

  const leftPath = document.createElementNS(xmlns, 'path');
  leftPath.setAttributeNS(null, 'd', getDescription(leftPoints, r));

  svg.appendChild(rightPath);
  svg.appendChild(leftPath);

  svg.setAttributeNS(null, 'viewBox', viewBox);
  svg.setAttributeNS(null, 'class', 'w-full');
  svg.setAttributeNS(null, 'stroke', '#000');
  svg.setAttributeNS(null, 'stroke-width', '0.5');
  svg.setAttributeNS(null, 'fill', 'none');
  outputParent.appendChild(svg);

  const hiddenSVG = svg.cloneNode(true);
  hiddenSVG.setAttributeNS(null, 'width', `${d}${units}`);
  hiddenSVG.setAttributeNS(null, 'height', `${h}${units}`);
  outputParentHidden.appendChild(hiddenSVG);
}

function getDescription(points, r) {
  return points
    .map((command) => {
      const { type, x, y, ...rest } = command;

      if (type === 'L' || type === 'M') {
        return `${type}${x},${y}`;
      } else if (type === 'A') {
        const { rx, ry, sweep } = rest;
        return `A${rx},${ry},0,0,${sweep},${x},${y}`;
      }
    })
    .join(' ');
}

function downloadSVG() {
  if (!outputParentHidden.innerHTML) return;

  const serializer = new XMLSerializer();
  const source = serializer.serializeToString(outputParentHidden.children[0]);
  const svgBlob = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const link = document.createElement('a');
  link.href = url;
  link.download = 'roundover_form.svg';
  document.body.appendChild(link);
  link.click();

  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function errorFeedback(text) {
  const outputParent = document.getElementById('output-parent');
  const image = document.createElement('img');
  image.src = 'public/invalid.svg';

  outputParent.appendChild(image);

  Toastify({
    text,
    duration: 5_000,
    style: {
      background: 'red',
    },
  }).showToast();
}

function processInput(event) {
  const values = [];

  for (let i = 0; i < 5; i++) {
    values.push(Number(event.target[i].value) || 0);
  }

  values.push(event.target[5].value);

  return values;
}

function hydrateForm(values) {
  const form = document.getElementById('input-form');

  values.forEach((value, index) => {
    if (value) {
      form[index].value = value;
    }
  });
}
