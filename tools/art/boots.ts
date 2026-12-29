// The boots of the reference characters rotate with the whole shin.
// Split the soles and toes at the ankle without disturbing their bind
// position. The new bone is driven by the Godot stride solver.
function splice(source: string, original: string, replacement: string) {
  if (source.split(original).length !== 2) {
    throw new Error("Unrecognised boot assembly: " + original);
  }
  return source.replace(original, replacement);
}

// The original full-length straps were sized for a taller rider. Raise
// both stirrups together with their attachment points. The emitted bones
// let either Godot mount tell the hands and feet where to land.
const stirrupY = 1.272;
const buckleY = stirrupY + 0.154;

export const saddleJoints = `
      const pommel = bone(body, [-0.138, 1.72, -0.266]);
      const stirrup = [-1, 1].map(side =>
        bone(body, [side * 0.413, ${stirrupY}, -0.13]),
      );
`;

function shortenStraps(source: string) {
  const pattern = /side \* 0\.4(09|13), (0\.99|0\.88|0\.836), (-[\d.]+)/g;
  let points = 0;
  const updated = source.replace(pattern, (_, x, y, z) => {
    points++;
    const height = y === "0.99" ? buckleY : stirrupY + Number(y) - 0.836;
    return `side * 0.4${x}, ${height.toFixed(3)}, ${z}`;
  });
  if (points !== 6) {
    throw new Error("Unrecognised stirrup assembly");
  }
  return splice(updated, "side * 0.423, 1.314", "side * 0.362, 1.489");
}

export function boots(path: string, source: string) {
  if (path.endsWith("/steed/body.ts")) {
    return shortenStraps(source);
  }
  if (path.endsWith("/character/costume.ts")) {
    source = splice(
      source,
      "  boot.attach(knee);",
      `
      const ankle=bone(knee,[0,-0.181,0]);
      boot.attach(ankle);
      for(const piece of ankle.children) {
        piece.position.y += 0.181;
      }
    `,
    );
    return splice(
      source,
      "return { hip, knee };",
      "return { hip, knee, ankle };",
    );
  }
  if (path.endsWith("/people/clothes.ts")) {
    // Puppet.dress stores its world matrix immediately. Set the pivot
    // after that copy but before the rig computes its inverse bind pose.
    source = splice(
      source,
      "  rig.dress(knee, p);",
      `
      const ankle=rig.joint(knee,[0,0,0]);
      rig.dress(ankle,p);
      ankle.position.y=-0.190;
    `,
    );
    return splice(
      source,
      "return { hip, knee, side };",
      "return { hip, knee, ankle, side };",
    );
  }
  if (path.endsWith("/people.ts")) {
    source = splice(
      source,
      "legs: legs.map(({ hip, knee, side })",
      "legs: legs.map(({ hip, knee, ankle, side })",
    );
    return splice(
      source,
      "knee: bone(knee),",
      "knee: bone(knee), ankle: bone(ankle),",
    );
  }
  return source;
}
