// Named compartments are the source's logical groups. A fitting may have
// several rounded collision discs along a long desk or row of shelves.
export const fittings: [string, number[], number[]][][] = [
  [
    ["Mailboxes", [4], [4, 5, 6, 7]],
    ["Desk", [5, 6, 19, 21, 22, 23, 24, 25], [0, 1, 2]],
    ["OwlCrates", [7, 8, 9, 10, 11, 12, 20], [3]],
    ["ParcelPile", [13, 14, 15, 16, 17, 18], [8]],
  ],
  [
    ["Globe", [4, 5, 13], [0]],
    ["ChartTable", [6, 7], [1, 2]],
    ["Armillary", [8], [3]],
    ["Seat", [9, 10, 11, 12], [4]],
  ],
  [
    ["Harp", [4, 5], [6]],
    ["PianoSeat", [6, 7, 8, 9], [7]],
    ["Organ", [10, 11, 12, 13, 14, 15, 16, 17], [0, 1, 2, 3, 4, 5]],
  ],
  [
    ["Fireplace", [4, 11], [0, 1, 2]],
    ["TeaTable", [5, 10, 12, 13], [3]],
    ["ArmchairWest", [6], [4]],
    ["ArmchairEast", [7], [5]],
    ["ArmchairSouth", [9], [6]],
    ["ArmchairNorth", [8], [7]],
  ],
  [
    ["GlassPalm", [4], [1]],
    ["FernWest", [5], [3]],
    ["FernEast", [6], [2]],
    ["Fountain", [7, 8, 9, 10, 11, 12, 13, 14, 15], [0]],
  ],
  [
    ["Pendulum", [4, 9, 10, 11, 12, 13, 14], [0, 1, 2]],
    ["RepairDesk", [5, 6], [3, 4]],
    ["Chair", [7], [5]],
    ["WatchStand", [8], [6]],
  ],
  [
    ["CaseWest", [4], [0, 1, 2]],
    ["ChairWest", [5], [9]],
    ["CaseEast", [6], [3, 4, 5]],
    ["ChairEast", [7], [10]],
    ["ArchiveDesk", [8, 9, 10, 11, 17], [6, 7, 8]],
    ["TeaStand", [12, 13, 14, 15, 16], [11]],
  ],
  [
    ["Oven", [4, 12], [6, 7, 8]],
    ["BreadWest", [5, 6, 13], [0, 1, 2]],
    ["BreadEast", [7, 8], [3, 4, 5]],
    ["Counter", [9], [9, 10, 11]],
    ["BasketWest", [10], [12]],
    ["BasketEast", [11], [13]],
  ],
];
