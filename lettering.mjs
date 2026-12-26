// Block lettering for the two-line title and the crew jerseys.
const type = {
  A: ['01110', '11011', '11011', '11011', '11111', '11011', '11011'],
  F: ['11111', '11000', '11000', '11110', '11000', '11000', '11000'],
  G: ['01111', '11000', '11000', '11011', '11011', '11011', '01111'],
  I: ['1111', '0110', '0110', '0110', '0110', '0110', '1111'],
  K: ['11011', '11011', '11110', '11100', '11110', '11011', '11011'],
  N: ['11001', '11101', '11101', '11111', '10111', '10111', '10011'],
  O: ['01110', '11011', '11011', '11011', '11011', '11011', '01110'],
  P: ['11110', '11011', '11011', '11110', '11000', '11000', '11000'],
  R: ['11110', '11011', '11011', '11110', '11110', '11011', '11011'],
  S: ['01111', '11000', '11000', '01110', '00011', '00011', '11110'],
  T: ['111111', '001100', '001100', '001100', '001100', '001100', '001100'],
  U: ['11011', '11011', '11011', '11011', '11011', '11011', '01110'],
  W: ['1100011', '1100011', '1100011', '1101011', '1111111', '1111111', '0110110'],
  ' ': ['00'],
};

function print(canvas, lines, colors, logo = false) {
  const context = canvas.getContext('2d');
  const sizes = lines.map((word) => [...word].reduce((n, c) => n + type[c][0].length + 1, -1));
  const unit = logo ? 4 : 2,
    cell = logo ? 5 : 2;
  canvas.width = Math.max(...sizes) * unit + unit * 2;
  canvas.height = lines.length * cell * 9 + (logo ? 2 : 0);
  function stamp(index, dx, dy, color) {
    let x = (canvas.width - sizes[index] * unit) / 2;
    const y = index * cell * 9 + Math.floor(cell * 0.65);
    context.fillStyle = color;
    for (const ch of lines[index]) {
      type[ch].forEach((row, j) => {
        for (let k = 0; k < row.length; k++)
          if (row[k] === '1') context.fillRect(x + k * unit + dx, y + j * cell + dy, unit, cell);
      });
      x += (type[ch][0].length + 1) * unit;
    }
  }
  for (let i = 0; i < lines.length; i++) {
    for (let x = -unit * 0.5; x <= unit * 0.5; x++)
      for (let y = -unit * 0.5; y <= unit * 1.75; y++) stamp(i, x, y, '#140f24');
    if (logo) {
      stamp(i, 0, 5, '#9f306b');
      stamp(i, 0, 3, '#ff4b8b');
    }
    stamp(i, 0, 0, colors[i]);
  }
}

export function paintLettering() {
  print(document.querySelector('#title'), ['GRAFFITI', 'TURF WAR'], ['#fff8d6', '#ffd14c'], true);
  print(document.querySelector('#cats'), ['FANGS'], ['#ff80ad']);
  print(document.querySelector('#ghosts'), ['SPOOKS'], ['#69e6ff']);
}
