// Props of the friendship story. Run after changing a shape:
//   bun tools/art/keepsakes.ts
import {
  Library,
  crescentShape,
  curve,
  grow,
  heartShape,
  move,
  ring,
  soften,
  starShape,
  turn,
  type Clay,
  type Flat,
  type Paint,
  type Point,
} from "./clay";

const wood: Paint = {
  color: "bd8b77",
  picture: "p3spv5vvfo5clb",
  relief: 0.024,
  grain: 0.8,
};
const stone: Paint = {
  color: "a99bb0",
  picture: "p1jg4ranmer0yl",
  relief: 0.06,
  grain: 0.9,
};
const gold: Paint = { color: "f6b04a", metal: 0.7 };
const bronze: Paint = { color: "c26321", metal: 0.69 };
const iron: Paint = { color: "37283a", metal: 0.55 };
const paper: Paint = { color: "ffedc6" };
const cream: Paint = { color: "ffd798" };
const ink: Paint = { color: "7d432d" };
const blue: Paint = { color: "2f7fd0" };
const shade: Paint = {
  color: "161330",
  alpha: 0.7,
  light: 1,
  style: "blend",
  picture: "p2z0ft40cd7cc0",
};
const library = new Library();

function shadow(clay: Clay, width: number, depth = width, height = 0.03) {
  clay.at([move(0, height, 0), turn(-Math.PI / 2)], () =>
    clay.card(shade, width, depth),
  );
}

function rivet(clay: Clay, x: number, y: number, z: number, size = 0.018) {
  clay.at(move(x, y, z), () => clay.ball(gold, size, size, size * 0.6, 8));
}

// ---- The pantry shelf -----------------------------------------------------

library.model("shelf", (clay) => {
  const width = 3.5;
  clay.at(move(0, 0.62, -0.17), () => clay.box(wood, width, 1.5, 0.08, 0.02));
  for (const y of [0, 1.18]) {
    clay.at(move(0, y, 0.04), () =>
      clay.box(wood, width + 0.16, 0.09, 0.5, 0.025),
    );
    clay.at(move(0, y - 0.015, 0.292), () =>
      clay.box(bronze, width + 0.1, 0.035, 0.02, 0.006),
    );
  }
  for (const side of [-1, 1]) {
    clay.at(move(side * (width / 2 - 0.02), 0.59, 0.02), () =>
      clay.box(wood, 0.1, 1.12, 0.44, 0.025),
    );
    // A scroll under each end carries the weight.
    const curl: Point[] = Array.from({ length: 16 }, (_, i) => {
      const a = (i / 15) * Math.PI * 1.35;
      const r = 0.19 - i * 0.006;
      return [side * 1.35, -0.24 + Math.cos(a) * r, -0.05 + Math.sin(a) * r];
    });
    clay.tube(bronze, curl, 0.028, 8);
  }
  for (let i = 0; i < 5; i++) {
    clay.at(move((i - 2) * 0.64, 0.005, 0.304), () =>
      clay.plate(gold, starShape(4, 0.035, 0.014), 0.008),
    );
  }
});

const glazes: [string, Flat[]][] = [
  [
    "1d7f8c",
    [
      [0.16, 0],
      [0.225, 0.05],
      [0.245, 0.2],
      [0.22, 0.36],
      [0.15, 0.44],
    ],
  ],
  [
    "b93a45",
    [
      [0.17, 0],
      [0.2, 0.04],
      [0.21, 0.28],
      [0.2, 0.46],
      [0.15, 0.52],
    ],
  ],
  [
    "e7a53f",
    [
      [0.15, 0],
      [0.24, 0.09],
      [0.25, 0.2],
      [0.17, 0.35],
      [0.14, 0.42],
    ],
  ],
  [
    "6f4a9c",
    [
      [0.14, 0],
      [0.18, 0.05],
      [0.24, 0.26],
      [0.22, 0.4],
      [0.15, 0.48],
    ],
  ],
  [
    "4f8f5b",
    [
      [0.19, 0],
      [0.235, 0.06],
      [0.235, 0.32],
      [0.21, 0.38],
      [0.15, 0.42],
    ],
  ],
];

glazes.forEach(([color, profile], index) => {
  library.model("jar" + index, (clay) => {
    const top = profile[profile.length - 1][1];
    const neck = profile[profile.length - 1][0];
    shadow(clay, 0.66, 0.56, 0.006);
    clay.lathe({ color, metal: 0.16 }, [[0, 0.004], ...curve(profile)], 30);
    clay.at([move(0, top + 0.005, 0), turn(Math.PI / 2)], () =>
      clay.hoop(gold, neck + 0.012, 0.017, 30, 8),
    );
    clay.lathe(
      { color: "a8683f" },
      [
        [neck - 0.01, top],
        [neck + 0.03, top + 0.02],
        [neck + 0.03, top + 0.055],
        [neck - 0.02, top + 0.075],
        [0, top + 0.08],
      ],
      26,
    );
    clay.at(move(0, top + 0.115, 0), () =>
      clay.ball(gold, 0.04, 0.04, 0.04, 12),
    );
    // An empty label waits for its picture.
    const width = Math.max(...profile.map(([r]) => r));
    clay.at(move(0, 0.2, width - 0.012), () => {
      clay.plate(
        bronze,
        soften(
          [
            [-0.142, -0.112],
            [0.142, -0.112],
            [0.142, 0.112],
            [-0.142, 0.112],
          ],
          2,
          0.16,
        ),
        0.022,
        0.006,
      );
      clay.at(move(0, 0, 0.018), () =>
        clay.plate(
          paper,
          soften(
            [
              [-0.124, -0.094],
              [0.124, -0.094],
              [0.124, 0.094],
              [-0.124, 0.094],
            ],
            2,
            0.16,
          ),
          0.012,
          0.003,
        ),
      );
    });
  });
});

library.model("note", (clay) => {
  const sheet: Flat[] = [
    [-0.17, -0.22],
    [0.16, -0.23],
    [0.175, 0.2],
    [0.02, 0.225],
    [-0.165, 0.21],
  ];
  clay.at(turn(0, 0, 0.04), () => {
    clay.plate(paper, sheet, 0.012, 0.004, true);
    for (let i = 0; i < 4; i++) {
      clay.at(move(i === 3 ? -0.035 : 0, 0.08 - i * 0.068, 0.012), () =>
        clay.box(ink, i === 3 ? 0.16 : 0.24, 0.012, 0.004, 0.001),
      );
    }
    clay.at(move(0, 0.175, 0.02), () =>
      clay.ball({ color: "c93b46", metal: 0.2 }, 0.024, 0.024, 0.018, 12),
    );
  });
});

library.model("hat", (clay) => {
  const cloth: Paint = { color: "fff7ea" };
  clay.lathe(
    cloth,
    [
      [0.265, 0],
      [0.275, 0.02],
      [0.27, 0.15],
      [0.255, 0.17],
    ],
    30,
  );
  clay.at(move(0, 0.045, 0), () =>
    clay.lathe(
      { color: "b13638" },
      [
        [0.279, 0],
        [0.284, 0.012],
        [0.28, 0.04],
      ],
      30,
    ),
  );
  for (let i = 0; i < 9; i++) {
    const a = (i * Math.PI * 2) / 9;
    clay.at(move(Math.sin(a) * 0.19, 0.27, Math.cos(a) * 0.19), () =>
      clay.ball(cloth, 0.155, 0.145, 0.155, 14),
    );
  }
  clay.at(move(0, 0.31, 0), () => clay.ball(cloth, 0.24, 0.155, 0.24, 18));
});

// ---- Warm pipes -----------------------------------------------------------

const PITCH = 0.5;

library.model("panel", (clay) => {
  const [w, h] = [PITCH * 4 + 0.22, PITCH * 3 + 0.2];
  clay.at(move(0, 0, -0.06), () =>
    clay.box({ color: "4b2f3a" }, w + 0.9, h + 0.24, 0.08, 0.03),
  );
  clay.at(move(0, 0, -0.03), () =>
    clay.box({ ...iron, metal: 0.3 }, w, h, 0.06, 0.02),
  );
  for (const side of [-1, 1]) {
    clay.at(move(0, side * (h / 2 + 0.05), 0), () =>
      clay.box(bronze, w + 0.9, 0.08, 0.12, 0.024),
    );
    clay.at(move(side * (w / 2 + 0.42), 0, 0), () =>
      clay.box(bronze, 0.08, h + 0.24, 0.12, 0.024),
    );
    for (const y of [-1, 1]) {
      clay.at(move(side * (w / 2 + 0.42), y * (h / 2 + 0.05), 0.02), () =>
        clay.ball(gold, 0.075, 0.075, 0.06, 16),
      );
    }
  }
  // The arch with a small sun on top.
  clay.at(move(0, h / 2 + 0.08, -0.08), () => {
    const crown: Flat[] = [
      [-0.74, 0],
      [0.74, 0],
    ];
    for (let i = 0; i <= 16; i++) {
      const a = (i / 16) * Math.PI;
      crown.push([Math.cos(a) * 0.62, Math.sin(a) * 0.4]);
    }
    clay.plate({ color: "4b2f3a" }, crown, 0.09, 0.02);
    clay.at(move(0, 0.16, 0.09), () => {
      clay.plate(gold, starShape(12, 0.15, 0.1), 0.02, 0.008);
      clay.at(move(0, 0, 0.02), () =>
        clay.ball({ color: "ffb046", light: 1.5 }, 0.07, 0.07, 0.03, 16),
      );
    });
  });
});

function collar(clay: Clay, x: number, y: number, upright: boolean) {
  clay.at([move(x, y, 0.03), turn(0, 0, upright ? 0 : Math.PI / 2)], () => {
    clay.lathe(
      gold,
      [
        [0.072, -0.026],
        [0.086, -0.018],
        [0.086, 0.018],
        [0.072, 0.026],
      ],
      16,
    );
  });
}

function conduit(clay: Clay, ports: Point[][], paint: Paint, radius: number) {
  for (const path of ports) clay.tube(paint, path, radius, 14);
}

function arc(): Point[] {
  return Array.from({ length: 9 }, (_, i) => {
    const a = Math.PI + (i / 8) * (Math.PI / 2);
    return [0.25 + Math.cos(a) * 0.25, 0.25 + Math.sin(a) * 0.25, 0.03];
  });
}

const half = PITCH / 2;
const across: Point[] = [
  [-half, 0, 0.03],
  [0, 0, 0.03],
  [half, 0, 0.03],
];
const upward: Point[] = [
  [0, 0, 0.03],
  [0, half, 0.03],
];
// The elbow joins the right-hand and the upper edges of its square.
const shapes: Record<
  string,
  { ports: Point[][]; ends: [number, number, boolean][] }
> = {
  straight: {
    ports: [across],
    ends: [
      [-0.215, 0, false],
      [0.215, 0, false],
    ],
  },
  elbow: {
    ports: [arc()],
    ends: [
      [0, 0.215, true],
      [0.215, 0, false],
    ],
  },
  tee: {
    ports: [across, upward],
    ends: [
      [-0.215, 0, false],
      [0.215, 0, false],
      [0, 0.215, true],
    ],
  },
};

for (const [name, { ports, ends }] of Object.entries(shapes)) {
  library.model("pipe_" + name, (clay) => {
    clay.at(move(0, 0, -0.03), () =>
      clay.box({ color: "43303f", metal: 0.2 }, 0.47, 0.47, 0.05, 0.02),
    );
    for (const x of [-1, 1])
      for (const y of [-1, 1]) rivet(clay, x * 0.2, y * 0.2, 0);
    const copper: Paint = { color: "d98a5c", light: 0.34 };
    conduit(clay, ports, copper, 0.06);
    if (name === "tee")
      clay.at(move(0, 0, 0.03), () =>
        clay.ball(copper, 0.085, 0.085, 0.085, 16),
      );
    for (const [x, y, upright] of ends) collar(clay, x, y, upright);
  });
  library.model("heat_" + name, (clay) => {
    const fire: Paint = { color: "ff8a2e", light: 1.7 };
    // A slightly larger sleeve hides the cold copper once heat arrives.
    conduit(
      clay,
      ports.map((path) =>
        path.map(([x, y, z]): Point => [x * 0.99, y * 0.99, z]),
      ),
      fire,
      0.064,
    );
    if (name === "tee")
      clay.at(move(0, 0, 0.03), () => clay.ball(fire, 0.09, 0.09, 0.09, 16));
  });
}

library.model("inlet", (clay) => {
  clay.at(move(0, 0, 0), () =>
    clay.lathe(
      gold,
      [
        [0, 0],
        [0.01, 0.01],
      ],
      6,
    ),
  );
  clay.at(turn(Math.PI / 2), () =>
    clay.lathe(
      bronze,
      [
        [0.185, -0.03],
        [0.185, 0.03],
        [0.15, 0.055],
        [0.12, 0.05],
      ],
      28,
    ),
  );
  clay.at(move(0, -0.09, 0.03), () => {
    const flame = soften(
      [
        [-0.1, 0],
        [0.1, 0],
        [0.1, 0.1],
        [0.03, 0.17],
        [0.01, 0.25],
        [-0.05, 0.16],
        [-0.1, 0.1],
      ],
      2,
    );
    clay.plate({ color: "ff7627", light: 1.3 }, flame, 0.03, 0.01);
    clay.at([move(0, 0.01, 0.03), grow(0.55, 0.6, 1)], () =>
      clay.plate({ color: "ffe49a", light: 1.7 }, flame, 0.012, 0.004),
    );
  });
  clay.tube(
    { color: "e08d55", metal: 0.34 },
    [
      [0.16, 0, 0.03],
      [0.3, 0, 0.03],
    ],
    0.06,
    14,
  );
  collar(clay, 0.2, 0, false);
});

const outlines: [string, Flat[]][] = [
  ["moon", crescentShape(0.115)],
  ["star", soften(starShape(5, 0.135, 0.062), 1, 0.2)],
  ["heart", heartShape(0.115)],
];

for (const [name, outline] of outlines) {
  for (const lit of [false, true]) {
    library.model("mould_" + name + (lit ? "_lit" : ""), (clay) => {
      clay.at(turn(Math.PI / 2), () =>
        clay.lathe(
          bronze,
          [
            [0.185, -0.03],
            [0.185, 0.03],
            [0.165, 0.045],
            [0, 0.045],
          ],
          28,
        ),
      );
      clay.at(move(0, 0, 0.045), () =>
        clay.plate(
          lit
            ? { color: "ffc04d", light: 1.8 }
            : { color: "3d2a38", metal: 0.2 },
          outline,
          0.028,
          0.01,
        ),
      );
      clay.tube(
        { color: "e08d55", metal: 0.34 },
        [
          [-0.3, 0, 0.03],
          [-0.16, 0, 0.03],
        ],
        0.06,
        14,
      );
      collar(clay, -0.2, 0, false);
    });
  }
}

// ---- Friendship buns ------------------------------------------------------

const dough: Paint = { color: "ffffff" };

library.model("bun_moon", (clay) => {
  const path: Point[] = Array.from({ length: 22 }, (_, i) => {
    const a = 0.75 + (i / 21) * (Math.PI * 2 - 1.5);
    return [Math.cos(a) * 0.17, 0.045, Math.sin(a) * 0.17];
  });
  clay.tube(
    dough,
    path,
    (t) => 0.018 + 0.082 * Math.sin(Math.PI * t) ** 0.75,
    14,
    false,
    0.82,
  );
});
library.model("bun_star", (clay) => {
  clay.pillow(
    dough,
    soften(starShape(5, 0.285, 0.15), 2, 0.22),
    0.13,
    0.12,
    10,
  );
});
library.model("bun_heart", (clay) => {
  clay.pillow(dough, heartShape(0.25, 44), 0.135, 0.12, 10);
});

library.model("tray", (clay) => {
  clay.at(move(0, 0.03, 0), () =>
    clay.box({ color: "4a3340", metal: 0.35 }, 1.5, 0.05, 0.62, 0.02),
  );
  for (const z of [-0.3, 0.3])
    clay.at(move(0, 0.06, z), () => clay.box(bronze, 1.5, 0.035, 0.03, 0.01));
  for (const x of [-0.75, 0.75])
    clay.at(move(x, 0.06, 0), () => clay.box(bronze, 0.03, 0.035, 0.62, 0.01));
});

function wicker(clay: Clay) {
  const straw: Paint = { color: "c98a45" };
  const dark: Paint = { color: "9c5a2b" };
  for (let row = 0; row < 6; row++) {
    const r = 0.23 + row * 0.014;
    clay.at([move(0, 0.03 + row * 0.042, 0), turn(Math.PI / 2)], () =>
      clay.hoop(row % 2 ? straw : dark, r, 0.027, 30, 7),
    );
  }
  clay.at(move(0, 0.012, 0), () =>
    clay.lathe(
      dark,
      [
        [0, 0],
        [0.23, 0],
        [0.23, 0.02],
        [0, 0.021],
      ],
      26,
    ),
  );
  const handle: Point[] = Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI;
    return [Math.cos(a) * 0.3, 0.24 + Math.sin(a) * 0.3, 0];
  });
  clay.tube(straw, handle, 0.02, 8);
}

library.model("basket", (clay) => {
  wicker(clay);
  const crust: Paint = { color: "e79a3c" };
  clay.at(move(0, 0.23, 0), () =>
    clay.ball({ color: "fff4dc" }, 0.29, 0.05, 0.29, 22),
  );
  clay.at([move(-0.12, 0.27, 0.05), turn(0.2, 0.4, 0.25), grow(0.62)], () => {
    const path: Point[] = Array.from({ length: 18 }, (_, i) => {
      const a = 0.75 + (i / 17) * (Math.PI * 2 - 1.5);
      return [Math.cos(a) * 0.17, 0.045, Math.sin(a) * 0.17];
    });
    clay.tube(
      crust,
      path,
      (t) => 0.018 + 0.082 * Math.sin(Math.PI * t) ** 0.75,
      12,
    );
  });
  clay.at([move(0.12, 0.27, -0.04), turn(-0.1, 0.2, -0.2), grow(0.52)], () =>
    clay.pillow(
      { color: "d9822e" },
      soften(starShape(5, 0.285, 0.15), 2, 0.22),
      0.14,
      0.12,
      8,
    ),
  );
  clay.at([move(0.02, 0.28, 0.13), turn(0.35, 0, 0), grow(0.52)], () =>
    clay.pillow({ color: "b9612a" }, heartShape(0.25, 36), 0.15, 0.12, 8),
  );
  clay.at([move(0.27, 0.27, 0.1), turn(0, 0.8, 0)], () => bow(clay, 0.5));
});

function bow(clay: Clay, size: number) {
  clay.at(grow(size), () => {
    for (const side of [-1, 1]) {
      const loop: Flat[] = [
        [0, -0.02],
        [side * 0.1, -0.09],
        [side * 0.2, -0.07],
        [side * 0.21, 0.07],
        [side * 0.1, 0.09],
        [0, 0.02],
      ];
      clay.plate(blue, soften(loop, 2, 0.2), 0.05, 0.015, true);
      const tail: Flat[] = [
        [side * 0.015, 0],
        [side * 0.13, -0.24],
        [side * 0.075, -0.22],
        [side * 0.05, -0.27],
        [-side * 0.01, -0.02],
      ];
      clay.plate({ color: "2568b3" }, tail, 0.03, 0.008, true);
    }
    clay.at(move(0, 0, 0.04), () =>
      clay.ball({ color: "4a9ae6" }, 0.045, 0.045, 0.03, 12),
    );
  });
}

library.model("ribbon", (clay) => {
  bow(clay, 1);
  clay.at([move(0, -0.13, 0.05), grow(0.8)], () => {
    clay.lathe(
      gold,
      [
        [0.075, -0.02],
        [0.066, 0.01],
        [0.05, 0.05],
        [0.03, 0.085],
        [0, 0.095],
      ],
      22,
    );
    clay.at([move(0, -0.018, 0), turn(Math.PI / 2)], () =>
      clay.hoop(gold, 0.072, 0.01, 24, 8),
    );
    clay.at(move(0, -0.028, 0), () =>
      clay.ball(bronze, 0.022, 0.022, 0.022, 10),
    );
  });
});

// ---- Tracks. Forward is towards negative Z --------------------------------

const trail: Paint = {
  color: "38c8ff",
  light: 1.35,
  alpha: 0.95,
  style: "blend",
};

function mark(clay: Clay, outline: Flat[]) {
  clay.at(turn(-Math.PI / 2), () => clay.plate(trail, outline, 0.004));
}

function toe(
  clay: Clay,
  x: number,
  y: number,
  w: number,
  h: number,
  angle = 0,
) {
  clay.at([move(x, 0, -y), turn(0, angle, 0)], () =>
    mark(
      clay,
      ring(1, 16).map(([a, b]): Flat => [a * w, b * h]),
    ),
  );
}

library.model("print_cat", (clay) => {
  mark(
    clay,
    soften(
      [
        [-0.085, -0.05],
        [-0.045, -0.085],
        [0, -0.062],
        [0.045, -0.085],
        [0.085, -0.05],
        [0.055, 0.035],
        [0, 0.066],
        [-0.055, 0.035],
      ],
      2,
      0.2,
    ),
  );
  toe(clay, -0.094, 0.066, 0.03, 0.04, 0.35);
  toe(clay, -0.036, 0.122, 0.031, 0.043, 0.1);
  toe(clay, 0.036, 0.122, 0.031, 0.043, -0.1);
  toe(clay, 0.094, 0.066, 0.03, 0.04, -0.35);
});
library.model("print_fox", (clay) => {
  mark(
    clay,
    soften(
      [
        [-0.06, -0.09],
        [0.06, -0.09],
        [0, 0.0],
      ],
      2,
      0.2,
    ),
  );
  const toes: [number, number][] = [
    [-0.075, 0.02],
    [-0.032, 0.09],
    [0.032, 0.09],
    [0.075, 0.02],
  ];
  for (const [x, y] of toes) {
    toe(clay, x, y, 0.024, 0.042);
    clay.at(move(x, 0, -y - 0.055), () =>
      mark(clay, [
        [-0.012, 0],
        [0.012, 0],
        [0, 0.045],
      ]),
    );
  }
});
library.model("print_hare", (clay) => {
  toe(clay, -0.07, 0.1, 0.036, 0.105, 0.06);
  toe(clay, 0.07, 0.1, 0.036, 0.105, -0.06);
  toe(clay, 0, -0.08, 0.03, 0.036);
  toe(clay, 0.018, -0.17, 0.03, 0.036);
});
library.model("print_owl", (clay) => {
  const claw = (angle: number, length: number) =>
    clay.at(turn(0, angle, 0), () =>
      mark(clay, [
        [-0.014, 0],
        [0.014, 0],
        [0.022, length * 0.8],
        [0, length],
        [-0.022, length * 0.8],
      ]),
    );
  claw(0, 0.16);
  claw(0.62, 0.14);
  claw(-0.62, 0.14);
  claw(Math.PI, 0.085);
});
library.model("print_hog", (clay) => {
  toe(clay, 0, -0.01, 0.042, 0.046);
  for (let i = 0; i < 5; i++) {
    const a = -1.1 + i * 0.55;
    toe(clay, Math.sin(a) * 0.09, Math.cos(a) * 0.09, 0.014, 0.032, -a);
  }
});
library.model("print_ribbon", (clay) => {
  const wave: Flat[] = [];
  for (let i = 0; i <= 14; i++)
    wave.push([
      Math.sin((i / 14) * Math.PI * 2) * 0.05 + 0.017,
      (i / 14) * 0.56 - 0.28,
    ]);
  for (let i = 14; i >= 0; i--)
    wave.push([
      Math.sin((i / 14) * Math.PI * 2) * 0.05 - 0.017,
      (i / 14) * 0.56 - 0.28,
    ]);
  mark(clay, wave);
});

// What the other tracks lead to.
library.model("find_owl", (clay) => {
  shadow(clay, 0.7, 0.42);
  clay.at([move(0, 0.07, 0), turn(0, 0.5, 0.12)], () => {
    const vane: Flat[] = [
      [-0.34, 0],
      [-0.2, -0.075],
      [0.1, -0.09],
      [0.3, -0.03],
      [0.36, 0.01],
      [0.24, 0.07],
      [0, 0.088],
      [-0.2, 0.06],
    ];
    clay.at(turn(-Math.PI / 2), () =>
      clay.plate({ color: "d8b48a" }, soften(vane, 2, 0.2), 0.012, 0.004, true),
    );
    for (let i = 0; i < 4; i++) {
      clay.at(move(-0.12 + i * 0.12, 0.014, 0), () =>
        clay.box({ color: "8a5a3c" }, 0.03, 0.005, 0.13 - i * 0.012, 0.002),
      );
    }
    clay.tube(
      { color: "fff3df" },
      [
        [-0.48, 0.02, 0],
        [-0.1, 0.022, 0],
        [0.32, 0.016, 0],
      ],
      0.011,
      8,
    );
  });
});
library.model("find_hare", (clay) => {
  shadow(clay, 0.78, 0.46);
  clay.at([move(0, 0.085, 0), turn(0, -0.4, Math.PI / 2)], () => {
    clay.lathe(
      { color: "f0792b" },
      [
        [0, -0.33],
        [0.03, -0.26],
        [0.062, -0.05],
        [0.085, 0.12],
        [0.07, 0.18],
        [0, 0.2],
      ],
      18,
    );
    for (const a of [-0.35, 0, 0.35]) {
      clay.at([move(0, 0.18, 0), turn(0, 0, a)], () =>
        clay.tube(
          { color: "4f9a4a" },
          [
            [0, 0, 0],
            [0.01, 0.1, 0.01],
            [0, 0.22, 0],
          ],
          (t) => 0.02 + 0.022 * Math.sin(t * Math.PI),
          8,
        ),
      );
    }
  });
});
library.model("find_fox", (clay) => {
  shadow(clay, 0.6);
  clay.at([move(0, 0.06, 0), turn(-Math.PI / 2 + 0.22, 0.3, 0)], () => {
    clay.at(turn(Math.PI / 2), () =>
      clay.lathe(
        gold,
        [
          [0, -0.02],
          [0.16, -0.02],
          [0.18, 0.005],
          [0.15, 0.035],
          [0.12, 0.02],
          [0, 0.02],
        ],
        28,
      ),
    );
    for (const x of [-0.035, 0.035])
      for (const y of [-0.035, 0.035]) {
        clay.at(move(x, y, 0.022), () =>
          clay.ball(iron, 0.018, 0.018, 0.006, 8),
        );
      }
  });
});
library.model("find_hog", (clay) => {
  shadow(clay, 0.6);
  clay.at(move(0, 0.13, 0), () => {
    clay.lathe(
      { color: "cf3040", metal: 0.1 },
      curve(
        [
          [0, -0.115],
          [0.07, -0.13],
          [0.14, -0.06],
          [0.155, 0.03],
          [0.11, 0.12],
          [0.04, 0.12],
          [0, 0.085],
        ],
        4,
      ),
      24,
    );
    clay.tube(
      { color: "6b3b24" },
      [
        [0, 0.08, 0],
        [0.012, 0.15, 0],
        [0.04, 0.2, 0],
      ],
      0.012,
      8,
    );
    clay.at([move(0.05, 0.17, 0), turn(-0.5, 0.3, 0)], () =>
      clay.plate(
        { color: "5c9b48" },
        soften(
          [
            [0, 0],
            [0.08, -0.035],
            [0.15, 0],
            [0.08, 0.035],
          ],
          2,
          0.2,
        ),
        0.008,
        0.002,
        true,
      ),
    );
  });
});
library.model("find_cat", (clay) => {
  shadow(clay, 0.66);
  const wool: Paint = { color: "d85f86" };
  clay.at(move(0, 0.16, 0), () => {
    clay.ball({ color: "bf4c74" }, 0.15, 0.15, 0.15, 22);
    for (let i = 0; i < 7; i++) {
      clay.at(turn(i * 0.9, i * 0.7, i * 0.45), () =>
        clay.hoop(wool, 0.15, 0.014, 26, 6),
      );
    }
  });
  const loose: Point[] = Array.from({ length: 18 }, (_, i) => [
    0.1 + i * 0.026,
    0.03,
    0.09 * Math.sin(i * 0.75),
  ]);
  clay.tube(wool, loose, 0.013, 7);
});

// ---- Moonlight ------------------------------------------------------------

function pedestal(clay: Clay, height: number, radius = 0.3) {
  shadow(clay, radius * 5.2);
  clay.lathe(
    stone,
    [
      [radius * 1.5, 0],
      [radius * 1.5, 0.12],
      [radius * 1.36, 0.17],
      [radius * 1.08, 0.18],
    ],
    8,
  );
  clay.lathe(
    stone,
    [
      [radius * 1.08, 0.18],
      [radius * 0.72, 0.32],
      [radius * 0.62, height - 0.24],
      [radius * 0.92, height - 0.1],
      [radius * 1.1, height - 0.09],
      [radius * 1.1, height],
      [0, height],
    ],
    16,
  );
  clay.at([move(0, height - 0.26, 0), turn(Math.PI / 2)], () =>
    clay.hoop(gold, radius * 0.66, 0.022, 28, 8),
  );
}

library.model("mirror_stand", (clay) => {
  pedestal(clay, 0.72, 0.26);
  clay.lathe(
    bronze,
    [
      [0.12, 0.72],
      [0.09, 0.78],
      [0.05, 0.84],
      [0.05, 0.9],
      [0.075, 0.93],
      [0, 0.95],
    ],
    20,
  );
  const fork: Point[] = Array.from({ length: 21 }, (_, i) => {
    const a = Math.PI + (i / 20) * Math.PI;
    return [Math.cos(a) * 0.63, 1.55 + Math.sin(a) * 0.63, 0];
  });
  clay.tube(gold, fork, 0.035, 12);
  for (const side of [-1, 1]) {
    clay.at(move(side * 0.63, 1.57, 0), () =>
      clay.ball(gold, 0.066, 0.066, 0.066, 14),
    );
  }
});
library.model("mirror_disc", (clay) => {
  // The glass looks towards positive Z.
  clay.hoop(gold, 0.53, 0.045, 44, 12);
  clay.at(move(0, 0, 0.022), () => clay.hoop(bronze, 0.475, 0.016, 40, 8));
  clay.at(move(0, 0, 0.004), () =>
    clay.plate({ color: "bfe6ff", light: 0.62 }, ring(0.49, 40), 0.012),
  );
  clay.at(move(-0.13, 0.13, 0.018), () =>
    clay.plate({ color: "f3fcff", light: 1.05 }, ring(0.17, 24, 0.5), 0.002),
  );
  clay.at([move(0, 0, -0.004), turn(0, Math.PI, 0)], () => {
    clay.plate({ color: "274a78", metal: 0.3 }, ring(0.49, 40), 0.02, 0.008);
    clay.at(move(0, 0, 0.02), () =>
      clay.plate(gold, crescentShape(0.27), 0.025, 0.01),
    );
  });
  clay.at([move(0, 0.6, 0), turn(0, 0, Math.PI / 2)], () =>
    clay.plate(gold, crescentShape(0.11), 0.03, 0.01, true),
  );
  for (const side of [-1, 1]) {
    clay.at([move(side * 0.58, 0, 0), turn(0, 0, Math.PI / 2)], () =>
      clay.lathe(
        gold,
        [
          [0.025, -0.06],
          [0.025, 0.06],
        ],
        10,
      ),
    );
  }
});
library.model("moonstone", (clay) => {
  pedestal(clay, 0.96, 0.32);
  const horns: Point[] = Array.from({ length: 26 }, (_, i) => {
    const a = Math.PI * 0.86 + (i / 25) * Math.PI * 1.28;
    return [Math.cos(a) * 0.4, 1.5 + Math.sin(a) * 0.4, 0];
  });
  clay.tube(gold, horns, (t) => 0.014 + 0.055 * Math.sin(t * Math.PI), 12);
});
library.model("moon_pearl", (clay) => {
  clay.ball({ color: "f7f3d8", light: 1.15 }, 0.25, 0.25, 0.25, 28);
  for (const [x, y, r] of [
    [0.08, 0.06, 0.06],
    [-0.09, -0.04, 0.045],
    [0.02, -0.11, 0.035],
  ]) {
    clay.at(move(x, y, 0.225), () =>
      clay.ball({ color: "e2dcb8", light: 0.95 }, r, r, 0.03, 12),
    );
    clay.at(move(-x, y, -0.225), () =>
      clay.ball({ color: "e2dcb8", light: 0.95 }, r, r, 0.03, 12),
    );
  }
});
library.model("tear", (clay) => {
  const ice: Paint = { color: "49b9f2", light: 0.72 };
  clay.hoop({ color: "8fdcff", light: 0.55 }, 0.74, 0.05, 48, 12);
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6;
    clay.at(
      [
        move(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0),
        turn(0, 0, a - Math.PI / 2),
      ],
      () =>
        clay.lathe(
          ice,
          [
            [0, -0.05],
            [0.045, 0.02],
            [0, i % 3 ? 0.13 : 0.24],
          ],
          6,
        ),
    );
  }
  clay.at(move(0, 0.4, 0), () =>
    clay.lathe(
      { color: "2f8de8", light: 0.95 },
      [
        [0, -0.2],
        [0.075, -0.17],
        [0.105, -0.1],
        [0.085, -0.02],
        [0.03, 0.12],
        [0, 0.2],
      ],
      24,
    ),
  );
  clay.tube(
    gold,
    [
      [0, 0.72, 0],
      [0, 0.58, 0],
    ],
    0.012,
    8,
  );
});
library.model("shell", (clay) => {
  pedestal(clay, 0.86, 0.34);
  const inside: Paint = { color: "ffd9d2" };
  const outside: Paint = { color: "f3a7a4" };
  const ribs = 11;
  clay.at(move(0, 0.86, 0.2), () => {
    for (const [paint, lift, flip] of [
      [inside, 0, 1],
      [outside, 0.03, -1],
    ] as [Paint, number, number][]) {
      const points: Point[] = [];
      const normals: Point[] = [];
      const faces: number[] = [];
      const columns = ribs * 4;
      const rows = 10;
      for (let i = 0; i <= columns; i++) {
        const u = i / columns;
        const a = -1.32 + u * 2.64;
        for (let j = 0; j <= rows; j++) {
          const v = j / rows;
          const wave = Math.cos(u * ribs * Math.PI * 2) * 0.022 * v;
          const r = 0.66 * v * (1 - 0.1 * Math.abs(a));
          const cup = 0.62 * v * v;
          points.push([
            Math.sin(a) * r,
            cup + wave - lift + 0.02,
            0.06 - Math.cos(a) * r * (1 - 0.42 * v),
          ]);
          normals.push(
            unit3([
              Math.sin(a) * -0.8 * v * flip,
              flip,
              Math.cos(a) * 0.9 * v * flip,
            ]),
          );
          if (i && j) {
            const k = i * (rows + 1) + j;
            const w = rows + 1;
            const quad = [k - w - 1, k - w, k, k - w - 1, k, k - 1];
            faces.push(...(flip > 0 ? quad.toReversed() : quad));
          }
        }
      }
      clay.mesh({ ...paint, style: "both" }, points, normals, faces);
    }
    clay.at(move(0, 0.03, 0.05), () => clay.ball(outside, 0.17, 0.06, 0.1, 16));
  });
});

function unit3(v: Point): Point {
  const n = Math.hypot(...v) || 1;
  return [v[0] / n, v[1] / n, v[2] / n];
}

for (const awake of [false, true]) {
  library.model(awake ? "amulet" : "amulet_asleep", (clay) => {
    const drop: Flat[] = [];
    for (let i = 0; i < 36; i++) {
      const a = Math.PI / 2 + (i / 36) * Math.PI * 2;
      const s = Math.sin(a);
      drop.push([
        Math.cos(a) * 0.15 * (1 - 0.55 * Math.max(0, s) ** 1.6),
        s > 0 ? s * 0.24 : s * 0.15,
      ]);
    }
    clay.at(move(0, 0, -0.025), () =>
      clay.plate(
        gold,
        drop.map(([x, y]): Flat => [x * 1.24, y * 1.18]),
        0.05,
        0.016,
        true,
      ),
    );
    const gem: Paint = awake
      ? { color: "36bdf6", light: 1.35 }
      : { color: "5b6f8a", metal: 0.25 };
    clay.at([move(0, -0.012, 0.02), grow(1, 1, 0.34)], () =>
      clay.lathe(
        gem,
        [
          [0, -0.15],
          [0.07, -0.14],
          [0.12, -0.08],
          [0.125, -0.01],
          [0.09, 0.09],
          [0.04, 0.17],
          [0, 0.21],
        ],
        28,
      ),
    );
    if (awake)
      clay.at(move(-0.045, 0.03, 0.055), () =>
        clay.ball({ color: "e9fcff", light: 1.8 }, 0.02, 0.036, 0.01, 10),
      );
    clay.at(move(0, 0.31, 0), () => clay.hoop(gold, 0.036, 0.012, 18, 8));
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      clay.at(
        [
          move(Math.sin(a) * 0.17, 0.52 - Math.cos(a) * 0.18, 0),
          turn(i % 2 ? 1 : 0, 0, a),
        ],
        () =>
          clay.at(grow(1.5, 0.8, 1), () =>
            clay.hoop(gold, 0.027, 0.008, 12, 6),
          ),
      );
    }
  });
}

await library.write("keepsakes");
